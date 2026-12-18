import { calculateOrderTotal, assertValidOrderInput } from './logic.js';

const API = '/api';
let token = sessionStorage.getItem('freshwash_token') || '';
let currentUser = null;

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const model = {
  get user() { return currentUser; },
  get isAuthenticated() { return Boolean(token && currentUser); },
  async register(details) { return request('/auth/register', { method: 'POST', body: JSON.stringify(details) }); },
  async login(credentials) {
    const result = await request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
    token = result.token;
    currentUser = result.user;
    sessionStorage.setItem('freshwash_token', token);
    return result.user;
  },
  async restoreSession() {
    if (!token) return null;
    try { const result = await request('/auth/me'); currentUser = result.user; return currentUser; }
    catch { this.logout(); return null; }
  },
  logout() { token = ''; currentUser = null; sessionStorage.removeItem('freshwash_token'); },
  async getServices() { return (await request('/services')).data; },
  async getOrders(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/orders${query ? `?${query}` : ''}`);
  },
  async getOrder(id) { return (await request(`/orders/${id}`)).data; },
  async createOrder(order) { assertValidOrderInput(order); calculateOrderTotal(order); return (await request('/orders', { method: 'POST', body: JSON.stringify(order) })).data; },
  async updateOrder(id, order) { return (await request(`/orders/${id}`, { method: 'PUT', body: JSON.stringify(order) })).data; },
  async updateStatus(id, status) { return (await request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })).data; },
  async updatePayment(id, paymentStatus) { return (await request(`/orders/${id}/payment`, { method: 'PATCH', body: JSON.stringify({ paymentStatus }) })).data; },
  async deleteOrder(id) { return request(`/orders/${id}`, { method: 'DELETE' }); },
  async getAdminSummary() { return (await request('/admin/summary')).data; },
  async getCustomers(search = '') { return (await request(`/admin/customers?search=${encodeURIComponent(search)}`)).data; },
  async getRiders() { return (await request('/admin/riders')).data; },
  async getReports() { return (await request('/admin/reports')).data; },
  async getOperations() { return request('/admin/operations'); },
  async addInventoryItem(data) { return request('/admin/inventory',{method:'POST',body:JSON.stringify(data)}); },
  async addExpense(data) { return request('/admin/expenses',{method:'POST',body:JSON.stringify(data)}); },
  async createRider(data) { return (await request('/admin/riders',{method:'POST',body:JSON.stringify(data)})).data; },
  async assignRider(orderId,riderId) { return request(`/admin/orders/${orderId}/assign`,{method:'PATCH',body:JSON.stringify({riderId})}); },
  async getRiderOrders() { return (await request('/rider/orders')).data; },
  async updateDeliveryStatus(id,deliveryStatus) { return (await request(`/rider/orders/${id}/status`,{method:'PATCH',body:JSON.stringify({deliveryStatus})})).data; }
};
