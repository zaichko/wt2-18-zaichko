'use strict';

const { Router } = require('express');
const products = require('../controllers/products.controller');
const calculator = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const { listSchema, calculatorSchema } = require('../lib/schemas');

const router = Router();

router.get('/products', validate(listSchema, { source: 'query' }), products.indexJson);
router.get('/products/:id', loadItem, products.showJson);
router.get('/calculate', validate(calculatorSchema, { source: 'query' }), calculator.json);

module.exports = router;