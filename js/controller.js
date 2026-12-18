
import { model } from './model.js';
import { validateOrderInput, escapeHTML, formatMoney, formatDate } from './logic.js';
import AuthView from './views/AuthView.js';
import DashboardView from './views/DashboardView.js';
import OrderFormView from './views/OrderFormView.js';
import OrderListView from './views/OrderListView.js';

const $ = selector => document.querySelector(selector);
const authView = new AuthView();
const dashboardView = new DashboardView();
const orderFormView = new OrderFormView();
const customerOrdersView = new OrderListView('#customer-orders-list');
const adminOrdersView = new OrderListView('#admin-orders-list');

let currentOrders = [];
let orderConfirmation = '';

function showApp(user) {
  $('#auth-screen').classList.add('hidden');
  $('#app-shell').classList.remove('hidden');
  $('#user-name').textContent = user.fullName;
  $('#user-role').textContent = user.role === 'admin' ? 'Administrator' : user.role === 'rider' ? 'Delivery Rider' : 'Customer account';
  $('#user-initial').textContent = user.fullName.trim().charAt(0).toUpperCase();

  document.body.dataset.role = user.role;

  document.querySelectorAll('[data-role="admin"]').forEach(el =>
    el.classList.toggle('hidden', user.role !== 'admin')
  );

  document.querySelectorAll('[data-role="customer"]').forEach(el =>
    el.classList.toggle('hidden', user.role !== 'customer')
  );
  document.querySelectorAll('[data-role="rider"]').forEach(el =>
    el.classList.toggle('hidden', user.role !== 'rider')
  );

  navigate('overview');
}

function showAuth() {
  model.logout();

  $('#app-shell').classList.add('hidden');
  $('#auth-screen').classList.remove('hidden');
  $('#login-form').reset();
  $('#register-form').reset();
  $('#auth-message').innerHTML = '';

  $('#register-panel').classList.add('hidden');
  $('#login-panel').classList.remove('hidden');
}

function navigate(section) {
  document.querySelectorAll('[data-page]').forEach(page =>
    page.classList.toggle('active', page.dataset.page === section)
  );

  document.querySelectorAll('[data-nav]').forEach(link =>
    link.classList.toggle('active', link.dataset.nav === section)
  );

  const titles = {
    overview: 'Overview',
    'place-order': 'Place an order',
    'my-orders': model.user.role === 'admin' ? 'All orders' : 'My orders',
    tracking: 'Track an order',
    customers: 'Customers',
    riders: 'Delivery riders',
    reports: 'Sales reports',
    operations: 'Inventory & expenses',
    profile: 'My profile'
  };

  $('#page-title').textContent = titles[section] || 'FreshWash';

  if (section === 'overview') loadOverview();
  if (section === 'riders') loadRiders();
  if (section === 'reports') loadReports();
  if (section === 'operations') loadOperations();
  if (section === 'place-order') orderFormView.renderForm();

  if (section === 'my-orders') {
    if (model.user.role === 'rider') { loadRiderOrders(); return; }
    if (model.user.role === 'admin') {
      loadAdminOrders();
    } else {
      loadOrders();
    }
  }

  if (section === 'tracking') {
    $('#tracking-result').innerHTML = '';
  }

  if (section === 'customers') loadCustomers();
  if (section === 'profile') renderProfile();

  $('#sidebar').classList.remove('mobile-open');
}

async function loadOverview() {
  try {
    if (model.user.role === 'admin') {
      dashboardView.renderAdmin(await model.getAdminSummary());
    } else {
      if (model.user.role === 'rider') {
        const orders = await model.getRiderOrders();
        dashboardView.renderRider(model.user, orders);
        renderRiderOrders(orders);
        return;
      }
      const result = await model.getOrders({ limit: 10 });
      currentOrders = result.data;
      dashboardView.renderCustomer(model.user, result.data, await model.getServices());
    }
  } catch (error) {
    dashboardView.renderError(escapeHTML(error.message));
  }
}

async function loadOrders() {
  customerOrdersView.renderSpinner();

  try {
    const result = await model.getOrders({
      page: 1,
      limit: 50
    });

    currentOrders = result.data;
    customerOrdersView.renderOrders(result.data);

    // Keep the successful order confirmation visible
    // after the customer is redirected to My Orders.
    if (orderConfirmation) {
      const confirmation = document.createElement('p');

      confirmation.className = 'alert alert-success';
      confirmation.setAttribute('role', 'status');
      confirmation.textContent = orderConfirmation;

      $('#customer-orders-list').prepend(confirmation);

      orderConfirmation = '';
    }

  } catch (error) {
    customerOrdersView.renderError(escapeHTML(error.message));
  }
}

async function loadAdminOrders() {
  adminOrdersView.renderSpinner();

  try {
    const search = $('#admin-search').value.trim();
    const status = $('#admin-filter').value;

    const result = await model.getOrders({
      page: 1,
      limit: 50,
      search,
      status
    });

    const riders = await model.getRiders();
    adminOrdersView.renderOrders(result.data, { admin: true, riders });

  } catch (error) {
    adminOrdersView.renderError(escapeHTML(error.message));
  }
}

async function loadRiderOrders() {
  $('#rider-orders-list').innerHTML = '<div class="spinner"></div>';
  try { renderRiderOrders(await model.getRiderOrders()); }
  catch(error) { $('#rider-orders-list').innerHTML = `<p class="alert alert-error">${escapeHTML(error.message)}</p>`; }
}
function renderRiderOrders(orders) {
  const target = $('#rider-orders-list');
  if (!target) return;
  target.innerHTML = orders.length ? orders.map(o => `<article class="order-card">
    <div class="order-card-top"><div><span class="eyebrow">${escapeHTML(o.trackingNumber)}</span><h3>${escapeHTML(o.customerName)}</h3></div><span class="status">${escapeHTML(o.deliveryStatus)}</span></div>
    <div class="order-facts"><span><small>Service</small><b>${escapeHTML(o.service)}</b></span><span><small>Pickup date</small><b>${formatDate(o.preferredDate)}</b></span><span><small>Contact</small><b>${escapeHTML(o.contactNumber)}</b></span><span><small>Amount</small><b>${formatMoney(o.total)}</b></span></div>
    <p class="address-line">Pickup / delivery address: ${escapeHTML(o.pickupAddress || 'Customer will bring laundry to shop')}</p>
    <label class="rider-status-control">Update delivery progress<select data-rider-status="${o.id}">${['Assigned','Picked Up','On the Way','Delivered'].map(s=>`<option ${s===o.deliveryStatus?'selected':''}>${s}</option>`).join('')}</select></label>
  </article>`).join('') : '<div class="empty-state"><strong>No assigned deliveries yet.</strong><p>Your administrator will assign orders to you here.</p></div>';
}
async function loadOperations() {
 try {
  const data=await model.getOperations();
  $('#inventory-list').innerHTML=data.inventory.length?data.inventory.map(i=>`<div class="customer-row"><div><b>${escapeHTML(i.name)}</b><small>${Number(i.quantity)} ${escapeHTML(i.unit)} available</small></div><span class="${Number(i.quantity)<=Number(i.low_stock_at)?'low-stock':''}">${Number(i.quantity)<=Number(i.low_stock_at)?'LOW STOCK':'In stock'} · alert at ${i.low_stock_at}</span></div>`).join(''):'<p class="empty-state">No inventory items recorded.</p>';
  $('#expenses-list').innerHTML=data.expenses.length?data.expenses.map(e=>`<div class="customer-row"><div><b>${escapeHTML(e.title)}</b><small>${escapeHTML(e.category)} · ${formatDate(e.expense_date)}</small></div><strong>${formatMoney(e.amount)}</strong></div>`).join(''):'<p class="empty-state">No expenses recorded.</p>';
  $('#activity-list').innerHTML=data.activity.length?data.activity.map(a=>`<div class="customer-row"><div><b>${escapeHTML(a.action)}</b><small>${escapeHTML(a.actor_name)} · ${escapeHTML(a.actor_role)} · ${escapeHTML(a.details)}</small></div><span>${formatDate(a.created_at)}</span></div>`).join(''):'<p class="empty-state">No activity recorded yet. New admin actions will appear here.</p>';
 } catch(e) { window.alert(e.message); }
}

async function loadReports() {
 const target=$('#reports-content'); if(!target)return;
 try { const data=await model.getReports();
 const status=data.byStatus.map(x=>`${escapeHTML(x.status)}: ${x.count}`).join(' · ') || 'No orders yet';
 target.innerHTML=`<article class="metric-card"><span>Order status breakdown</span><strong>${data.byStatus.reduce((n,x)=>n+x.count,0)}</strong><small>${status}</small></article>
 ${data.byService.map(x=>`<article class="metric-card"><span>${escapeHTML(x.service)}</span><strong>${x.orders}</strong><small>₱${Number(x.sales).toFixed(2)} service sales</small></article>`).join('')}
 <article class="metric-card"><span>Last 7 days</span><strong>${data.daily.reduce((n,x)=>n+x.orders,0)}</strong><small>Orders recorded in recent days</small></article>`;
 } catch(e){target.innerHTML=`<p class="alert alert-error">${escapeHTML(e.message)}</p>`;}
}
async function loadRiders() {
  const list=$('#riders-list'); if(!list) return;
  try { const riders=await model.getRiders(); list.innerHTML=riders.map(r=>`<div class="customer-row"><div><b>${escapeHTML(r.fullName)}</b><small>@${escapeHTML(r.username)}</small></div><span>Delivery rider</span></div>`).join('') || '<p class="empty-state">No riders added yet.</p>'; }
  catch(e){list.innerHTML=`<p class="alert alert-error">${escapeHTML(e.message)}</p>`;}
}
async function loadCustomers() {
  $('#customers-list').innerHTML = '<div class="spinner"></div>';

  try {
    const customers = await model.getCustomers(
      $('#customer-search').value
    );

    $('#customers-list').innerHTML = customers.length
      ? customers.map(c => `
          <article class="customer-row">
            <div>
              <b>${escapeHTML(c.fullName)}</b>
              <small>@${escapeHTML(c.username)}</small>
            </div>
            <span>${c.orderCount} orders</span>
            <small>Joined ${formatDate(c.createdAt)}</small>
          </article>
        `).join('')
      : '<div class="empty-state">No customer records found.</div>';

  } catch (error) {
    $('#customers-list').innerHTML = `
      <p class="alert alert-error">
        ${escapeHTML(error.message)}
      </p>
    `;
  }
}

function renderProfile() {
  const user = model.user;

  $('#profile-content').innerHTML = `
    <div class="profile-detail">
      <span>Full name</span>
      <b>${escapeHTML(user.fullName)}</b>
    </div>

    <div class="profile-detail">
      <span>Username</span>
      <b>${escapeHTML(user.username)}</b>
    </div>

    <div class="profile-detail">
      <span>Account type</span>
      <b>${user.role === 'admin' ? 'Administrator' : 'Customer'}</b>
    </div>

    <p class="field-hint">
      Pickup addresses are collected per order only when Request Pickup is selected.
    </p>
  `;
}

async function handleLogin(credentials) {
  authView.clearMessage();

  if (!credentials.username || !credentials.password) {
    return authView.showMessage('Enter your username and password.');
  }

  try {
    const user = await model.login(credentials);
    showApp(user);
  } catch (error) {
    authView.showMessage(escapeHTML(error.message));
  }
}

async function handleRegister(details) {
  authView.clearMessage();

  if (details.fullName.length < 2) {
    return authView.showMessage('Enter your full name.');
  }

  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(details.username)) {
    return authView.showMessage(
      'Username must be 3–30 characters and may contain letters, numbers, dots, underscores or hyphens.'
    );
  }

  if (details.password.length < 8) {
    return authView.showMessage(
      'Password must contain at least 8 characters.'
    );
  }

  if (details.password !== details.confirmPassword) {
    return authView.showMessage('Passwords do not match.');
  }

  try {
    const { confirmPassword, ...payload } = details;

    await model.register(payload);

    $('#register-form').reset();
    $('#register-panel').classList.add('hidden');
    $('#login-panel').classList.remove('hidden');
    $('#login-username').value = details.username;

    authView.showMessage(
      'Your account has been created. You can now log in.',
      'success'
    );

  } catch (error) {
    authView.showMessage(escapeHTML(error.message));
  }
}

async function handleCreateOrder(data) {
  const errors = validateOrderInput(data);

  if (Object.keys(errors).length) {
    return orderFormView.showError(
      Object.values(errors).join(' ')
    );
  }

  try {
    const order = await model.createOrder(data);

    orderConfirmation =
      `Your order was submitted successfully. Tracking number: ${order.trackingNumber}. Estimated total: ${formatMoney(order.total)}.`;

    $('#order-form').reset();

    // Navigate to My Orders, where the confirmation
    // and newly saved order will be displayed.
    navigate('my-orders');

  } catch (error) {
    orderFormView.showError(escapeHTML(error.message));
  }
}

async function handleCustomerAction({ action, id }) {
  if (action !== 'cancel') return;

  if (!window.confirm('Cancel this order?')) return;

  try {
    await model.deleteOrder(id);
    await loadOrders();
  } catch (error) {
    window.alert(error.message);
  }
}

async function handleAdminAction({ action, id, value }) {
  try {
    if (action === 'status') {
      await model.updateStatus(id, value);
    }

    if (action === 'payment') {
      await model.updatePayment(id, value);
    }

    await loadAdminOrders();

  } catch (error) {
    window.alert(error.message);
  }
}

$('#show-register').addEventListener('click', () => {
  $('#login-panel').classList.add('hidden');
  $('#register-panel').classList.remove('hidden');
  authView.clearMessage();
});

$('#show-login').addEventListener('click', () => {
  $('#register-panel').classList.add('hidden');
  $('#login-panel').classList.remove('hidden');
  authView.clearMessage();
});

authView.addHandlerLogin(handleLogin);
authView.addHandlerRegister(handleRegister);

orderFormView.addHandlerSubmit(handleCreateOrder);

customerOrdersView.addHandlerAction(handleCustomerAction);
adminOrdersView.addHandlerChange(handleAdminAction);

document.addEventListener('click', event => {
  const nav = event.target.closest('[data-nav]');

  if (nav) {
    event.preventDefault();
    navigate(nav.dataset.nav);
  }
});


$('#inventory-form')?.addEventListener('submit',async event=>{
 event.preventDefault();
 try {await model.addInventoryItem({name:$('#inventory-name').value.trim(),quantity:$('#inventory-quantity').value,unit:$('#inventory-unit').value.trim(),lowStockAt:$('#inventory-low').value});event.target.reset();$('#inventory-unit').value='pcs';$('#inventory-low').value='5';await loadOperations();}
 catch(e){window.alert(e.message);}
});
$('#expense-form')?.addEventListener('submit',async event=>{
 event.preventDefault();
 try {await model.addExpense({title:$('#expense-title').value.trim(),category:$('#expense-category').value,amount:$('#expense-amount').value,expenseDate:$('#expense-date').value});event.target.reset();await loadOperations();}
 catch(e){window.alert(e.message);}
});

$('#rider-create-form')?.addEventListener('submit', async event => {
 event.preventDefault(); const data={fullName:$('#rider-fullname').value.trim(),username:$('#rider-username').value.trim(),password:$('#rider-password').value};
 try { await model.createRider(data); event.target.reset(); await loadRiders(); window.alert('Delivery rider account created.'); }
 catch(e){window.alert(e.message);}
});
document.addEventListener('change', async event => {
 const riderStatus=event.target.closest('[data-rider-status]');
 if(riderStatus){try{await model.updateDeliveryStatus(Number(riderStatus.dataset.riderStatus),riderStatus.value); await loadRiderOrders();}catch(e){window.alert(e.message);}}
 const assignment=event.target.closest('[data-assign-rider]');
 if(assignment && assignment.value){try{await model.assignRider(Number(assignment.dataset.assignRider),Number(assignment.value)); await loadAdminOrders();}catch(e){window.alert(e.message);}}
});

$('#logout-button').addEventListener('click', showAuth);

$('#mobile-menu').addEventListener('click', () => {
  $('#sidebar').classList.toggle('mobile-open');
});

$('#tracking-form').addEventListener('submit', async event => {
  event.preventDefault();

  const tracking = $('#tracking-number').value.trim().toUpperCase();

  $('#tracking-result').innerHTML = '<div class="spinner"></div>';

  try {
    const result = await model.getOrders({
      limit: 50,
      search: tracking
    });

    const order = result.data.find(
      item => item.trackingNumber.toUpperCase() === tracking
    );

    if (!order) {
      throw new Error('No order found with that tracking number.');
    }

    $('#tracking-result').innerHTML = `
      <article class="order-card">
        <div class="order-card-top">
          <div>
            <span class="eyebrow">TRACKING NUMBER</span>
            <h3>${escapeHTML(order.trackingNumber)}</h3>
          </div>
          <span class="status">${escapeHTML(order.status)}</span>
        </div>

        <div class="order-facts">
          <span>
            <small>Service</small>
            <b>${escapeHTML(order.service)}</b>
          </span>

          <span>
            <small>Weight</small>
            <b>${order.weight} kg</b>
          </span>

          <span>
            <small>Schedule</small>
            <b>${formatDate(order.preferredDate)}</b>
          </span>

          <span>
            <small>Total</small>
            <b>${formatMoney(order.total)}</b>
          </span>
        </div>

        <p class="order-extra">
          ${escapeHTML(order.dropoffMethod)} ·
          ${escapeHTML(order.paymentStatus)}
        </p>
      </article>
    `;

  } catch (error) {
    $('#tracking-result').innerHTML = `
      <p class="alert alert-error">
        ${escapeHTML(error.message)}
      </p>
    `;
  }
});

$('#admin-search').addEventListener('input', loadAdminOrders);
$('#admin-filter').addEventListener('change', loadAdminOrders);
$('#customer-search').addEventListener('input', loadCustomers);

const user = await model.restoreSession();

if (user) {
  showApp(user);
}
