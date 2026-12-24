'use strict';

const { ValidationError } = require('../lib/errors');

const NUMBER_PATTERN = /^-?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(text) {
    if (!DATE_PATTERN.test(text)) return false;
    const date = new Date(`${text}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

// Returns { value } or { error } for one non-empty string.
function checkField(text, rule, label) {
    if (rule.type === 'number' || rule.type === 'integer') {
        if (!NUMBER_PATTERN.test(text)) return { error: `${label} must be a number` };
        const number = Number(text);
        if (rule.type === 'integer' && !Number.isInteger(number)) return { error: `${label} must be a whole number` };
        if (rule.min !== undefined && number < rule.min) return { error: `${label} must be at least ${rule.min}` };
        if (rule.max !== undefined && number > rule.max) return { error: `${label} must be at most ${rule.max}` };
        return { value: number };
    }

    if (rule.type === 'enum') {
        if (!rule.values.includes(text)) return { error: `${label} must be one of: ${rule.values.join(', ')}` };
        return { value: text };
    }

    if (rule.type === 'date') {
        if (!isRealDate(text)) return { error: `${label} must be a date (YYYY-MM-DD)` };
        if (rule.min !== undefined && text < rule.min) return { error: `${label} must not be before ${rule.min}` };
        if (rule.max !== undefined && text > rule.max) return { error: `${label} must not be after ${rule.max}` };
        return { value: text };
    }

    // string: min and max are lengths
    if (rule.min !== undefined && text.length < rule.min) return { error: `${label} must have at least ${rule.min} characters` };
    if (rule.max !== undefined && text.length > rule.max) return { error: `${label} must have at most ${rule.max} characters` };
    if (rule.pattern && !new RegExp(`^(?:${rule.pattern})$`).test(text)) {
        return { error: rule.patternMessage || `${label} has a wrong format` };
    }
    return { value: text };
}

function check(schema, input = {}) {
    const values = {};
    const errors = {};

    // Only fields named in the schema are copied, so extra fields are ignored.
    for (const [field, rule] of Object.entries(schema)) {
        const raw = input[field];
        const label = rule.label || field;

        if (raw !== undefined && typeof raw !== 'string') {
            errors[field] = `${label} must be a single value`;
            continue;
        }

        const text = (raw ?? '').trim();
        if (text === '') {
            if (rule.required) errors[field] = `${label} is required`;
            continue;
        }

        const { value, error } = checkField(text, rule, label);
        if (error) errors[field] = error;
        else values[field] = value;
    }

    return { values, errors };
}

/**
 * Middleware factory. The parsed values are stored in res.locals.validated.
 * options.source: 'body' (default) or 'query'
 * options.skipIfEmpty: do nothing when none of the fields was sent
 */
function validate(schema, { source = 'body', skipIfEmpty = false } = {}) {
    return function validateRequest(req, res, next) {
        const input = req[source] ?? {};
        if (skipIfEmpty && Object.keys(schema).every((field) => input[field] === undefined)) return next();

        const { values, errors } = check(schema, input);
        if (Object.keys(errors).length > 0) return next(new ValidationError(errors));

        res.locals.validated = values;
        next();
    };
}

module.exports = validate;
module.exports.check = check;
