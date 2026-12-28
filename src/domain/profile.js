// Domain: the freelancer profile and its rules.
var FP = window.FP || (window.FP = {});

FP.Profile = class {
  static FIELDS = ['name', 'title', 'email', 'phone', 'city', 'years', 'rate', 'languages', 'skills', 'portfolio', 'bio'];

  constructor(data = {}) {
    FP.Profile.FIELDS.forEach((f) => { this[f] = typeof data[f] === 'string' ? data[f].trim() : ''; });
    this.photo = /^data:image\//.test(data.photo) ? data.photo : '';
  }

  get initials() {
    const parts = this.name.split(/\s+/);
    if (!this.name) return '?';
    return (parts[0].charAt(0) + (parts.length > 1 ? parts.at(-1).charAt(0) : '')).toUpperCase();
  }

  get skillList() { return this.skills.split(',').map((s) => s.trim()).filter(Boolean); }

  get webAddress() {
    let text = this.portfolio;
    if (!text) return '';
    if (!/^[a-z][a-z0-9+.\-]*:/i.test(text)) text = 'https://' + text;
    return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(text) ? text : '';
  }

  // First problem as [field, message], or null. badInput lists number boxes holding non-numbers.
  problem(badInput = {}) {
    if (!this.name) return ['name', 'Enter your full name.'];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) return ['email', 'Enter a valid email address.'];
    if (this.phone && !/^\+?[0-9 ()\-]{7,20}$/.test(this.phone)) return ['phone', 'Enter a valid phone number.'];
    if (badInput.years || (this.years && !(+this.years >= 0 && +this.years <= 60))) return ['years', 'Experience must be from 0 to 60 years.'];
    if (badInput.rate || (this.rate && !(+this.rate >= 0))) return ['rate', 'Hourly rate must be 0 or more.'];
    if (this.portfolio && !this.webAddress) return ['portfolio', 'Enter a valid web address.'];
    return null;
  }
};
