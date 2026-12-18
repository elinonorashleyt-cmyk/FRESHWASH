import View from './View.js';
import { escapeHTML, formatMoney, formatDate } from '../logic.js';
export default class OrderListView extends View {
  constructor(selector) { super(selector); }
  renderOrders(orders, { admin = false, riders = [] } = {}) {
    if (!orders.length) return this.render('<div class="empty-state"><strong>No orders found</strong><p>New laundry orders will appear here.</p></div>');
    this.render(orders.map(order => `<article class="order-card">
      <div class="order-card-top"><div><span class="eyebrow">TRACKING NUMBER</span><h3>${escapeHTML(order.trackingNumber)}</h3></div><span class="status status-${order.status.toLowerCase().replaceAll(' ','-')}">${escapeHTML(order.status)}</span></div>
      ${admin ? `<p class="order-customer">${escapeHTML(order.customerName)} <span>@${escapeHTML(order.customerUsername)}</span></p>` : ''}
      <div class="order-facts"><span><small>Service</small><b>${escapeHTML(order.service)}</b></span><span><small>Weight</small><b>${order.weight} kg</b></span><span><small>Schedule</small><b>${formatDate(order.preferredDate)}</b></span><span><small>Estimated total</small><b>${formatMoney(order.total)}</b></span></div>
      <div class="order-extra"><span>${escapeHTML(order.dropoffMethod)}${order.pickupFee ? ` · ${formatMoney(order.pickupFee)} pickup fee` : ' · No extra fee'}</span><span>Payment: ${escapeHTML(order.paymentStatus)} · Delivery: ${escapeHTML(order.deliveryStatus || 'Not Assigned')}</span></div>
      ${order.pickupAddress ? `<p class="address-line">Pickup address: ${escapeHTML(order.pickupAddress)}</p>` : ''}
      ${admin ? `<div class="admin-controls"><label>Assign rider<select data-assign-rider="${order.id}"><option value="">${order.riderName ? escapeHTML(order.riderName) : 'Not assigned'}</option>${riders.map(r=>`<option value="${r.id}" ${order.riderId===r.id?'selected':''}>${escapeHTML(r.fullName)}</option>`).join('')}</select></label><label>Order status<select data-action="status" data-id="${order.id}">${['Received','Processing','Ready for Pickup','Completed','Cancelled'].map(s => `<option ${s === order.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label>Payment<select data-action="payment" data-id="${order.id}"><option ${order.paymentStatus === 'Unpaid' ? 'selected' : ''}>Unpaid</option><option ${order.paymentStatus === 'Paid' ? 'selected' : ''}>Paid</option></select></label></div>` : order.status === 'Received' ? `<button class="button button-quiet button-cancel" data-action="cancel" data-id="${order.id}">Cancel order</button>` : ''}
    </article>`).join(''));
  }
  addHandlerAction(handler) { this.addHandlerClick(event => { const control = event.target.closest('[data-action]'); if (control && control.tagName === 'BUTTON') handler({ action: control.dataset.action, id: Number(control.dataset.id) }); }); }
  addHandlerChange(handler) { document.querySelector(this.selector)?.addEventListener('change', event => { const control = event.target.closest('[data-action]'); if (control && control.tagName === 'SELECT') handler({ action: control.dataset.action, id: Number(control.dataset.id), value: control.value }); }); }
}
