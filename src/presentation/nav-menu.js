// Presentation: the mobile menu, shared by every page.
var FP = window.FP || (window.FP = {});

FP.NavMenu = class {
  constructor(toggle, nav) {
    Object.assign(this, { toggle, nav });
    toggle.addEventListener('click', () => this.setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) this.setOpen(false); });
  }

  setOpen(open) {
    this.nav.classList.toggle('is-open', open);
    this.toggle.setAttribute('aria-expanded', open);
  }
};
