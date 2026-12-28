// Presentation: shows the details of the chosen pricing model.
var FP = window.FP || (window.FP = {});

FP.HowItWorksPage = class {
  constructor() {
    this.cards = document.querySelectorAll('.model-card');
    this.cards.forEach((card) => card.addEventListener('click', () => this.select(card.dataset.model)));
    this.select('hourly');
  }

  select(model) {
    this.cards.forEach((card) => {
      const selected = card.dataset.model === model;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', selected);
      document.getElementById(card.dataset.model + 'Info').hidden = !selected;
    });
  }
};

new FP.HowItWorksPage();
