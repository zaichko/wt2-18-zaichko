'use strict';

const productsService = require('../services/products.service');
const { NotFoundError } = require('../lib/errors');

async function loadItem(req, res, next) {
    const item = await productsService.findById(req.params.id);
    if (!item) return next(new NotFoundError('Product not found'));
    req.item = item;
    res.locals.item = item;
    next();
}

module.exports = loadItem;
