// Presentation: the login and sign up form.
FP.AuthPage = class {
  constructor(form, auth) {
    this.form = form;
    this.auth = auth;
    this.tabs = document.querySelectorAll('[data-mode]');
    this.tabs.forEach((t) => t.addEventListener('click', () => this.setMode(t.dataset.mode)));
    form.addEventListener('submit', (e) => this.submit(e));
    this.setMode(location.hash === '#signup' ? 'signup' : 'login');
  }

  setMode(mode) {
    this.mode = mode;
    const signup = mode === 'signup';
    const fields = this.form.elements;
    this.tabs.forEach((t) => t.setAttribute('aria-pressed', t.dataset.mode === mode));
    this.form.querySelectorAll('.signup-only').forEach((el) => { el.hidden = !signup; });
    this.form.querySelector('.roles').disabled = !signup;
    fields.name.required = signup;
    fields.password.minLength = signup ? 8 : 0;
    fields.password.autocomplete = signup ? 'new-password' : 'current-password';
    document.getElementById('authTitle').textContent = signup ? 'Create your account' : 'Welcome back';
    document.getElementById('authSubmit').textContent = signup ? 'Sign up' : 'Log in';
    this.showError('');
  }

  async submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(['name', 'email', 'password', 'role'].map((k) => [k, this.form.elements[k].value]));
    try {
      const user = await (this.mode === 'signup' ? this.auth.signUp(data) : this.auth.logIn(data));
      location.href = user.homePage;
    } catch (e) {
      this.showError(e instanceof FP.AuthError ? e.message : 'Could not save. Allow browser storage and use https or localhost.');
    }
  }

  showError(text) { document.getElementById('authError').textContent = text; }
};
