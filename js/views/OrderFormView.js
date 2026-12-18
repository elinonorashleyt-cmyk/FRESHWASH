
import View from './View.js';

import {
  SERVICES,
  PICKUP_FEE,
  calculateOrderTotal,
  formatMoney,
  escapeHTML
} from '../logic.js';

export default class OrderFormView extends View {

  constructor() {
    super('#order-form-panel');
  }

  renderForm() {

    this.render(`
      <form id="order-form" class="form-stack" novalidate>

        <div class="form-grid two-col">

          <label>
            Service

            <select name="serviceId" id="service-id" required>
              <option value="">Select a service</option>

              ${SERVICES.map(service => `
                <option value="${service.id}">
                  ${service.name} · ${formatMoney(service.price)}/kg
                </option>
              `).join('')}

            </select>
          </label>

          <label>
            Estimated weight (kg)

            <input
              name="weight"
              id="weight"
              type="number"
              min="1"
              max="100"
              step="0.5"
              placeholder="e.g. 3.5"
              required
            >
          </label>

          <label>
            Preferred date

            <input
              name="preferredDate"
              id="preferred-date"
              type="date"
              required
            >
          </label>

          <label>
            Contact number

            <input
              name="contactNumber"
              id="contact-number"
              type="tel"
              inputmode="numeric"
              placeholder="09XXXXXXXXX"
              maxlength="11"
              required
            >
          </label>

        </div>

        <fieldset class="dropoff-fieldset">

          <legend>How will you send your laundry?</legend>

          <label class="choice-card">

            <input
              type="radio"
              name="dropoffMethod"
              value="Bring to Shop"
              checked
            >

            <span>
              <strong>Bring to shop</strong>
              <small>
                Drop off your clothes at FreshWash.
                No additional fee.
              </small>
            </span>

            <b>FREE</b>

          </label>

          <label class="choice-card">

            <input
              type="radio"
              name="dropoffMethod"
              value="Request Pickup"
            >

            <span>
              <strong>Request pickup</strong>
              <small>
                We collect your clothes from your address.
              </small>
            </span>

            <b>+₱20</b>

          </label>

        </fieldset>

        <label id="address-wrap" class="hidden">

          Pickup address

          <input
            name="pickupAddress"
            id="pickup-address"
            type="text"
            placeholder="House / street / barangay / city"
          >

          <small class="field-hint">
            Shown only when Request Pickup is selected.
          </small>

        </label>

        <label>
          Payment method

          <select name="paymentMethod">
            <option>Pay at Shop</option>
            <option>Pay on Delivery</option>
          </select>

        </label>

        <label>
          Special instructions
          <span class="muted">(optional)</span>

          <textarea
            name="notes"
            rows="3"
            maxlength="500"
            placeholder="Separate delicate items, stain notes, etc."
          ></textarea>

        </label>

        <div id="order-errors" aria-live="polite"></div>

        <div class="estimate-box">

          <div>
            <span>Service estimate</span>
            <strong id="service-estimate">₱0.00</strong>
          </div>

          <div>
            <span>Pickup fee</span>
            <strong id="pickup-estimate">₱0.00</strong>
          </div>

          <div class="estimate-total">
            <span>Estimated total</span>
            <strong id="total-estimate">₱0.00</strong>
          </div>

        </div>

        <button class="button button-primary" type="submit">
          Submit laundry order
          <span aria-hidden="true">→</span>
        </button>

        <p class="fine-print">
          Final weight and price are confirmed by FreshWash staff
          when the laundry is received.
        </p>

      </form>
    `);

    const date = document.querySelector('#preferred-date');

    date.min = new Date().toISOString().slice(0, 10);

    document
      .querySelectorAll('[name="dropoffMethod"]')
      .forEach(radio => {
        radio.addEventListener('change', () => {
          this.#updateEstimate();
        });
      });

    document
      .querySelector('#service-id')
      .addEventListener('change', () => {
        this.#updateEstimate();
      });

    document
      .querySelector('#weight')
      .addEventListener('input', () => {
        this.#updateEstimate();
      });

    this.#updateEstimate();
  }

  #updateEstimate() {

    const method =
      document.querySelector('[name="dropoffMethod"]:checked')?.value
      || 'Bring to Shop';

    const addressWrap =
      document.querySelector('#address-wrap');

    const address =
      document.querySelector('#pickup-address');

    const isPickup = method === 'Request Pickup';

    addressWrap?.classList.toggle('hidden', !isPickup);

    if (address) {
      address.required = isPickup;
      address.disabled = !isPickup;
    }

    const serviceId =
      document.querySelector('#service-id')?.value;

    const weight =
      document.querySelector('#weight')?.value;

    try {

      const total = calculateOrderTotal({
        serviceId,
        weight: weight || 1,
        dropoffMethod: method
      });

      document.querySelector('#service-estimate').textContent =
        formatMoney(total.serviceTotal);

      document.querySelector('#pickup-estimate').textContent =
        formatMoney(total.pickupFee);

      document.querySelector('#total-estimate').textContent =
        formatMoney(total.total);

    } catch {

      const fee = isPickup ? PICKUP_FEE : 0;

      document.querySelector('#service-estimate').textContent = '—';

      document.querySelector('#pickup-estimate').textContent =
        formatMoney(fee);

      document.querySelector('#total-estimate').textContent = '—';

    }
  }

  addHandlerSubmit(handler) {

    // IMPORTANT FIX:
    // Attach the listener to the permanent container.
    // The actual order form is created dynamically by renderForm().

    const container = document.querySelector(this.selector);

    container?.addEventListener('submit', event => {

      const form = event.target;

      if (form.id !== 'order-form') {
        return;
      }

      event.preventDefault();

      const data = Object.fromEntries(
        new FormData(form).entries()
      );

      handler({
        ...data,
        weight: Number(data.weight)
      });

    });

  }

  showError(message) {

    const target = document.querySelector('#order-errors');

    if (target) {

      target.innerHTML = `
        <p class="alert alert-error" role="alert">
          ${escapeHTML(message)}
        </p>
      `;

    }

  }

  showSuccess(message) {

    const target = document.querySelector('#order-errors');

    if (target) {

      target.innerHTML = `
        <p class="alert alert-success" role="status">
          ${escapeHTML(message)}
        </p>
      `;

    }

  }

}
