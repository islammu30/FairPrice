/*
 * UI behaviour (Developer 1): menu, pricing model selection, profession search.
 * Developer 2: add the calculation logic below the marked line.
 * The selected model is in #pricingModel: hourly | daily | word | project | client
 */
(function () {
  'use strict';

  var MODELS = ['hourly', 'daily', 'word', 'project', 'client'];
  var PROFESSIONS = {
    'developers': 'hourly',
    'designers': 'project',
    'content writers': 'word',
    'digital marketers': 'client',
    'consultants': 'daily'
  };

  var modelInput = document.getElementById('pricingModel');
  var searchForm = document.getElementById('professionSearch');
  var professionInput = document.getElementById('professionInput');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('siteNav');
  var tags = document.querySelectorAll('.tag');

  function selectModel(model) {
    var i, card, selected;
    for (i = 0; i < MODELS.length; i++) {
      card = document.getElementById(MODELS[i] + 'Card');
      selected = MODELS[i] === model;
      card.className = selected ? 'model-card is-selected' : 'model-card';
      card.setAttribute('aria-pressed', selected ? 'true' : 'false');
      document.getElementById(MODELS[i] + 'Section').hidden = !selected;
    }
    modelInput.value = model;
  }

  function showCalculator() {
    document.getElementById('calculator').scrollIntoView();
  }

  function onClick(element, handler) {
    element.addEventListener('click', handler, false);
  }

  function bindModel(element, afterSelect) {
    onClick(element, function (event) {
      selectModel(element.getAttribute('data-model'));
      if (afterSelect) {
        event.preventDefault();
        afterSelect();
      }
    });
  }

  function bindTag(tag) {
    onClick(tag, function () {
      var i;
      for (i = 0; i < tags.length; i++) {
        tags[i].className = tags[i] === tag ? 'tag is-active' : 'tag';
      }
      professionInput.value = tag.textContent;
      selectModel(tag.getAttribute('data-model'));
    });
  }

  function forEach(list, fn) {
    var i;
    for (i = 0; i < list.length; i++) {
      fn(list[i]);
    }
  }

  forEach(document.querySelectorAll('.model-card'), function (card) { bindModel(card); });
  forEach(document.querySelectorAll('.info-card'), function (card) { bindModel(card, showCalculator); });
  forEach(tags, bindTag);

  searchForm.addEventListener('submit', function (event) {
    var key = professionInput.value.replace(/^\s+|\s+$/g, '').toLowerCase();
    event.preventDefault();
    if (PROFESSIONS.hasOwnProperty(key)) {
      selectModel(PROFESSIONS[key]);
    }
    showCalculator();
  }, false);

  onClick(toggle, function () {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.className = open ? 'nav is-open' : 'nav';
  });

  forEach(nav.querySelectorAll('a'), function (link) {
    onClick(link, function () {
      toggle.setAttribute('aria-expanded', 'false');
      nav.className = 'nav';
    });
  });
}());

/* ---------- Developer 2: calculation logic goes below ---------- */
