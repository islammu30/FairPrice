// Presentation: the profile form and preview card.
FP.ProfilePage = class {
  constructor(repository, photos) {
    Object.assign(this, { repository, photos, dirty: false, photo: '' });
    this.saved = repository.load();
    const form = this.$('profileForm');
    const input = this.$('photoInput');
    form.addEventListener('submit', (e) => this.save(e));
    form.addEventListener('input', (e) => { if (e.target !== input) this.changed(); });
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (file) this.usePhoto(file);
      input.value = '';
    });
    this.$('removePhoto').addEventListener('click', () => { this.photo = ''; this.changed(); });
    this.$('discardBtn').addEventListener('click', () => this.reset(this.saved, 'Changes discarded.'));
    this.$('deleteBtn').addEventListener('click', () => this.remove());
    window.addEventListener('beforeunload', (e) => { if (this.dirty) { e.preventDefault(); e.returnValue = ''; } });
    this.fill(this.saved);
  }

  $(id) { return document.getElementById(id); }

  read() {
    const data = { photo: this.photo };
    FP.Profile.FIELDS.forEach((f) => { data[f] = this.$(f).value; });
    return new FP.Profile(data);
  }

  fill(profile) {
    FP.Profile.FIELDS.forEach((f) => { this.$(f).value = profile[f]; this.$(f).removeAttribute('aria-invalid'); });
    this.photo = profile.photo;
    this.$('photoInput').value = '';
    this.preview();
  }

  reset(profile, text) {
    this.saved = profile;
    this.dirty = false;
    this.fill(profile);
    this.message(text);
  }

  make(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }

  preview() {
    const p = this.read();
    if (this.photo) {
      const img = this.make('img', '');
      img.src = this.photo;
      img.alt = 'Profile photo';
      this.$('viewPhoto').replaceChildren(img);
    } else {
      this.$('viewPhoto').replaceChildren(p.initials);
    }
    this.$('removePhoto').hidden = !this.photo;
    this.$('viewName').textContent = p.name || 'Your name';
    this.$('viewTitle').textContent = p.title || 'Your job title';
    this.$('viewBio').textContent = p.bio;
    this.$('viewSkills').replaceChildren(...p.skillList.map((s) => this.make('li', s)));
    const rows = [['Email', p.email], ['Phone', p.phone], ['City', p.city],
      ['Experience', p.years ? p.years + ' years' : ''], ['Hourly rate', p.rate], ['Languages', p.languages]];
    this.$('viewDetails').replaceChildren(...rows.filter(([, v]) => v).map(([label, value]) => {
      const row = document.createElement('div');
      row.append(this.make('dt', label), this.make('dd', value));
      return row;
    }));
    this.$('viewPortfolio').hidden = !p.webAddress;
    if (p.webAddress) this.$('viewPortfolio').href = p.webAddress;
  }

  message(good, bad = '') {
    this.$('savedMessage').textContent = good;
    this.$('errorMessage').textContent = bad;
  }

  changed() {
    this.dirty = true;
    this.message('You have unsaved changes.');
    this.preview();
  }

  async usePhoto(file) {
    try {
      this.photo = await this.photos.toDataUrl(file);
      this.changed();
    } catch (e) { this.message('', e.message); }
  }

  save(event) {
    event.preventDefault();
    const profile = this.read();
    const error = profile.problem({ years: this.$('years').validity.badInput, rate: this.$('rate').validity.badInput });
    FP.Profile.FIELDS.forEach((f) => this.$(f).removeAttribute('aria-invalid'));
    if (error) {
      this.$(error[0]).setAttribute('aria-invalid', 'true');
      this.$(error[0]).focus();
      return this.message('', error[1]);
    }
    try { this.repository.save(profile); } catch (e) {
      return this.message('', 'Your browser could not save the profile. Storage may be blocked or full.');
    }
    this.reset(profile, 'Profile saved.');
  }

  remove() {
    if (!window.confirm('Delete your profile and photo from this browser?')) return;
    this.repository.remove();
    this.reset(new FP.Profile(), 'Profile deleted.');
  }
};
