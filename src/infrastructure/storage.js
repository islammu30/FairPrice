// Infrastructure: browser details. Swap these classes to move to a real backend.
var FP = window.FP || (window.FP = {});

FP.LocalUserRepository = class {
  all() { return JSON.parse(localStorage.getItem('fairprice.users') || '[]'); }
  findByEmail(email) { return this.all().find((u) => u.email === email); }
  add(record) { localStorage.setItem('fairprice.users', JSON.stringify([...this.all(), record])); }
};

FP.LocalSessionStore = class {
  get() {
    try { return JSON.parse(localStorage.getItem('fairprice.session')); } catch (e) { return null; }
  }
  set(user) { localStorage.setItem('fairprice.session', JSON.stringify(user)); }
  clear() { localStorage.removeItem('fairprice.session'); }
};

FP.Sha256Hasher = class {
  async hash(text) {
    const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }
};
