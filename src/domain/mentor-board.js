// Domain: requests, sessions and the scheduling rules.
var FP = window.FP || (window.FP = {});

FP.MentorBoard = class {
  constructor(data) { Object.assign(this, data); }   // mentor, site, requests, sessions

  static newId(prefix) { return prefix + Math.random().toString(36).slice(2, 10); }
  static validEmail(text) { return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(text); }
  static end(s) { return s.start + s.minutes * 60000; }

  addRequest({ name, email, topic, note }) {
    if (!name || !topic || !FP.MentorBoard.validEmail(email)) throw new Error('Enter a name, a valid email and a topic.');
    this.requests.push({ id: FP.MentorBoard.newId('r'), name, email, topic, note });
  }

  // Books a new session from a request, or moves an existing one.
  schedule(item, isSession, { email, start, minutes }) {
    if (!FP.MentorBoard.validEmail(email)) throw new Error('Enter a valid email address.');
    if (!Number.isFinite(start)) throw new Error('Choose a date and a time.');
    if (start <= Date.now()) throw new Error('Choose a time in the future.');
    const clash = this.sessions.find((o) => o !== item && start < FP.MentorBoard.end(o) && o.start < start + minutes * 60000);
    if (clash) throw new Error('This overlaps your session with ' + clash.name + '.');
    if (isSession) {
      if (item.start !== start || item.email !== email || item.minutes !== minutes) item.invited = false;
      Object.assign(item, { email, start, minutes });
    } else {
      const { name, topic } = item;
      this.sessions.push({ id: FP.MentorBoard.newId('s'), name, email, topic, start, minutes, room: FP.MentorBoard.newId('class-'), invited: false });
      this.remove(this.requests, item);
    }
  }

  remove(list, item) { list.splice(list.indexOf(item), 1); }

  static sample() {
    const ahead = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.getTime(); };
    const request = (id, name, email, topic, note) => ({ id, name, email, topic, note });
    const session = (id, name, email, topic, start, minutes) => ({ id, name, email, topic, start, minutes, room: FP.MentorBoard.newId('class-'), invited: false });
    return new FP.MentorBoard({
      mentor: 'Omar Hassan',
      site: '',
      requests: [
        request('r1', 'Ahmed Samy', 'ahmed@example.com', 'Pricing my first website project', 'I keep undercharging and want help estimating hours.'),
        request('r2', 'Hana Tarek', 'hana@example.com', 'Code review', 'Please review my portfolio before I send it to clients.'),
        request('r3', 'Mostafa Ali', 'mostafa@example.com', 'Talking to clients', 'A client keeps adding features for free.')
      ],
      sessions: [
        session('s1', 'Sara Mohamed', 'sara@example.com', 'Building a portfolio', ahead(1, 18), 45),
        session('s2', 'Ali Hassan', 'ali@example.com', 'Scoping a landing page', ahead(3, 20), 60)
      ]
    });
  }
};
