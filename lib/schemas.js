'use strict';

// One source of truth: the server validates with these schemas and the views
// build their min / max / pattern attributes from them.

const UNITS = ['pcs', 'box', 'kg', 'l', 'm'];
const SORT_FIELDS = ['name', 'sku', 'price', 'quantity'];
const ORDERS = ['asc', 'desc'];

const productSchema = {
    sku: {
        type: 'string', required: true, max: 8, pattern: '[A-Z]{3}-[0-9]{4}',
        patternMessage: 'SKU must look like ABC-1234', label: 'SKU',
    },
    name: { type: 'string', required: true, min: 2, max: 200, label: 'Name' },
    unit: { type: 'enum', required: true, values: UNITS, label: 'Unit' },
    price: { type: 'number', required: true, min: 0.01, max: 1000000, label: 'Price' },
    quantity: { type: 'number', required: true, min: 0, max: 1000000, label: 'Quantity' },
    minStock: { type: 'number', required: true, min: 0, max: 1000000, label: 'Minimum stock' },
};

const listSchema = {
    q: { type: 'string', max: 100, label: 'Search' },
    unit: { type: 'enum', values: UNITS, label: 'Unit' },
    sort: { type: 'enum', values: SORT_FIELDS, label: 'Sort' },
    order: { type: 'enum', values: ORDERS, label: 'Order' },
};

const pageListSchema = {
    ...listSchema,
    page: { type: 'integer', min: 1, max: 100000, label: 'Page' },
    limit: { type: 'integer', min: 1, max: 100, label: 'Limit' },
};

// Same limits as A1.
const calculatorSchema = {
    annualDemand: { type: 'integer', required: true, min: 1, max: 10000000, label: 'Annual demand' },
    orderCost: { type: 'number', required: true, min: 0.01, max: 1000000, label: 'Order cost' },
    holdingCost: { type: 'number', required: true, min: 0.01, max: 1000000, label: 'Holding cost' },
    leadTimeDays: { type: 'integer', required: true, min: 0, max: 365, label: 'Lead time' },
    safetyStock: { type: 'integer', required: true, min: 0, max: 1000000, label: 'Safety stock' },
};

module.exports = {
    UNITS, SORT_FIELDS, ORDERS, productSchema, listSchema, pageListSchema, calculatorSchema,
};
