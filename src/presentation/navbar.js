// Presentation: draws the menu for the current user.
var FP = window.FP || (window.FP = {});

FP.NavBar = class {
  constructor(nav, auth) { this.nav = nav; this.auth = auth; }

  render(page) {
    const user = this.auth.currentUser();
    const old = this.nav.querySelector('.nav-profile');
    if (old) old.remove();
    if (!user) return;                       // logged out: "Get Started" stays
    if (!user.canVisit(page)) { location.replace(user.homePage); return; }
    if (user.menu) this.replaceMenu(user, page);

    const logout = this.link('auth.html', 'Log out');
    logout.addEventListener('click', () => this.auth.logOut());
    const avatar = this.link('profile.html', user.initial);
    avatar.title = 'My profile (' + user.name + ')';
    avatar.setAttribute('aria-label', 'My profile');
    avatar.style.cssText = 'display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:50%;background:var(--green);color:var(--lime)!important;font-weight:800;text-decoration:none';

    const button = this.nav.querySelector('.btn');
    if (button) button.replaceWith(logout, avatar); else this.nav.append(logout, avatar);
  }

  replaceMenu(user, page) {
    this.nav.textContent = '';
    user.menu.forEach(({ href, label }) => {
      const a = this.link(href, label);
      if (href === page + '.html') a.setAttribute('aria-current', 'page');
      this.nav.append(a);
    });
    const logo = document.querySelector('.logo');
    if (logo) logo.href = user.homePage;
    const style = document.createElement('style');
    style.textContent = 'footer a { display: none; }';
    document.head.append(style);
  }

  link(href, text) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    return a;
  }
};
