// Domain: who the users are and what each role may see. No DOM or storage here.
var FP = window.FP || (window.FP = {});

FP.User = class {
  constructor({ name, email }) { this.name = name; this.email = email; }
  get initial() { return (this.name || '?').trim().charAt(0).toUpperCase(); }
  get homePage() { return 'index.html'; }
  get menu() { return null; }          // null keeps the full site menu
  canVisit() { return true; }

  static create(data) {
    return data.role === 'mentor' ? new FP.Mentor(data) : new FP.Student(data);
  }
};

FP.Student = class extends FP.User {
  get role() { return 'student'; }
};

FP.Mentor = class extends FP.User {
  get role() { return 'mentor'; }
  get homePage() { return 'mentor.html'; }
  get menu() { return [{ href: 'mentor.html', label: 'Mentor page' }]; }
  canVisit(page) { return ['mentor', 'profile', 'auth'].includes(page); }
};
