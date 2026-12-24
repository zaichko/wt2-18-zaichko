'use strict';

const { Router } = require('express');
const controller = require('../controllers/products.controller');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const { productSchema, pageListSchema } = require('../lib/schemas');

const router = Router();
const validateProduct = validate(productSchema);

// Tells the error handler which form to show again.
function useForm(req, res, next) {
    res.locals.form = { view: 'products/form', locals: controller.formLocals(req.item) };
    next();
}

router.get('/', validate(pageListSchema, { source: 'query' }), controller.index);
router.get('/new', controller.newForm);
router.post('/', useForm, validateProduct, controller.create);
router.get('/:id', loadItem, controller.show);
router.get('/:id/edit', loadItem, controller.editForm);
router.post('/:id', loadItem, useForm, validateProduct, controller.update);
router.post('/:id/delete', loadItem, controller.destroy);

module.exports = router;
