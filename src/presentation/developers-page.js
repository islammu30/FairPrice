// Presentation: search, filters, mentor cards and the details dialog.
FP.DevelopersPage = class {
  constructor(directory) {
    this.mentors = directory.all();
    this.track = 'All';
    this.bind();
    this.render();
  }

  $(id) { return document.getElementById(id); }

  bind() {
    const filters = document.querySelectorAll('.filter');
    filters.forEach((button) => button.addEventListener('click', () => {
      this.track = button.dataset.track;
      filters.forEach((f) => {
        f.classList.toggle('is-active', f === button);
        f.setAttribute('aria-pressed', f === button);
      });
      this.render();
    }));
    this.$('mentorSearch').addEventListener('input', () => this.render());
    this.$('modalClose').addEventListener('click', () => this.close());
    this.$('mentorModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) this.close(); });
    document.addEventListener('keydown', (e) => this.onKey(e));
  }

  make(tag, className = '', ...children) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.append(...children);
    return el;
  }

  list(items, className) { return this.make('ul', className, ...items.map((i) => this.make('li', '', i))); }

  header(mentor, titleId) {
    const avatar = this.make('div', 'avatar');
    if (mentor.photo) {
      const img = this.make('img');
      img.src = mentor.photo;
      img.alt = '';
      avatar.append(img);
    } else {
      avatar.setAttribute('aria-hidden', 'true');
      avatar.append(mentor.initials);
    }
    const title = this.make('h3', '', mentor.name);
    if (titleId) title.id = titleId;
    return this.make('div', 'mentor-head', avatar, this.make('div', '', title, this.make('p', 'mentor-role', mentor.role)));
  }

  card(mentor) {
    const button = this.make('button', 'btn btn-primary', 'View details');
    button.type = 'button';
    button.setAttribute('aria-label', 'View details of ' + mentor.name);
    button.addEventListener('click', () => this.open(mentor, button));
    return this.make('article', 'mentor-card', this.header(mentor), this.make('p', '', mentor.bio),
      this.make('p', 'meta', this.make('span', '', mentor.years + ' years experience'), this.make('span', '', mentor.location)),
      this.list(mentor.skills, 'skills'), button);
  }

  render() {
    const found = this.mentors.filter((m) => m.matches(this.track, this.$('mentorSearch').value));
    this.$('mentorGrid').replaceChildren(...found.map((m) => this.card(m)));
    this.$('mentorCount').textContent = found.length + (found.length === 1 ? ' mentor' : ' mentors');
    this.$('mentorEmpty').hidden = found.length !== 0;
  }

  open(mentor, opener) {
    this.opener = opener;
    const rows = [['Experience', mentor.years + ' years'], ['Location', mentor.location], ['Languages', mentor.languages],
      ['Availability', mentor.availability], ['Specialty', mentor.track], ['Email', mentor.email]];
    const link = (style, text, href) => {
      const a = this.make('a', 'btn ' + style, text);
      a.href = href;
      return a;
    };
    this.$('modalBody').replaceChildren(
      this.header(mentor, 'modalTitle'),
      this.make('p', '', mentor.bio),
      this.make('dl', 'details', ...rows.map(([k, v]) => this.make('div', '', this.make('dt', '', k), this.make('dd', '', v)))),
      this.make('h4', '', 'Skills'), this.list(mentor.skills, 'skills'),
      this.make('h4', '', 'Can mentor you on'), this.list(mentor.topics, 'plain'),
      this.make('div', 'actions',
        link('btn-primary', 'Email to book', 'mailto:' + mentor.email + '?subject=' + encodeURIComponent('Mentoring request via FairPrice')),
        link('btn-ghost', 'Go to live sessions', 'live.html')));
    this.$('mentorModal').hidden = false;
    document.body.className = 'modal-open';
    this.$('modalClose').focus();
  }

  close() {
    this.$('mentorModal').hidden = true;
    document.body.className = '';
    if (this.opener) this.opener.focus();
  }

  // Keeps Tab inside the open dialog; Escape closes it.
  onKey(event) {
    const modal = this.$('mentorModal');
    if (modal.hidden) return;
    if (event.key === 'Escape') return this.close();
    if (event.key !== 'Tab') return;
    const items = modal.querySelectorAll('button, a[href]');
    const [from, to] = event.shiftKey ? [items[0], items[items.length - 1]] : [items[items.length - 1], items[0]];
    if (document.activeElement === from) { event.preventDefault(); to.focus(); }
  }
};
