'use strict';

const { Router } = require('express');
const controller = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const { calculatorSchema } = require('../lib/schemas');

const router = Router();

function useForm(req, res, next) {
    res.locals.form = { view: 'calculator', locals: controller.formLocals() };
    next();
}

router.get('/', useForm, validate(calculatorSchema, { source: 'query', skipIfEmpty: true }), controller.page);

module.exports = router;
