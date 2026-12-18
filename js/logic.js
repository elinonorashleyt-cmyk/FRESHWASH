// Pure business rules: no DOM, browser storage, or network access in this module.
export const PICKUP_FEE = 20;
export const SERVICES = Object.freeze([
  { id: 'wash', name: 'Wash', price: 30 },
  { id: 'dry', name: 'Dry', price: 25 },
  { id: 'fold', name: 'Fold', price: 15 },
  { id: 'wash-dry-fold', name: 'Wash, Dry & Fold', price: 50 }
]);

export function calculateOrderTotal({ serviceId, weight, dropoffMethod = 'Bring to Shop' }) {
  const service = SERVICES.find(item => item.id === serviceId);
  const quantity = Number(weight);
  if (!service) throw new Error('Choose a valid laundry service.');
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 100) throw new Error('Weight must be between 1 and 100 kg.');
  if (!['Bring to Shop', 'Request Pickup'].includes(dropoffMethod)) throw new Error('Choose a valid drop-off method.');
  const serviceTotal = service.price * quantity;
  const pickupFee = dropoffMethod === 'Request Pickup' ? PICKUP_FEE : 0;
  return { serviceTotal, pickupFee, total: serviceTotal + pickupFee };
}

export function validateOrderInput(input) {
  const errors = {};
  if (!SERVICES.some(service => service.id === input.serviceId)) errors.serviceId = 'Select a laundry service.';
  const weight = Number(input.weight);
  if (!Number.isFinite(weight) || weight < 1 || weight > 100) errors.weight = 'Enter a weight from 1 to 100 kg.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.preferredDate || '')) errors.preferredDate = 'Choose a valid date.';
  else if (input.preferredDate < new Date().toISOString().slice(0, 10)) errors.preferredDate = 'Date cannot be in the past.';
  if (!/^09\d{9}$/.test(String(input.contactNumber || '').trim())) errors.contactNumber = 'Use an 11-digit number starting with 09.';
  if (input.dropoffMethod === 'Request Pickup' && String(input.pickupAddress || '').trim().length < 8) errors.pickupAddress = 'Enter a complete pickup address.';
  if (!['Bring to Shop', 'Request Pickup'].includes(input.dropoffMethod)) errors.dropoffMethod = 'Select a drop-off option.';
  return errors;
}


export function assertValidOrderInput(input) {
  const errors = validateOrderInput(input);
  const firstError = Object.values(errors)[0];
  if (firstError) throw new Error(firstError);
  return true;
}

export function formatMoney(value) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value) || 0);
}

export function formatDate(value) {
  if (!value) return 'Not scheduled';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(date);
}

export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
