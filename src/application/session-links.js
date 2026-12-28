// Application: date text, live-room links and the Gmail invite.
FP.DateText = {
  pad: (n) => String(n).padStart(2, '0'),
  day: (d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ', ' + d.getDate() + ' ' +
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()],
  time(d) { return this.pad(d.getHours()) + ':' + this.pad(d.getMinutes()); },
  date(d) { return d.getFullYear() + '-' + this.pad(d.getMonth() + 1) + '-' + this.pad(d.getDate()); },
  zone(d) {
    const min = -d.getTimezoneOffset(), abs = Math.abs(min);
    return 'UTC' + (min < 0 ? '-' : '+') + this.pad(Math.floor(abs / 60)) + ':' + this.pad(abs % 60);
  }
};

FP.SessionLinks = class {
  constructor(board) { this.board = board; }

  base() {
    let site = this.board.site.trim();
    if (!site && /^https?:$/.test(location.protocol)) return location.href.split(/[?#]/)[0].replace(/[^\/]*$/, '');
    if (!/^https?:\/\/[^\s\/]+/i.test(site)) return '';
    site = site.split(/[?#]/)[0].replace(/[^\/]*\.html$/i, '');
    return site.endsWith('/') ? site : site + '/';
  }

  student(s) { return this.base() + 'live-student.html?' + this.query({ room: s.room, name: s.name }); }
  mentor(s) { return 'live-teacher.html?' + this.query({ room: s.room, name: this.board.mentor, session: s.topic }); }
  query(params) { return Object.entries(params).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'); }

  gmail(s) {
    const d = new Date(s.start), t = FP.DateText;
    const su = `Your mentoring session: ${t.day(d)} at ${t.time(d)}`;
    const body = `Hi ${s.name},\n\nYour mentoring session is booked.\n\nTopic: ${s.topic}\nDate: ${t.day(d)} ${d.getFullYear()}\n` +
      `Time: ${t.time(d)} (${t.zone(d)})\nLength: ${s.minutes} minutes\n\nJoin here at the session time:\n${this.student(s)}\n\nSee you then,\n${this.board.mentor}`;
    return 'https://mail.google.com/mail/?view=cm&fs=1&' + this.query({ to: s.email, su, body });
  }
};
