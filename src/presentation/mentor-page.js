// Presentation: the mentor dashboard.
FP.MentorPage = class {
  constructor(repository) {
    this.repository = repository;
    this.board = repository.load();
    this.links = new FP.SessionLinks(this.board);
    this.bind();
    this.render();
  }

  $(id) { return document.getElementById(id); }

  bind() {
    const on = (id, type, fn) => this.$(id).addEventListener(type, fn);
    this.$('mentorName').value = this.board.mentor;
    this.$('siteUrl').value = this.board.site;
    on('mentorName', 'change', (e) => { this.board.mentor = e.target.value.trim() || 'Your mentor'; this.update('Name saved.'); });
    on('siteUrl', 'change', (e) => {
      this.board.site = e.target.value.trim();
      this.update(this.board.site && !this.links.base() ? 'The address must start with http:// or https://' : 'Website address saved.');
    });
    on('requestForm', 'submit', (e) => this.addRequest(e));
    on('slotForm', 'submit', (e) => this.saveSlot(e));
    on('modalClose', 'click', () => this.closeModal());
    on('sessionModal', 'click', (e) => { if (e.target === e.currentTarget) this.closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !this.$('sessionModal').hidden) this.closeModal(); });
  }

  make(tag, className = '', ...children) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.append(...children);
    return el;
  }

  button(label, style, name, handler) {
    const el = this.make('button', 'btn btn-small ' + style, label);
    el.type = 'button';
    el.setAttribute('aria-label', label + ': ' + name);
    el.addEventListener('click', () => handler(el));
    return el;
  }

  anchor(label, style, href) {
    const a = this.make('a', 'btn btn-small ' + style, label);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }

  requestCard(r) {
    const parts = r.name.split(' ');
    const avatar = this.make('div', 'avatar', parts[0].charAt(0) + (parts.length > 1 ? parts.at(-1).charAt(0) : ''));
    avatar.setAttribute('aria-hidden', 'true');
    const head = this.make('div', 'mentor-head', avatar,
      this.make('div', '', this.make('h3', '', r.name), this.make('p', 'mentor-role', r.topic)));
    const actions = this.make('div', 'actions',
      this.button('Accept', 'btn-primary', r.name, (el) => this.openModal(r, false, el)),
      this.button('Decline', 'btn-ghost', r.name, () => this.confirmRemove(this.board.requests, r, 'Decline the request from ' + r.name + '?', 'Request declined.')));
    const card = this.make('article', 'mentor-card', head);
    if (r.note) card.append(this.make('p', '', r.note));
    card.append(this.make('p', 'mail', r.email), actions);
    return card;
  }

  inviteLink(s) {
    const ready = this.links.base();
    const a = this.anchor('Send link by Gmail', 'btn-primary', ready ? this.links.gmail(s) : '#siteUrl');
    a.setAttribute('aria-label', 'Send link by Gmail: ' + s.name);
    if (!ready) { a.removeAttribute('target'); a.setAttribute('aria-disabled', 'true'); }
    a.addEventListener('click', (e) => {
      if (!ready) {
        e.preventDefault();
        this.say('Add your website address above first, so the link works for your freelancer.');
        this.$('siteUrl').focus();
        return;
      }
      s.invited = true;
      this.repository.save(this.board);
      setTimeout(() => this.render(), 300);   // let the link open before redrawing
    });
    return a;
  }

  sessionRow(s) {
    const d = new Date(s.start), t = FP.DateText;
    const past = FP.MentorBoard.end(s) < Date.now();
    const actions = this.make('div', 'actions');
    if (!past) {
      actions.append(this.inviteLink(s), this.anchor('Start session', 'btn-lime', this.links.mentor(s)));
      if (this.links.base()) actions.append(this.button('Copy link', 'btn-ghost', s.name, () => window.prompt('Copy the freelancer link:', this.links.student(s))));
      actions.append(this.button('Edit', 'btn-ghost', s.name, (el) => this.openModal(s, true, el)));
    }
    const verb = past ? 'Remove' : 'Cancel';
    actions.append(this.button(verb, 'btn-ghost', s.name, () => this.confirmRemove(this.board.sessions, s, `${verb} the session with ${s.name}?`,
      past ? 'Session removed.' : `Session cancelled. Let ${s.name} know if you already sent the link.`)));
    return this.make('li', past ? 'session is-past' : 'session',
      this.make('div', 'session-time', this.make('span', '', t.day(d)), this.make('strong', '', t.time(d)), this.make('span', '', s.minutes + ' min')),
      this.make('div', '', this.make('h3', '', s.name), this.make('p', '', s.topic), this.make('p', '', s.email),
        this.make('p', 'status', past ? 'Finished' : s.invited ? 'Gmail draft opened' : 'Invite not sent yet')),
      actions);
  }

  render() {
    const { requests, sessions } = this.board;
    sessions.sort((a, b) => a.start - b.start);
    const upcoming = sessions.filter((s) => FP.MentorBoard.end(s) >= Date.now());
    this.$('requestList').replaceChildren(...requests.map((r) => this.requestCard(r)));
    this.$('sessionList').replaceChildren(...sessions.map((s) => this.sessionRow(s)));
    this.$('requestCount').textContent = requests.length;
    this.$('sessionCount').textContent = upcoming.length;
    this.$('inviteCount').textContent = upcoming.filter((s) => !s.invited).length;
    this.$('noRequests').hidden = requests.length > 0;
    this.$('noSessions').hidden = sessions.length > 0;
  }

  say(text) { this.$('message').textContent = text; }

  update(text) {
    this.repository.save(this.board);
    this.render();
    this.say(text);
  }

  confirmRemove(list, item, question, done) {
    if (!window.confirm(question)) return;
    this.board.remove(list, item);
    this.update(done);
  }

  addRequest(event) {
    event.preventDefault();
    const value = (id) => this.$(id).value.trim();
    const request = { name: value('newName'), email: value('newEmail'), topic: value('newTopic'), note: value('newNote') };
    try { this.board.addRequest(request); } catch (e) { return this.say(e.message); }
    event.target.reset();
    this.update(request.name + ' added to the requests.');
  }

  openModal(item, isSession, opener) {
    const d = isSession ? new Date(item.start) : null;
    this.editing = { item, isSession, opener };
    this.$('modalTitle').textContent = (isSession ? 'Edit session with ' : 'Schedule a session with ') + item.name;
    this.$('slotEmail').value = item.email;
    this.$('slotDate').value = d ? FP.DateText.date(d) : '';
    this.$('slotDate').min = FP.DateText.date(new Date());
    this.$('slotTime').value = d ? FP.DateText.time(d) : '';
    this.$('slotMinutes').value = isSession ? item.minutes : 45;
    this.$('slotError').textContent = '';
    this.$('sessionModal').hidden = false;
    document.body.className = 'modal-open';
    this.$('slotDate').focus();
  }

  closeModal() {
    this.$('sessionModal').hidden = true;
    document.body.className = '';
    const { opener } = this.editing || {};
    if (opener && document.body.contains(opener)) opener.focus();
  }

  saveSlot(event) {
    event.preventDefault();
    const { item, isSession } = this.editing;
    const date = this.$('slotDate').value, time = this.$('slotTime').value;
    try {
      this.board.schedule(item, isSession, {
        email: this.$('slotEmail').value.trim(),
        start: date && time ? new Date(`${date}T${time}`).getTime() : NaN,
        minutes: parseInt(this.$('slotMinutes').value, 10)
      });
    } catch (e) { this.$('slotError').textContent = e.message; return; }
    this.closeModal();
    this.update('Saved. Now send ' + item.name + ' the link by Gmail.');
  }
};
