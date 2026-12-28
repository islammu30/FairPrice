// Infrastructure: saving the board in this browser.
FP.LocalMentorRepository = class {
  load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('fairpriceMentor')); } catch (e) { /* blocked */ }
    return saved && saved.requests && saved.sessions ? new FP.MentorBoard(saved) : FP.MentorBoard.sample();
  }
  save(board) {
    try { localStorage.setItem('fairpriceMentor', JSON.stringify(board)); } catch (e) { /* changes last until the page closes */ }
  }
};
