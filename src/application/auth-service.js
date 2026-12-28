// Application: the use cases. Storage and hashing are passed in (dependency injection).
var FP = window.FP || (window.FP = {});

FP.AuthError = class extends Error {};

FP.AuthService = class {
  constructor(users, sessions, hasher) {
    Object.assign(this, { users, sessions, hasher });
  }

  async signUp({ name, email, password, role }) {
    email = email.trim().toLowerCase();
    name = name.trim();
    if (!name) throw new FP.AuthError('Enter your full name.');
    const hashed = await this.hasher.hash(email + ':' + password);
    if (this.users.findByEmail(email)) throw new FP.AuthError('This email already has an account. Log in instead.');
    const record = { name, email, role, password: hashed };
    this.users.add(record);
    return this.startSession(record);
  }

  async logIn({ email, password }) {
    email = email.trim().toLowerCase();
    const hashed = await this.hasher.hash(email + ':' + password);
    const record = this.users.findByEmail(email);
    if (!record || record.password !== hashed) throw new FP.AuthError('Wrong email or password.');
    return this.startSession(record);
  }

  currentUser() {
    const data = this.sessions.get();
    return data ? FP.User.create(data) : null;
  }

  logOut() { this.sessions.clear(); }

  startSession({ name, email, role }) {
    this.sessions.set({ name, email, role });
    return FP.User.create({ name, email, role });
  }
};
