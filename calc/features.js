/**
 * Freelance Fair Price Calculator - Additional Features
 * Vanilla JavaScript (ES5 ONLY)
 *
 * Owner: Developer 3 (Extra Features & Integration)
 * Dependencies loaded before this file (from Developer 2 / calculator.js):
 *   - selectedPricingModel
 *   - minimumPriceValue
 *   - suggestedPriceValue
 *   - hourlyRateValue
 *
 * Note: This file does NOT redeclare Developer 2's shared global variables
 * and does NOT modify index.html, css/style.css, or js/calculator.js.
 */

(function () {
    /* ======================================================================
       Feature Constants & Internal State (ES5 var)
       ====================================================================== */

    var URGENT_SURCHARGE_MULTIPLIER = 1.30;
    var REVISION_SURCHARGE_MULTIPLIER = 1.10;
    var MAX_DISCOUNT_PERCENT = 100;

    var isFeaturesBound = false;
    var urgentPriceValue = 0;
    var revisionPriceValue = 0;
    var additionalDiscountPercentValue = 0;
    var discountedPriceValue = 0;

    /* ======================================================================
       Internal ES5 Helper Functions
       ====================================================================== */

    /**
     * Safely retrieve a DOM element by ID.
     * @param {string} id
     * @return {HTMLElement|null}
     */
    function getFeatureElement(id) {
        return document.getElementById(id);
    }

    /**
     * Trim leading and trailing whitespace (ES5-safe).
     * @param {*} value
     * @return {string}
     */
    function trimFeatureString(value) {
        if (value === null || value === undefined) {
            return '';
        }
        return String(value).replace(/^\s+|\s+$/g, '');
    }

    /**
     * Strictly parse a numeric string without accepting trailing characters.
     * Returns null when empty, NaN when invalid/non-finite, or a finite number.
     * @param {string} rawValue
     * @return {number|null}
     */
    function parseFeatureNumber(rawValue) {
        var trimmed = trimFeatureString(rawValue);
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
    function roundFeatureCurrency(value) {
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
    function formatFeatureCurrency(value) {
        var num = roundFeatureCurrency(value);

        if (num < 0) {
            return '-$' + Math.abs(num).toFixed(2);
        }

        return '$' + num.toFixed(2);
    }

    /**
     * Set textContent on a DOM element if it exists.
     * @param {string} id
     * @param {string} text
     */
    function setFeatureText(id, text) {
        var element = getFeatureElement(id);
        if (element) {
            element.textContent = text;
        }
    }

    /**
     * Display a validation error in the shared #errorMessage element.
     * @param {string} message
     */
    function showFeatureError(message) {
        setFeatureText('errorMessage', message);
    }

    /**
     * Clear the shared #errorMessage element.
     */
    function clearFeatureError() {
        setFeatureText('errorMessage', '');
    }

    /**
     * Read Developer 2's suggestedPriceValue safely without redeclaring it.
     * @return {number}
     */
    function getBaseSuggestedPrice() {
        if (typeof suggestedPriceValue !== 'number') {
            return NaN;
        }
        return suggestedPriceValue;
    }

    /**
     * Check whether a valid positive base price has already been calculated.
     * Works consistently across all five pricing models.
     * @return {boolean}
     */
    function hasCalculatedBasePrice() {
        var basePrice = getBaseSuggestedPrice();
        return (
            typeof basePrice === 'number' &&
            !isNaN(basePrice) &&
            isFinite(basePrice) &&
            basePrice > 0
        );
    }

    /**
     * Read Developer 2's selectedPricingModel safely for messaging/context.
     * @return {string}
     */
    function getActiveModelLabel() {
        var model = typeof selectedPricingModel === 'string' ? selectedPricingModel : '';

        if (model === 'hourly') {
            return 'Per Hour';
        }
        if (model === 'daily') {
            return 'Per Day';
        }
        if (model === 'word') {
            return 'Per Word';
        }
        if (model === 'fixed') {
            return 'Per Project - Fixed';
        }
        if (model === 'client') {
            return 'Per Client';
        }

        return 'selected';
    }

    /* ======================================================================
       Feature 3 UI Injection (No edits to index.html or style.css required)
       ====================================================================== */

    /**
     * Inject the additional discount controls into .results-panel using
     * existing design-system classes so HTML and CSS files stay untouched.
     */
    function ensureDiscountControls() {
        var resultsPanel;
        var wrapper;
        var divider;
        var header;
        var heading;
        var card;
        var fieldGroup;
        var label;
        var inputWrapper;
        var input;
        var suffix;
        var resultGroup;
        var resultLabel;
        var resultValue;
        var summaryNote;
        var applyBtn;

        if (getFeatureElement('discountFeatureSection')) {
            return;
        }

        if (!document.querySelector) {
            return;
        }

        resultsPanel = document.querySelector('.results-panel');
        if (!resultsPanel) {
            return;
        }

        wrapper = document.createElement('div');
        wrapper.id = 'discountFeatureSection';

        divider = document.createElement('div');
        divider.className = 'addons-divider';
        divider.setAttribute('role', 'presentation');

        header = document.createElement('div');
        header.className = 'addons-header';

        heading = document.createElement('h3');
        heading.className = 'addons-title';
        heading.textContent = 'Additional Discount';
        header.appendChild(heading);

        card = document.createElement('div');
        card.className = 'addon-card';

        fieldGroup = document.createElement('div');
        fieldGroup.className = 'field-group';

        label = document.createElement('label');
        label.setAttribute('for', 'additionalDiscountInput');
        label.className = 'field-label';
        label.textContent = 'Discount Percentage';

        inputWrapper = document.createElement('div');
        inputWrapper.className = 'input-wrapper';

        input = document.createElement('input');
        input.type = 'number';
        input.id = 'additionalDiscountInput';
        input.className = 'form-control has-suffix';
        input.setAttribute('min', '0');
        input.setAttribute('max', '100');
        input.setAttribute('step', '0.5');
        input.setAttribute('placeholder', 'e.g. 10');

        suffix = document.createElement('span');
        suffix.className = 'input-suffix';
        suffix.textContent = '%';

        inputWrapper.appendChild(input);
        inputWrapper.appendChild(suffix);
        fieldGroup.appendChild(label);
        fieldGroup.appendChild(inputWrapper);

        resultGroup = document.createElement('div');

        resultLabel = document.createElement('p');
        resultLabel.className = 'metric-label';
        resultLabel.textContent = 'Discounted Quotation';

        resultValue = document.createElement('p');
        resultValue.id = 'discountedPrice';
        resultValue.className = 'addon-value';
        resultValue.textContent = '$0.00';

        summaryNote = document.createElement('p');
        summaryNote.id = 'discountSummaryNote';
        summaryNote.className = 'field-hint';
        summaryNote.textContent = 'Original calculated price remains unchanged.';

        resultGroup.appendChild(resultLabel);
        resultGroup.appendChild(resultValue);
        resultGroup.appendChild(summaryNote);

        applyBtn = document.createElement('button');
        applyBtn.type = 'button';
        applyBtn.id = 'applyDiscountBtn';
        applyBtn.className = 'btn btn-ghost-tool';
        applyBtn.textContent = 'Apply Discount';

        card.appendChild(fieldGroup);
        card.appendChild(resultGroup);
        card.appendChild(applyBtn);

        wrapper.appendChild(divider);
        wrapper.appendChild(header);
        wrapper.appendChild(card);

        resultsPanel.appendChild(wrapper);
    }

    /* ======================================================================
       Feature 1: Urgent Delivery (+30% on suggestedPriceValue)
       ====================================================================== */

    /**
     * Calculate and display the urgent delivery quotation.
     * @param {Event} [event]
     */
    function applyUrgentDelivery(event) {
        var basePrice;
        var urgentPrice;

        if (event && event.preventDefault) {
            event.preventDefault();
        }

        if (!hasCalculatedBasePrice()) {
            urgentPriceValue = 0;
            setFeatureText('urgentPrice', '$0.00');
            showFeatureError('Please calculate a valid base price first before applying urgent delivery.');
            return;
        }

        basePrice = getBaseSuggestedPrice();
        urgentPrice = basePrice * URGENT_SURCHARGE_MULTIPLIER;

        if (isNaN(urgentPrice) || !isFinite(urgentPrice)) {
            urgentPriceValue = 0;
            setFeatureText('urgentPrice', '$0.00');
            showFeatureError('Unable to calculate urgent price. Please recalculate the base price.');
            return;
        }

        urgentPriceValue = roundFeatureCurrency(urgentPrice);
        clearFeatureError();
        setFeatureText('urgentPrice', formatFeatureCurrency(urgentPriceValue));
    }

    /* ======================================================================
       Feature 2: Extra Revisions (+10% on suggestedPriceValue)
       ====================================================================== */

    /**
     * Calculate and display the extra revisions quotation.
     * @param {Event} [event]
     */
    function applyExtraRevisions(event) {
        var basePrice;
        var revisionPrice;

        if (event && event.preventDefault) {
            event.preventDefault();
        }

        if (!hasCalculatedBasePrice()) {
            revisionPriceValue = 0;
            setFeatureText('revisionPrice', '$0.00');
            showFeatureError('Please calculate a valid base price first before adding extra revisions.');
            return;
        }

        basePrice = getBaseSuggestedPrice();
        revisionPrice = basePrice * REVISION_SURCHARGE_MULTIPLIER;

        if (isNaN(revisionPrice) || !isFinite(revisionPrice)) {
            revisionPriceValue = 0;
            setFeatureText('revisionPrice', '$0.00');
            showFeatureError('Unable to calculate revision price. Please recalculate the base price.');
            return;
        }

        revisionPriceValue = roundFeatureCurrency(revisionPrice);
        clearFeatureError();
        setFeatureText('revisionPrice', formatFeatureCurrency(revisionPriceValue));
    }

    /* ======================================================================
       Feature 3: Additional Discount (without altering original price)
       ====================================================================== */

    /**
     * Apply an additional percentage discount to the calculated quotation
     * without modifying suggestedPriceValue or #suggestedPrice.
     * @param {Event} [event]
     */
    function applyAdditionalDiscount(event) {
        var discountInput;
        var discountPercent;
        var basePrice;
        var discountAmount;
        var finalPrice;
        var modelLabel;

        if (event && event.preventDefault) {
            event.preventDefault();
        }

        if (!hasCalculatedBasePrice()) {
            additionalDiscountPercentValue = 0;
            discountedPriceValue = 0;
            setFeatureText('discountedPrice', '$0.00');
            setFeatureText('discountSummaryNote', 'Original calculated price remains unchanged.');
            showFeatureError('Please calculate a valid base price first before applying an additional discount.');
            return;
        }

        discountInput = getFeatureElement('additionalDiscountInput');
        discountPercent = discountInput ? parseFeatureNumber(discountInput.value) : null;

        if (discountPercent === null) {
            additionalDiscountPercentValue = 0;
            discountedPriceValue = 0;
            setFeatureText('discountedPrice', '$0.00');
            setFeatureText('discountSummaryNote', 'Original calculated price remains unchanged.');
            showFeatureError('Please enter an additional discount percentage between 0 and 100.');
            return;
        }

        if (isNaN(discountPercent) || !isFinite(discountPercent)) {
            additionalDiscountPercentValue = 0;
            discountedPriceValue = 0;
            setFeatureText('discountedPrice', '$0.00');
            setFeatureText('discountSummaryNote', 'Original calculated price remains unchanged.');
            showFeatureError('Discount percentage must be a valid number.');
            return;
        }

        if (discountPercent < 0) {
            additionalDiscountPercentValue = 0;
            discountedPriceValue = 0;
            setFeatureText('discountedPrice', '$0.00');
            setFeatureText('discountSummaryNote', 'Original calculated price remains unchanged.');
            showFeatureError('Discount percentage cannot be negative.');
            return;
        }

        if (discountPercent > MAX_DISCOUNT_PERCENT) {
            additionalDiscountPercentValue = 0;
            discountedPriceValue = 0;
            setFeatureText('discountedPrice', '$0.00');
            setFeatureText('discountSummaryNote', 'Original calculated price remains unchanged.');
            showFeatureError('Discount percentage cannot exceed 100%.');
            return;
        }

        basePrice = getBaseSuggestedPrice();
        discountAmount = basePrice * discountPercent / 100;
        finalPrice = basePrice - discountAmount;

        if (isNaN(discountAmount) || !isFinite(discountAmount) || isNaN(finalPrice) || !isFinite(finalPrice)) {
            additionalDiscountPercentValue = 0;
            discountedPriceValue = 0;
            setFeatureText('discountedPrice', '$0.00');
            setFeatureText('discountSummaryNote', 'Original calculated price remains unchanged.');
            showFeatureError('Unable to calculate discounted quotation. Please check your inputs.');
            return;
        }

        additionalDiscountPercentValue = discountPercent;
        discountedPriceValue = roundFeatureCurrency(finalPrice);
        modelLabel = getActiveModelLabel();

        clearFeatureError();
        setFeatureText('discountedPrice', formatFeatureCurrency(discountedPriceValue));
        setFeatureText(
            'discountSummaryNote',
            'Saved ' + formatFeatureCurrency(discountAmount) +
            ' (' + discountPercent + '% off ' + modelLabel +
            ' quote of ' + formatFeatureCurrency(basePrice) +
            '). Original price unchanged.'
        );
    }

    /**
     * Allow applying discount when pressing Enter inside the discount field
     * without triggering native form submission.
     * @param {KeyboardEvent} event
     */
    function handleDiscountKeydown(event) {
        var keyCode = event ? (event.keyCode || event.which) : 0;
        if (keyCode === 13) {
            if (event.preventDefault) {
                event.preventDefault();
            }
            applyAdditionalDiscount(event);
        }
    }

    /* ======================================================================
       Feature 4: Reset Additional Features (non-destructive to calculator.js)
       ====================================================================== */

    /**
     * Clear all additional feature outputs and state without interfering
     * with calculator.js's resetCalculator() or validation messages.
     */
    function resetFeatureResults() {
        var discountInput = getFeatureElement('additionalDiscountInput');

        urgentPriceValue = 0;
        revisionPriceValue = 0;
        additionalDiscountPercentValue = 0;
        discountedPriceValue = 0;

        setFeatureText('urgentPrice', '$0.00');
        setFeatureText('revisionPrice', '$0.00');
        setFeatureText('discountedPrice', '$0.00');
        setFeatureText('discountSummaryNote', 'Original calculated price remains unchanged.');

        if (discountInput) {
            discountInput.value = '';
        }
    }

    /* ======================================================================
       Feature 5: Print Quotation
       ====================================================================== */

    /**
     * Trigger browser print dialog for the professional print stylesheet.
     * @param {Event} [event]
     */
    function printQuotation(event) {
        if (event && event.preventDefault) {
            event.preventDefault();
        }

        if (typeof window !== 'undefined' && typeof window.print === 'function') {
            window.print();
        }
    }

    /* ======================================================================
       Event Binding (Guarded Against Duplicate Listeners)
       ====================================================================== */

    function bindFeatureEvents() {
        var urgentBtn;
        var revisionBtn;
        var printBtn;
        var resetBtn;
        var calculateBtn;
        var pricingModelInput;
        var applyDiscountBtn;
        var discountInput;

        if (isFeaturesBound) {
            return;
        }
        isFeaturesBound = true;

        ensureDiscountControls();

        urgentBtn = getFeatureElement('urgentBtn');
        revisionBtn = getFeatureElement('revisionBtn');
        printBtn = getFeatureElement('printBtn');
        resetBtn = getFeatureElement('resetBtn');
        calculateBtn = getFeatureElement('calculateBtn');
        pricingModelInput = getFeatureElement('pricingModel');
        applyDiscountBtn = getFeatureElement('applyDiscountBtn');
        discountInput = getFeatureElement('additionalDiscountInput');

        if (urgentBtn) {
            urgentBtn.addEventListener('click', applyUrgentDelivery);
        }

        if (revisionBtn) {
            revisionBtn.addEventListener('click', applyExtraRevisions);
        }

        if (printBtn) {
            printBtn.addEventListener('click', printQuotation);
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', resetFeatureResults);
        }

        /* Clear stale add-on outputs when base price is recalculated or model switches */
        if (calculateBtn) {
            calculateBtn.addEventListener('click', resetFeatureResults);
        }

        if (pricingModelInput) {
            pricingModelInput.addEventListener('change', resetFeatureResults);
        }

        if (applyDiscountBtn) {
            applyDiscountBtn.addEventListener('click', applyAdditionalDiscount);
        }

        if (discountInput) {
            discountInput.addEventListener('keydown', handleDiscountKeydown);
        }
    }

    /* Expose public feature handlers cleanly on window for integration/testing */
    window.applyUrgentDelivery = applyUrgentDelivery;
    window.applyExtraRevisions = applyExtraRevisions;
    window.applyAdditionalDiscount = applyAdditionalDiscount;
    window.resetFeatureResults = resetFeatureResults;
    window.printQuotation = printQuotation;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindFeatureEvents);
    } else {
        bindFeatureEvents();
    }
}());