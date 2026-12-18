import { Router } from 'express';
import { db } from '../db.js';
import bcrypt from 'bcryptjs';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
const router = Router();
const logAction=(req,action,details='')=>db.prepare('INSERT INTO activity_logs(actor_name,actor_role,action,details) VALUES(?,?,?,?)').run(req.user.username,req.user.role,action,details);
router.use(requireAuth, requireAdmin);
router.get('/summary', (req, res) => {
  const customers = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role='customer'").get().count;
  const orders = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  const active = db.prepare("SELECT COUNT(*) AS count FROM orders WHERE status IN ('Received','Processing','Ready for Pickup')").get().count;
  const completed = db.prepare("SELECT COUNT(*) AS count FROM orders WHERE status='Completed'").get().count;
  const revenue = db.prepare("SELECT COALESCE(SUM(service_total + pickup_fee),0) AS total FROM orders WHERE payment_status='Paid'").get().total;
  res.json({ data: { customers, orders, active, completed, paidRevenue: revenue } });
});
router.get('/customers', (req, res) => {
  const q = `%${String(req.query.search || '').trim()}%`;
  const rows = db.prepare(`SELECT u.id,u.full_name AS fullName,u.username,u.created_at AS createdAt,COUNT(o.id) AS orderCount FROM users u LEFT JOIN orders o ON o.user_id=u.id WHERE u.role='customer' AND (u.full_name LIKE ? OR u.username LIKE ?) GROUP BY u.id ORDER BY u.created_at DESC`).all(q,q);
  res.json({ data: rows });
});

router.get('/operations',(req,res)=>{
 res.json({inventory:db.prepare('SELECT * FROM inventory_items ORDER BY name').all(),expenses:db.prepare('SELECT * FROM expenses ORDER BY expense_date DESC,id DESC LIMIT 30').all(),activity:db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 40').all()});
});
router.post('/inventory',(req,res)=>{
 const name=String(req.body.name||'').trim(),unit=String(req.body.unit||'pcs').trim();
 const quantity=Number(req.body.quantity),low=Number(req.body.lowStockAt??5);
 if(name.length<2 || !Number.isFinite(quantity)||quantity<0||!Number.isFinite(low)||low<0) return res.status(400).json({error:'Enter a valid item name and non-negative quantities.'});
 const r=db.prepare('INSERT INTO inventory_items(name,quantity,unit,low_stock_at) VALUES(?,?,?,?)').run(name,quantity,unit,low);
 logAction(req,'Added inventory item',name); res.status(201).json({data:db.prepare('SELECT * FROM inventory_items WHERE id=?').get(Number(r.lastInsertRowid))});
});
router.post('/expenses',(req,res)=>{
 const title=String(req.body.title||'').trim(),category=String(req.body.category||'Other').trim(),amount=Number(req.body.amount),date=String(req.body.expenseDate||'');
 if(title.length<2||!Number.isFinite(amount)||amount<=0||!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) return res.status(400).json({error:'Enter a title, valid amount and expense date.'});
 const r=db.prepare('INSERT INTO expenses(title,category,amount,expense_date) VALUES(?,?,?,?)').run(title,category,amount,date);
 logAction(req,'Recorded expense',`${title} · PHP ${amount.toFixed(2)}`); res.status(201).json({data:db.prepare('SELECT * FROM expenses WHERE id=?').get(Number(r.lastInsertRowid))});
});
router.get('/reports',(req,res)=>{
 const byStatus=db.prepare('SELECT status,COUNT(*) AS count FROM orders GROUP BY status').all();
 const byService=db.prepare('SELECT service_name AS service,COUNT(*) AS orders,COALESCE(SUM(service_total),0) AS sales FROM orders GROUP BY service_name ORDER BY sales DESC').all();
 const daily=db.prepare("SELECT date(created_at) AS day,COUNT(*) AS orders,COALESCE(SUM(CASE WHEN payment_status='Paid' THEN service_total+pickup_fee ELSE 0 END),0) AS paidSales FROM orders GROUP BY date(created_at) ORDER BY day DESC LIMIT 7").all();
 res.json({data:{byStatus,byService,daily}});
});
router.get('/riders',(req,res)=>{
 const rows=db.prepare("SELECT id,full_name AS fullName,username FROM users WHERE role='rider' ORDER BY full_name").all();
 res.json({data:rows});
});
router.post('/riders',async(req,res,next)=>{
 try {
  const fullName=String(req.body.fullName||'').trim(), username=String(req.body.username||'').trim(), password=String(req.body.password||'');
  if(fullName.length<2 || !/^[a-zA-Z0-9_.-]{3,30}$/.test(username) || password.length<8) return res.status(400).json({error:'Enter a full name, valid username and password of at least 8 characters.'});
  if(db.prepare('SELECT id FROM users WHERE username=?').get(username)) return res.status(409).json({error:'Username already exists.'});
  const hash=await bcrypt.hash(password,12);
  const result=db.prepare("INSERT INTO users(full_name,username,password_hash,role) VALUES(?,?,?,'rider')").run(fullName,username,hash);
  logAction(req,'Created delivery rider',username); res.status(201).json({data:{id:Number(result.lastInsertRowid),fullName,username}});
 } catch(e){next(e);}
});
router.patch('/orders/:id/assign',(req,res)=>{
 const riderId=Number(req.body.riderId);
 const rider=db.prepare("SELECT id FROM users WHERE id=? AND role='rider'").get(riderId);
 if(!rider) return res.status(400).json({error:'Select a valid delivery rider.'});
 const result=db.prepare("UPDATE orders SET rider_id=?,delivery_status='Assigned',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(riderId,Number(req.params.id));
 if(!result.changes) return res.status(404).json({error:'Order not found.'});
 logAction(req,'Assigned delivery rider',`Order #${req.params.id} → rider #${riderId}`); res.json({success:true});
});
export default router;
