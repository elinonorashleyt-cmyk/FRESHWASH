import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { db, services } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
const logAction=(req,action,details='')=>db.prepare('INSERT INTO activity_logs(actor_name,actor_role,action,details) VALUES(?,?,?,?)').run(req.user.username,req.user.role,action,details);
const STATUSES = ['Received', 'Processing', 'Ready for Pickup', 'Completed', 'Cancelled'];
const asOrder = row => ({
  id: row.id, trackingNumber: row.tracking_number, userId: row.user_id,
  customerName: row.customer_name, customerUsername: row.customer_username, riderId: row.rider_id, riderName: row.rider_name || null, deliveryStatus: row.delivery_status,
  serviceId: row.service_id, service: row.service_name, weight: row.weight,
  unitPrice: row.unit_price, serviceTotal: row.service_total,
  dropoffMethod: row.dropoff_method, pickupFee: row.pickup_fee,
  pickupAddress: row.pickup_address, preferredDate: row.preferred_date,
  contactNumber: row.contact_number, notes: row.notes, status: row.status,
  paymentMethod: row.payment_method, paymentStatus: row.payment_status,
  createdAt: row.created_at, updatedAt: row.updated_at,
  total: row.service_total + row.pickup_fee
});
const selectWithUser = `SELECT o.*, u.full_name AS customer_name, u.username AS customer_username, r.full_name AS rider_name FROM orders o JOIN users u ON u.id=o.user_id LEFT JOIN users r ON r.id=o.rider_id`;
const getById = id => db.prepare(`${selectWithUser} WHERE o.id = ?`).get(id);
const tracking = () => `FW-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

function validateOrder(body) {
  const service = services.find(item => item.id === body.serviceId);
  const weight = Number(body.weight);
  const date = String(body.preferredDate || '');
  const dropoff = body.dropoffMethod || 'Bring to Shop';
  const contact = String(body.contactNumber || '').trim();
  if (!service) throw Object.assign(new Error('Choose a valid laundry service.'), { status: 400 });
  if (!Number.isFinite(weight) || weight < 1 || weight > 100) throw Object.assign(new Error('Weight must be between 1 and 100 kg.'), { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00`))) throw Object.assign(new Error('Choose a valid preferred date.'), { status: 400 });
  if (date < new Date().toISOString().slice(0, 10)) throw Object.assign(new Error('Preferred date cannot be in the past.'), { status: 400 });
  if (!/^09\d{9}$/.test(contact)) throw Object.assign(new Error('Enter a valid 11-digit Philippine mobile number starting with 09.'), { status: 400 });
  if (!['Bring to Shop', 'Request Pickup'].includes(dropoff)) throw Object.assign(new Error('Choose a valid drop-off method.'), { status: 400 });
  const address = String(body.pickupAddress || '').trim();
  if (dropoff === 'Request Pickup' && address.length < 8) throw Object.assign(new Error('Enter a complete pickup address.'), { status: 400 });
  return { service, weight, date, dropoff, contact, address: dropoff === 'Request Pickup' ? address : null, fee: dropoff === 'Request Pickup' ? 20 : 0 };
}

router.get('/', requireAuth, (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();
  const where = [];
  const params = [];
  if (req.user.role !== 'admin') { where.push('o.user_id = ?'); params.push(req.user.id); }
  if (status && STATUSES.includes(status)) { where.push('o.status = ?'); params.push(status); }
  if (search) { where.push('(o.tracking_number LIKE ? OR u.full_name LIKE ? OR u.username LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS count FROM orders o JOIN users u ON u.id=o.user_id ${clause}`).get(...params).count;
  const rows = db.prepare(`${selectWithUser} ${clause} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, (page - 1) * limit);
  res.json({ data: rows.map(asOrder), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

router.get('/:id', requireAuth, (req, res) => {
  const order = getById(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (req.user.role !== 'admin' && order.user_id !== req.user.id) return res.status(403).json({ error: 'You cannot view another customer’s order.' });
  res.json({ data: asOrder(order) });
});

router.post('/', requireAuth, (req, res, next) => {
  try {
    if (req.user.role !== 'customer') return res.status(403).json({ error: 'Only customer accounts can place orders.' });
    const input = validateOrder(req.body);
    const serviceTotal = input.weight * input.service.price;
    const result = db.prepare(`INSERT INTO orders (tracking_number,user_id,service_id,service_name,weight,unit_price,service_total,dropoff_method,pickup_fee,pickup_address,preferred_date,contact_number,notes,payment_method) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(tracking(), req.user.id, input.service.id, input.service.name, input.weight, input.service.price, serviceTotal, input.dropoff, input.fee, input.address, input.date, input.contact, String(req.body.notes || '').trim().slice(0, 500), String(req.body.paymentMethod || 'Pay at Shop'));
    res.status(201).json({ data: asOrder(getById(Number(result.lastInsertRowid))) });
  } catch (error) { next(error); }
});

router.put('/:id', requireAuth, (req, res, next) => {
  try {
    const existing = getById(Number(req.params.id));
    if (!existing) return res.status(404).json({ error: 'Order not found.' });
    if (req.user.role !== 'admin' && existing.user_id !== req.user.id) return res.status(403).json({ error: 'You cannot edit another customer’s order.' });
    if (req.user.role !== 'admin') {
      if (existing.status !== 'Received') return res.status(409).json({ error: 'Only orders marked Received can be edited.' });
      const input = validateOrder(req.body);
      const total = input.weight * input.service.price;
      db.prepare(`UPDATE orders SET service_id=?,service_name=?,weight=?,unit_price=?,service_total=?,dropoff_method=?,pickup_fee=?,pickup_address=?,preferred_date=?,contact_number=?,notes=?,payment_method=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
        .run(input.service.id,input.service.name,input.weight,input.service.price,total,input.dropoff,input.fee,input.address,input.date,input.contact,String(req.body.notes || '').trim().slice(0,500),String(req.body.paymentMethod || 'Pay at Shop'),existing.id);
    } else {
      const status = String(req.body.status || existing.status);
      const paymentStatus = String(req.body.paymentStatus || existing.payment_status);
      if (!STATUSES.includes(status) || !['Paid','Unpaid'].includes(paymentStatus)) return res.status(400).json({ error: 'Invalid status or payment status.' });
      db.prepare('UPDATE orders SET status=?,payment_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status,paymentStatus,existing.id);
    }
    if(req.user.role==='admin') logAction(req,'Updated order',`Order #${existing.id}: ${req.body.status || existing.status}`);
    res.json({ data: asOrder(getById(existing.id)) });
  } catch (error) { next(error); }
});

router.patch('/:id/status', requireAuth, requireAdmin, (req, res) => {
  const order = getById(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const status = String(req.body.status || '');
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid order status.' });
  db.prepare('UPDATE orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status, order.id);
  logAction(req,'Changed order status',`Order #${order.id} → ${status}`);
  res.json({ data: asOrder(getById(order.id)) });
});

router.patch('/:id/payment', requireAuth, requireAdmin, (req, res) => {
  const order = getById(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const paymentStatus = String(req.body.paymentStatus || '');
  if (!['Paid','Unpaid'].includes(paymentStatus)) return res.status(400).json({ error: 'Payment status must be Paid or Unpaid.' });
  db.prepare('UPDATE orders SET payment_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(paymentStatus, order.id);
  logAction(req,'Updated payment',`Order #${order.id} → ${paymentStatus}`);
  res.json({ data: asOrder(getById(order.id)) });
});

router.delete('/:id', requireAuth, (req, res) => {
  const order = getById(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (req.user.role !== 'admin' && order.user_id !== req.user.id) return res.status(403).json({ error: 'You cannot delete another customer’s order.' });
  if (req.user.role !== 'admin' && order.status !== 'Received') return res.status(409).json({ error: 'Only orders marked Received can be cancelled.' });
  if (req.user.role === 'admin') db.prepare('DELETE FROM orders WHERE id=?').run(order.id);
  else db.prepare("UPDATE orders SET status='Cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(order.id);
  res.status(204).end();
});

export default router;
