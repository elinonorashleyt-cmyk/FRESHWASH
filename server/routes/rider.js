import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRider } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth, requireRider);
const select = `SELECT o.*,u.full_name AS customer_name FROM orders o JOIN users u ON u.id=o.user_id`;
const map = r => ({ id:r.id, trackingNumber:r.tracking_number, customerName:r.customer_name, service:r.service_name, weight:r.weight, pickupAddress:r.pickup_address, contactNumber:r.contact_number, preferredDate:r.preferred_date, status:r.status, deliveryStatus:r.delivery_status, total:r.service_total+r.pickup_fee });
router.get('/orders',(req,res)=>{
 const rows=db.prepare(`${select} WHERE o.rider_id=? ORDER BY o.created_at DESC`).all(req.user.id);
 res.json({data:rows.map(map)});
});
router.patch('/orders/:id/status',(req,res)=>{
 const status=String(req.body.deliveryStatus||'');
 if(!['Picked Up','On the Way','Delivered'].includes(status)) return res.status(400).json({error:'Choose a valid delivery status.'});
 const order=db.prepare('SELECT id FROM orders WHERE id=? AND rider_id=?').get(Number(req.params.id),req.user.id);
 if(!order) return res.status(404).json({error:'Assigned order not found.'});
 db.prepare('UPDATE orders SET delivery_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status,order.id);
 db.prepare('INSERT INTO activity_logs(actor_name,actor_role,action,details) VALUES(?,?,?,?)').run(req.user.username,req.user.role,'Updated delivery status',`Order #${order.id} → ${status}`);
 if(status==='Delivered') db.prepare("UPDATE orders SET status='Completed' WHERE id=?").run(order.id);
 res.json({data:map(db.prepare(`${select} WHERE o.id=?`).get(order.id))});
});
export default router;
