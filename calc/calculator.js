/**
 * Freelance Fair Price Calculator - Main Calculation Engine
 * Vanilla JavaScript (ES5 ONLY)
 *
 * Owner: Developer 2 (Calculation Engine)
 * Integration contract for Developer 3 (features.js):
 *   Global variables:
 *     - selectedPricingModel
 *     - hourlyRateValue
 *     - minimumPriceValue
 *     - suggestedPriceValue
 *     - projectHoursValue
 *   Global functions:
 *     - getCalculatorInputs()
 *     - validateCalculatorInputs(inputs)
 *     - calculateFreelancePrice(event)
 *     - resetCalculator(event)
 */

/* ==========================================================================
   Global Shared State (ES5 var) - Exposed for Developer 3 (features.js)
   ========================================================================== */

var selectedPricingModel = '';
var hourlyRateValue = 0;
var minimumPriceValue = 0;
var suggestedPriceValue = 0;
var projectHoursValue = 0;

/* ==========================================================================
   Constants (ES5 var)
   ========================================================================== */

var DEFAULT_PROFIT_MARGIN_MULTIPLIER = 1.20;

var COMPLEXITY_MULTIPLIERS = {
    simple: 1,
    medium: 1.15,
    complex: 1.30
};

var VALID_CLIENT_CATEGORIES = {
    individual: 'Individual',
    startup: 'Startup',
    'small business': 'Small Business',
    enterprise: 'Enterprise'
};

/* ==========================================================================
   Internal ES5 Helper Functions
   ========================================================================== */

/**
 * Safely retrieve a DOM element by ID.
 * @param {string} id
 * @return {HTMLElement|null}
 */
function getElement(id) {
    return document.getElementById(id);
}

/**
 * Trim leading and trailing whitespace (ES5-safe).
 * @param {*} value
 * @return {string}
 */
function trimString(value) {
    if (value === null || value === undefined) {
        return '';
    }
    return String(value).replace(/^\s+|\s+$/g, '');
}

/**
 * Read a trimmed string value from an input/select element by ID.
 * @param {string} id
 * @return {string}
 */
function getRawInputValue(id) {
    var element = getElement(id);
    if (!element) {
        return '';
    }
    return trimString(element.value);
}

/**
 * Strictly parse a numeric string without accepting trailing characters.
 * Returns:
 *   - null if the string is empty
 *   - NaN if the string is not a valid finite number
 *   - finite Number otherwise
 * @param {string} rawValue
 * @return {number|null}
 */
function parseStrictNumber(rawValue) {
    var trimmed = trimString(rawValue);
    var parsed;

    if (trimmed === '') {
        return null;
    }

    parsed = Number(trimmed);

    if (isNaN(parsed) || !isFinite(parsed)) {
        return NaN;
    }

    return parsed;
}

/**
 * Round a finite number to two decimal places and avoid -0.
 * @param {number} value
 * @return {number}
 */
function roundCurrency(value) {
    var rounded;

    if (typeof value !== 'number' || isNaN(value) || !isFinite(value)) {
        return 0;
    }

    rounded = Math.round(value * 100) / 100;

    if (rounded === 0) {
        return 0;
    }

    return rounded;
}

/**
 * Format a numeric value as USD currency with two decimal places.
 * @param {number} value
 * @return {string}
 */
function formatCurrency(value) {
    var num = roundCurrency(value);

    if (num < 0) {
        return '-$' + Math.abs(num).toFixed(2);
    }

    return '$' + num.toFixed(2);
}

/**
 * Normalize raw pricingModel select values into canonical model identifiers.
 * @param {string} rawModel
 * @return {string}
 */
function normalizePricingModel(rawModel) {
    var key = trimString(rawModel).toLowerCase().replace(/[\s_-]+/g, ' ');

    if (key === 'hourly' || key === 'hour' || key === 'per hour') {
        return 'hourly';
    }
    if (key === 'daily' || key === 'day' || key === 'per day') {
        return 'daily';
    }
    if (key === 'word' || key === 'per word') {
        return 'word';
    }
    if (
        key === 'fixed' ||
        key === 'project' ||
        key === 'per project' ||
        key === 'fixed project' ||
        key === 'per project fixed'
    ) {
        return 'fixed';
    }
    if (key === 'client' || key === 'per client') {
        return 'client';
    }

    return '';
}

/**
 * Resolve project complexity string or numeric option into its multiplier.
 * Returns null when invalid or missing.
 * @param {string} rawComplexity
 * @return {number|null}
 */
function getComplexityMultiplier(rawComplexity) {
    var key = trimString(rawComplexity).toLowerCase();

    if (key === '') {
        return null;
    }
    if (COMPLEXITY_MULTIPLIERS.hasOwnProperty(key)) {
        return COMPLEXITY_MULTIPLIERS[key];
    }
    if (key === '1' || key === '1.0' || key === '1.00') {
        return COMPLEXITY_MULTIPLIERS.simple;
    }
    if (key === '1.15') {
        return COMPLEXITY_MULTIPLIERS.medium;
    }
    if (key === '1.3' || key === '1.30') {
        return COMPLEXITY_MULTIPLIERS.complex;
    }

    return null;
}

/**
 * Normalize a client category string for validation only.
 * The category is strictly descriptive and does not affect pricing.
 * @param {string} rawCategory
 * @return {string}
 */
function normalizeClientCategory(rawCategory) {
    var key = trimString(rawCategory).toLowerCase().replace(/[\s_-]+/g, ' ');

    if (VALID_CLIENT_CATEGORIES.hasOwnProperty(key)) {
        return VALID_CLIENT_CATEGORIES[key];
    }

    return '';
}

/**
 * Set textContent on a DOM element if it exists.
 * @param {string} id
 * @param {string} text
 */
function setElementText(id, text) {
    var element = getElement(id);
    if (element) {
        element.textContent = text;
    }
}

/**
 * Clear displayed error messages.
 */
function clearErrorMessage() {
    setElementText('errorMessage', '');
}

/**
 * Display validation or runtime error messages.
 * @param {Array} messages
 */
function showErrorMessages(messages) {
    var text = '';

    if (messages && messages.length > 0) {
        text = messages.join(' ');
    }

    setElementText('errorMessage', text);
}

/**
 * Reset shared global calculation variables to zero.
 */
function resetGlobalValues() {
    hourlyRateValue = 0;
    minimumPriceValue = 0;
    suggestedPriceValue = 0;
    projectHoursValue = 0;
}

/**
 * Reset rendered result elements in the DOM.
 * @param {string} hourlyRateText
 */
function resetResultElements(hourlyRateText) {
    setElementText('minimumPrice', '$0.00');
    setElementText('suggestedPrice', '$0.00');
    setElementText('netProfit', '$0.00');
    setElementText('hourlyRate', hourlyRateText);
}

/**
 * Validate a required numeric field.
 * @param {number|null} value
 * @param {string} label
 * @param {boolean} requirePositive
 * @param {Array} errors
 */
function validateRequiredNumber(value, label, requirePositive, errors) {
    if (value === null) {
        errors.push(label + ' is required.');
        return;
    }
    if (typeof value !== 'number' || isNaN(value) || !isFinite(value)) {
        errors.push(label + ' must be a valid number.');
        return;
    }
    if (value < 0) {
        errors.push(label + ' cannot be negative.');
        return;
    }
    if (requirePositive && value === 0) {
        errors.push(label + ' must be greater than zero.');
    }
}

/**
 * Validate an optional numeric field (null is allowed, defaults handled by caller).
 * @param {number|null} value
 * @param {string} label
 * @param {Array} errors
 */
function validateOptionalNonNegativeNumber(value, label, errors) {
    if (value === null) {
        return;
    }
    if (typeof value !== 'number' || isNaN(value) || !isFinite(value)) {
        errors.push(label + ' must be a valid number.');
        return;
    }
    if (value < 0) {
        errors.push(label + ' cannot be negative.');
    }
}

/**
 * Validate optional workingHours and workingDays capacity inputs.
 * Both must be supplied together as positive numbers, or both left empty.
 * @param {Object} inputs
 * @param {Array} errors
 */
function validateOptionalCapacityInputs(inputs, errors) {
    var hasHours = inputs.workingHours !== null;
    var hasDays = inputs.workingDays !== null;

    if (!hasHours && !hasDays) {
        return;
    }

    if (hasHours !== hasDays) {
        errors.push('Provide both Working Hours and Working Days to calculate the effective hourly rate, or leave both empty.');
        return;
    }

    validateRequiredNumber(inputs.workingHours, 'Working Hours', true, errors);
    validateRequiredNumber(inputs.workingDays, 'Working Days', true, errors);
}

/* ==========================================================================
   Required Public Functions
   ========================================================================== */

/**
 * Read the active pricing model and only the inputs relevant to that model.
 * Converts numeric fields into numbers (null if empty, NaN if invalid).
 * @return {Object}
 */
function getCalculatorInputs() {
    var rawModel = getRawInputValue('pricingModel');
    var model = normalizePricingModel(rawModel);
    var inputs = {
        pricingModel: model,
        rawPricingModel: rawModel
    };

    selectedPricingModel = model;

    if (model === 'hourly') {
        inputs.hourlyRateInput = parseStrictNumber(getRawInputValue('hourlyRateInput'));
        inputs.estimatedHours = parseStrictNumber(getRawInputValue('estimatedHours'));
        inputs.workingHours = parseStrictNumber(getRawInputValue('workingHours'));
        inputs.workingDays = parseStrictNumber(getRawInputValue('workingDays'));
    } else if (model === 'daily') {
        inputs.dailyRateInput = parseStrictNumber(getRawInputValue('dailyRateInput'));
        inputs.estimatedDays = parseStrictNumber(getRawInputValue('estimatedDays'));
        inputs.workingHours = parseStrictNumber(getRawInputValue('workingHours'));
        inputs.workingDays = parseStrictNumber(getRawInputValue('workingDays'));
    } else if (model === 'word') {
        inputs.wordRateInput = parseStrictNumber(getRawInputValue('wordRateInput'));
        inputs.wordCount = parseStrictNumber(getRawInputValue('wordCount'));
        inputs.workingHours = parseStrictNumber(getRawInputValue('workingHours'));
        inputs.workingDays = parseStrictNumber(getRawInputValue('workingDays'));
    } else if (model === 'fixed') {
        inputs.fixedProjectPrice = parseStrictNumber(getRawInputValue('fixedProjectPrice'));
        inputs.projectExpenses = parseStrictNumber(getRawInputValue('projectExpenses'));
        inputs.projectComplexity = getRawInputValue('projectComplexity');
    } else if (model === 'client') {
        inputs.clientName = getRawInputValue('clientName');
        inputs.clientCategory = getRawInputValue('clientCategory');
        inputs.clientPrice = parseStrictNumber(getRawInputValue('clientPrice'));
        inputs.clientDiscount = parseStrictNumber(getRawInputValue('clientDiscount'));
    }

    return inputs;
}

function pricingRules() {
    return {
        required: validateRequiredNumber,
        optional: validateOptionalNonNegativeNumber,
        capacity: validateOptionalCapacityInputs,
        complexity: getComplexityMultiplier,
        category: normalizeClientCategory,
        margin: DEFAULT_PROFIT_MARGIN_MULTIPLIER
    };
}

/**
 * Validate inputs for the currently selected pricing model.
 * May be called with an inputs object or with no arguments.
 * @param {Object} [providedInputs]
 * @return {Object} Object with shape { isValid: boolean, errors: Array }
 */
function validateCalculatorInputs(providedInputs) {
    var inputs = providedInputs || getCalculatorInputs();
    var errors = [];
    var model = inputs.pricingModel;

    if (!model) {
        errors.push('Please select a valid pricing model.');
        return {
            isValid: false,
            errors: errors
        };
    }

    FP.pricing[model].validate(inputs, errors, pricingRules());

    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

/**
 * Calculate pricing results based on the selected pricing model,
 * update shared global variables, and render formatted results to the DOM.
 * @param {Event} [event]
 */
function calculateFreelancePrice(event) {
    var inputs;
    var validation;
    var model;
    var minimumPrice = 0;
    var suggestedPrice = 0;
    var netProfit = 0;
    var effectiveHourlyRate = 0;
    var hasEffectiveHourlyRate = false;
    var totalHours = 0;

    if (event && event.preventDefault) {
        event.preventDefault();
    }

    inputs = getCalculatorInputs();
    validation = validateCalculatorInputs(inputs);

    if (!validation.isValid) {
        resetGlobalValues();
        resetResultElements('N/A');
        showErrorMessages(validation.errors);
        return;
    }

    model = inputs.pricingModel;
    selectedPricingModel = model;

    var result = FP.pricing[model].price(inputs, pricingRules());
    minimumPrice = result.minimum;
    suggestedPrice = result.suggested;
    totalHours = result.hours;
    hasEffectiveHourlyRate = result.hourly !== null;
    effectiveHourlyRate = result.hourly || 0;

    netProfit = suggestedPrice - minimumPrice;

    if (!isFinite(minimumPrice) || !isFinite(suggestedPrice) || !isFinite(netProfit)) {
        resetGlobalValues();
        resetResultElements('N/A');
        showErrorMessages(['Calculation resulted in an invalid number. Please check your inputs.']);
        return;
    }

    minimumPriceValue = roundCurrency(minimumPrice);
    suggestedPriceValue = roundCurrency(suggestedPrice);
    netProfit = roundCurrency(suggestedPriceValue - minimumPriceValue);
    projectHoursValue = isFinite(totalHours) && totalHours > 0 ? roundCurrency(totalHours) : 0;
    hourlyRateValue = hasEffectiveHourlyRate && isFinite(effectiveHourlyRate)
        ? roundCurrency(effectiveHourlyRate)
        : 0;

    clearErrorMessage();
    setElementText('minimumPrice', formatCurrency(minimumPriceValue));
    setElementText('suggestedPrice', formatCurrency(suggestedPriceValue));
    setElementText('netProfit', formatCurrency(netProfit));
    setElementText('hourlyRate', hasEffectiveHourlyRate ? formatCurrency(hourlyRateValue) : 'N/A');
}

/**
 * Reset all calculator inputs, result displays, error messages, and shared globals.
 * @param {Event} [event]
 */
function resetCalculator(event) {
    var fieldIds = [
        'hourlyRateInput',
        'estimatedHours',
        'dailyRateInput',
        'estimatedDays',
        'wordRateInput',
        'wordCount',
        'fixedProjectPrice',
        'projectExpenses',
        'clientName',
        'clientPrice',
        'clientDiscount',
        'workingHours',
        'workingDays'
    ];
    var selectIds = [
        'pricingModel',
        'projectComplexity',
        'clientCategory'
    ];
    var i;
    var element;
    var pricingModelElement;

    if (event && event.preventDefault) {
        event.preventDefault();
    }

    for (i = 0; i < fieldIds.length; i++) {
        element = getElement(fieldIds[i]);
        if (element) {
            element.value = '';
        }
    }

    for (i = 0; i < selectIds.length; i++) {
        element = getElement(selectIds[i]);
        if (element && element.options && element.options.length > 0) {
            element.selectedIndex = 0;
        }
    }

    pricingModelElement = getElement('pricingModel');
    selectedPricingModel = pricingModelElement
        ? normalizePricingModel(pricingModelElement.value)
        : '';

    resetGlobalValues();
    resetResultElements('N/A');
    clearErrorMessage();
}

/* ==========================================================================
   Event Binding
   ========================================================================== */

/**
 * Handle pricing model selection change.
 */
function handlePricingModelChange() {
    selectedPricingModel = normalizePricingModel(getRawInputValue('pricingModel'));
    clearErrorMessage();
}

/**
 * Attach DOM event listeners using traditional ES5 functions.
 */
function bindCalculatorEvents() {
    var calculateBtn = getElement('calculateBtn');
    var resetBtn = getElement('resetBtn');
    var pricingModelSelect = getElement('pricingModel');

    if (pricingModelSelect) {
        selectedPricingModel = normalizePricingModel(pricingModelSelect.value);
        pricingModelSelect.addEventListener('change', handlePricingModelChange);
    }

    if (calculateBtn) {
        calculateBtn.addEventListener('click', calculateFreelancePrice);
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', resetCalculator);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindCalculatorEvents);
} else {
    bindCalculatorEvents();
}