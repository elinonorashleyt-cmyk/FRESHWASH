import View from './View.js';
export default class AuthView extends View {
  constructor() { super('#auth-message'); }
  addHandlerLogin(handler) { document.querySelector('#login-form')?.addEventListener('submit', event => { event.preventDefault(); handler({ username: document.querySelector('#login-username').value.trim(), password: document.querySelector('#login-password').value }); }); }
  addHandlerRegister(handler) { document.querySelector('#register-form')?.addEventListener('submit', event => { event.preventDefault(); handler({ fullName: document.querySelector('#register-name').value.trim(), username: document.querySelector('#register-username').value.trim(), password: document.querySelector('#register-password').value, confirmPassword: document.querySelector('#register-confirm').value }); }); }
  showMessage(message, type = 'error') { this.render(`<p class="alert alert-${type}" role="alert">${message}</p>`); }
  clearMessage() { this.render(''); }
}
