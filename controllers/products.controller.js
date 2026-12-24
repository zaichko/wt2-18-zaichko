'use strict';

const service = require('../services/products.service');
const { productSchema, UNITS, SORT_FIELDS } = require('../lib/schemas');

const MESSAGES = { created: 'Product created', updated: 'Product updated', deleted: 'Product deleted' };

// Data every product form needs. Also used when the form is shown again after an error.
function formLocals(item) {
    return {
        title: item ? `Edit ${item.name}` : 'New product',
        action: item ? `/products/${item.id}` : '/products',
        schema: productSchema,
    };
}

function showList(res, data) {
    return res.render('products/list', { units: UNITS, sortFields: SORT_FIELDS, ...data });
}

async function index(req, res) {
    const filters = res.locals.validated;
    const result = await service.listPage(filters);

    const pageUrl = (page) => {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries({ ...filters, page })) params.set(key, value);
        return `/products?${params}`;
    };

    showList(res, {
        ...result,
        values: req.query,
        message: MESSAGES[req.query.msg],
        previousUrl: result.page > 1 ? pageUrl(Math.min(result.page - 1, result.pages)) : null,
        nextUrl: result.page < result.pages ? pageUrl(result.page + 1) : null,
    });
}

function newForm(req, res) {
    res.render('products/form', { ...formLocals(), values: {}, errors: {} });
}

async function create(req, res) {
    const product = await service.create(res.locals.validated);
    res.redirect(303, `/products/${product.id}?msg=created`);
}

function show(req, res) {
    res.render('products/show', { message: MESSAGES[req.query.msg] });
}

function editForm(req, res) {
    res.render('products/form', { ...formLocals(req.item), values: req.item, errors: {} });
}

async function update(req, res) {
    await service.update(req.item.id, res.locals.validated);
    res.redirect(303, `/products/${req.item.id}?msg=updated`);
}

async function destroy(req, res) {
    await service.remove(req.item.id);
    res.redirect(303, '/products?msg=deleted');
}

async function indexJson(req, res) {
    res.json(await service.list(res.locals.validated));
}

function showJson(req, res) {
    res.json(req.item);
}

module.exports = {
    formLocals, index, newForm, create, show, editForm, update, destroy, indexJson, showJson,
};
