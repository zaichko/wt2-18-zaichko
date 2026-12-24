'use strict';

const crypto = require('node:crypto');
const repository = require('../models/products.repository');
const { NotFoundError, ConflictError } = require('../lib/errors');

const DEFAULT_PAGE_SIZE = 10;

function withStockFlag(product) {
    return { ...product, lowStock: product.quantity < product.minStock };
}

async function list({ q, unit, sort = 'name', order = 'asc' } = {}) {
    const needle = q?.toLowerCase();
    const direction = order === 'desc' ? -1 : 1;

    return (await repository.findAll())
        .filter((p) => !needle || p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle))
        .filter((p) => !unit || p.unit === unit)
        .sort((a, b) => direction * (typeof a[sort] === 'number'
            ? a[sort] - b[sort]
            : a[sort].localeCompare(b[sort])))
        .map(withStockFlag);
}

async function listPage({ page = 1, limit = DEFAULT_PAGE_SIZE, ...filters } = {}) {
    const all = await list(filters);
    return {
        products: all.slice((page - 1) * limit, page * limit),
        total: all.length,
        page,
        limit,
        pages: Math.max(1, Math.ceil(all.length / limit)),
    };
}

async function findById(id) {
    const product = (await repository.findAll()).find((p) => p.id === id);
    return product ? withStockFlag(product) : null;
}

// Business rule: SKU is unique. It is checked inside the transaction, so two
// simultaneous requests cannot both create the same SKU.
function assertUniqueSku(products, sku, ownId) {
    if (products.some((p) => p.sku === sku && p.id !== ownId)) {
        throw new ConflictError({ sku: `A product with SKU ${sku} already exists` });
    }
}

function create(data) {
    return repository.transaction((products) => {
        assertUniqueSku(products, data.sku);
        const now = new Date().toISOString();
        const product = { id: crypto.randomUUID(), ...data, createdAt: now, updatedAt: now };
        products.push(product);
        return product;
    });
}

function update(id, data) {
    return repository.transaction((products) => {
        const index = products.findIndex((p) => p.id === id);
        if (index === -1) throw new NotFoundError('Product not found');
        assertUniqueSku(products, data.sku, id);
        products[index] = { ...products[index], ...data, updatedAt: new Date().toISOString() };
        return products[index];
    });
}

function remove(id) {
    return repository.transaction((products) => {
        const index = products.findIndex((p) => p.id === id);
        if (index === -1) throw new NotFoundError('Product not found');
        products.splice(index, 1);
    });
}

module.exports = { list, listPage, findById, create, update, remove };
