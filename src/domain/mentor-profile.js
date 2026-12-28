// Domain: one mentor in the directory. (FP.Mentor in user.js is the logged-in role.)
var FP = window.FP || (window.FP = {});

FP.MentorProfile = class {
  constructor(data) { Object.assign(this, data); }

  get initials() {
    const parts = this.name.split(' ');
    return parts[0].charAt(0) + (parts.length > 1 ? parts.at(-1).charAt(0) : '');
  }

  matches(track, query) {
    const text = [this.name, this.role, this.location, ...this.skills, ...this.topics].join(' ').toLowerCase();
    return (track === 'All' || this.track === track) && text.includes(query.trim().toLowerCase());
  }
};
