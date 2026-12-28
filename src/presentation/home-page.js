// Presentation: the home page sends visitors to the calculator with a model preselected.
FP.HomePage = class {
  static PROFESSIONS = { 'developers': 'hourly', 'designers': 'project', 'content writers': 'word', 'digital marketers': 'client', 'consultants': 'daily' };

  constructor() {
    const input = document.getElementById('professionInput');
    const tags = document.querySelectorAll('.tag');
    let model = '';
    tags.forEach((tag) => tag.addEventListener('click', () => {
      tags.forEach((t) => t.classList.toggle('is-active', t === tag));
      input.value = tag.textContent;
      model = tag.dataset.model;
    }));
    input.addEventListener('input', () => { model = ''; });
    document.getElementById('professionSearch').addEventListener('submit', (e) => {
      e.preventDefault();
      this.openCalculator(model || FP.HomePage.PROFESSIONS[input.value.trim().toLowerCase()]);
    });
  }

  openCalculator(model) { location.href = 'calculator.html' + (model ? '#' + model : ''); }
};
