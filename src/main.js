// Composition root: the only place where the layers are wired together.
(function () {
  const auth = new FP.AuthService(new FP.LocalUserRepository(), new FP.LocalSessionStore(), new FP.Sha256Hasher());
  const nav = document.getElementById('siteNav');
  const toggle = document.querySelector('.nav-toggle');
  if (nav && toggle) new FP.NavMenu(toggle, nav);
  const page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
  if (nav) new FP.NavBar(nav, auth).render(page);

  const form = document.getElementById('authForm');
  if (!form) return;
  new FP.AuthPage(form, auth);
})();
