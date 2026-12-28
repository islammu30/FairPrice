// Strategy pattern: one class per pricing model, each with validate() and price().
// `rules` carries the validation helpers and settings from calculator.js.
var FP = window.FP || (window.FP = {});

FP.PricingStrategy = class {
  // Template for the three "rate x quantity" models.
  price(i, rules) {
    const minimum = this.rate(i) * this.quantity(i);
    const suggested = minimum * rules.margin;
    const capacity = i.workingHours !== null && i.workingDays !== null;
    const hours = this.hours(i, capacity);
    const usable = hours > 0 && isFinite(suggested / hours);
    return { minimum, suggested, hours, hourly: usable ? suggested / hours : null };
  }
};

FP.HourlyPricing = class extends FP.PricingStrategy {
  validate(i, errors, rules) {
    rules.required(i.hourlyRateInput, 'Hourly Rate', false, errors);
    rules.required(i.estimatedHours, 'Estimated Hours', true, errors);
    rules.capacity(i, errors);
  }
  rate(i) { return i.hourlyRateInput; }
  quantity(i) { return i.estimatedHours; }
  hours(i, capacity) {
    const month = capacity ? i.workingHours * i.workingDays : 1;
    return month > 0 && isFinite(month) ? i.estimatedHours : 0;
  }
  price(i, rules) {
    return { ...super.price(i, rules), hours: i.estimatedHours };
  }
};

FP.DailyPricing = class extends FP.PricingStrategy {
  validate(i, errors, rules) {
    rules.required(i.dailyRateInput, 'Daily Rate', false, errors);
    rules.required(i.estimatedDays, 'Estimated Days', true, errors);
    rules.capacity(i, errors);
  }
  rate(i) { return i.dailyRateInput; }
  quantity(i) { return i.estimatedDays; }
  hours(i, capacity) { return capacity ? i.estimatedDays * i.workingHours : 0; }
};

FP.WordPricing = class extends FP.PricingStrategy {
  validate(i, errors, rules) {
    rules.required(i.wordRateInput, 'Rate per Word', false, errors);
    rules.required(i.wordCount, 'Word Count', true, errors);
    rules.capacity(i, errors);
  }
  rate(i) { return i.wordRateInput; }
  quantity(i) { return i.wordCount; }
  hours(i, capacity) { return capacity ? i.workingHours * i.workingDays : 0; }
};

FP.FixedPricing = class extends FP.PricingStrategy {
  validate(i, errors, rules) {
    rules.required(i.fixedProjectPrice, 'Fixed Project Price', false, errors);
    rules.optional(i.projectExpenses, 'Project Expenses', errors);
    if (rules.complexity(i.projectComplexity) === null) {
      errors.push('Please select a valid project complexity (Simple, Medium, or Complex).');
    }
  }
  price(i, rules) {
    const minimum = i.fixedProjectPrice + (i.projectExpenses ?? 0);
    return { minimum, suggested: minimum * rules.complexity(i.projectComplexity), hours: 0, hourly: null };
  }
};

FP.ClientPricing = class extends FP.PricingStrategy {
  validate(i, errors, rules) {
    if (!i.clientName) errors.push('Client Name is required.');
    if (rules.category(i.clientCategory) === '') {
      errors.push('Please select a valid client category (Individual, Startup, Small Business, or Enterprise).');
    }
    rules.required(i.clientPrice, 'Client Price', false, errors);
    rules.optional(i.clientDiscount, 'Client Discount', errors);
    if (Number.isFinite(i.clientDiscount) && i.clientDiscount > 100) errors.push('Client Discount cannot exceed 100%.');
  }
  price(i) {
    const suggested = i.clientPrice - (i.clientPrice * (i.clientDiscount ?? 0)) / 100;
    return { minimum: i.clientPrice, suggested, hours: 0, hourly: null };
  }
};

FP.pricing = {
  hourly: new FP.HourlyPricing(),
  daily: new FP.DailyPricing(),
  word: new FP.WordPricing(),
  fixed: new FP.FixedPricing(),
  client: new FP.ClientPricing()
};
