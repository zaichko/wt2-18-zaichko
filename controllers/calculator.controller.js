'use strict';

const { calculate, CATEGORIES } = require('../services/calculator.service');
const { calculatorSchema } = require('../lib/schemas');

function formLocals() {
    return { title: 'Reorder point and EOQ', schema: calculatorSchema, categories: CATEGORIES, result: null };
}

function run(input) {
    return { input, result: calculate(input), calculatedAt: new Date().toISOString() };
}

function page(req, res) {
    const input = res.locals.validated; // undefined when the form was not submitted
    res.render('calculator', {
        ...formLocals(),
        values: req.query,
        errors: {},
        result: input ? run(input).result : null,
    });
}

function json(req, res) {
    res.json(run(res.locals.validated));
}

module.exports = { formLocals, page, json };
