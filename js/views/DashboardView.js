import View from './View.js';
import { formatMoney, escapeHTML } from '../logic.js';

export default class DashboardView extends View {
  constructor() {
    super('#dashboard-content');
  }

  renderCustomer(user, orders, services = []) {
    const active = orders.filter(
      o => !['Completed', 'Cancelled'].includes(o.status)
    ).length;

    const completed = orders.filter(
      o => o.status === 'Completed'
    ).length;

    this.render(`
      <section class="welcome-panel">
        <div>
          <span class="eyebrow">CUSTOMER SPACE</span>
          <h1>Good day, ${escapeHTML(user.fullName.split(' ')[0])}.</h1>
          <p>Your laundry, thoughtfully taken care of.</p>
        </div>
        <a class="button button-light" href="#place-order" data-nav="place-order">
          Place an order <span>→</span>
        </a>
      </section>

      <section class="metric-grid">
        <article class="metric-card">
          <span>Total orders</span>
          <strong>${orders.length}</strong>
          <small>All your requests</small>
        </article>
        <article class="metric-card">
          <span>In progress</span>
          <strong>${active}</strong>
          <small>Currently being handled</small>
        </article>
        <article class="metric-card">
          <span>Completed</span>
          <strong>${completed}</strong>
          <small>Ready and finished</small>
        </article>
      </section>

      <section class="content-panel">
        <div class="section-heading">
          <div>
            <span class="eyebrow">YOUR ACTIVITY</span>
            <h2>Recent orders</h2>
          </div>
          <button class="text-link" data-nav="my-orders">View all →</button>
        </div>

        ${
          orders.length
            ? `
              <div class="compact-orders">
                ${orders.slice(0, 3).map(o => `
                  <div class="compact-order">
                    <div>
                      <b>${escapeHTML(o.trackingNumber)}</b>
                      <small>${escapeHTML(o.service)} · ${o.weight} kg</small>
                    </div>
                    <span>${escapeHTML(o.status)}</span>
                    <strong>${formatMoney(o.total)}</strong>
                  </div>
                `).join('')}
              </div>
            `
            : `
              <div class="empty-state">
                <strong>Your first order starts here.</strong>
                <p>Choose a service and schedule your laundry drop-off.</p>
              </div>
            `
        }
      </section>

      <section class="service-showcase">
        <div class="section-heading"><div><span class="eyebrow">FRESHWASH MENU</span><h2>Services made simple</h2><p>Choose the care your clothes need. Prices are per kilogram.</p></div><a class="text-link" href="#place-order" data-nav="place-order">Book a service →</a></div>
        <div class="service-grid">${services.map(service => `<article class="service-card">
          <img src="${escapeHTML(service.image)}" alt="${escapeHTML(service.name)}" loading="lazy">
          <div class="service-card-copy"><span class="service-price">₱${Number(service.price).toFixed(2)} <small>/ kg</small></span><h3>${escapeHTML(service.name)}</h3><p>${escapeHTML(service.description)}</p><a class="button button-primary" href="#place-order" data-nav="place-order">Choose service →</a></div>
        </article>`).join('')}</div>
      </section>
      ${this.renderLaundryVideo()}
    `);
  }

  renderRider(user, orders) {
    const active = orders.filter(o => o.deliveryStatus !== 'Delivered').length;
    this.render(`<section class="welcome-panel"><div><span class="eyebrow">RIDER WORKSPACE</span><h1>Ready to roll, ${escapeHTML(user.fullName.split(' ')[0])}?</h1><p>Your assigned pickups and deliveries, all in one place.</p></div></section>
      <section class="metric-grid"><article class="metric-card"><span>Assigned tasks</span><strong>${orders.length}</strong><small>Orders assigned to you</small></article><article class="metric-card"><span>Active deliveries</span><strong>${active}</strong><small>Still in progress</small></article><article class="metric-card"><span>Delivered</span><strong>${orders.length-active}</strong><small>Successfully completed</small></article></section>
      <section class="content-panel"><div class="section-heading"><div><span class="eyebrow">YOUR ROUTE</span><h2>Assigned orders</h2></div></div><div id="rider-orders-list" class="order-list"></div></section>`);
  }

  renderAdmin(summary) {
    this.render(`
      <section class="welcome-panel admin-welcome">
        <div>
          <span class="eyebrow">OPERATIONS OVERVIEW</span>
          <h1>Good day, Administrator.</h1>
          <p>Here is the latest activity across FreshWash.</p>
        </div>
      </section>

      <section class="metric-grid">
        <article class="metric-card">
          <span>Customers</span>
          <strong>${summary.customers}</strong>
          <small>Registered accounts</small>
        </article>
        <article class="metric-card">
          <span>Total orders</span>
          <strong>${summary.orders}</strong>
          <small>All requests received</small>
        </article>
        <article class="metric-card">
          <span>In progress</span>
          <strong>${summary.active}</strong>
          <small>Orders being handled</small>
        </article>
        <article class="metric-card">
          <span>Completed</span>
          <strong>${summary.completed}</strong>
          <small>Finished orders</small>
        </article>
      </section>

      <section class="content-panel revenue-panel">
        <div>
          <span class="eyebrow">RECORDED PAYMENTS</span>
          <h2>${formatMoney(summary.paidRevenue)}</h2>
          <p>Payments marked as paid by the administrator.</p>
        </div>
      </section>

      ${this.renderLaundryVideo()}
    `);
  }

  renderLaundryVideo() {
    return `
      <section class="content-panel care-panel">
        <div class="section-heading">
          <div>
            <span class="eyebrow">THE FRESHWASH ROUTINE</span>
            <h2>Our Washing Process</h2>
            <p>
              See clothes being carefully washed at FreshWash.
              The video includes its original sound.
            </p>
          </div>
        </div>

        <div class="care-video-wrapper">
          <video
            class="care-video"
            controls
            playsinline
            preload="metadata"
            aria-label="FreshWash clothes washing video">
            <source src="media/freshwash-care-guide.mp4" type="video/mp4">
            Your browser does not support video playback.
          </video>
        </div>
      </section>
    `;
  }
}
