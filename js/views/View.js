export default class View {
  #parentElement;
  constructor(selector) { this.selector = selector; this.#parentElement = document.querySelector(selector); }
  render(markup) { if (this.#parentElement) this.#parentElement.innerHTML = markup; }
  update(markup) { if (this.#parentElement) this.#parentElement.innerHTML = markup; }
  renderError(message) {
    if (!this.#parentElement) return;
    this.#parentElement.innerHTML = `<p class="alert alert-error" role="alert">${message}</p>`;
  }
  renderSpinner() {
    if (this.#parentElement) this.#parentElement.innerHTML = '<div class="spinner" aria-label="Loading"></div>';
  }
  addHandlerClick(handler) { this.#parentElement?.addEventListener('click', handler); }
}
