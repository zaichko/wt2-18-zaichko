'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Work on a copy of the seed data. Must be set before the app is loaded.
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'products-'));
process.env.DATA_FILE = path.join(directory, 'products.json');
fs.copyFileSync(path.join(__dirname, '..', 'data', 'products.json'), process.env.DATA_FILE);

const request = require('supertest');
const app = require('../app');
const { check } = require('../middlewares/validate');
const { productSchema } = require('../lib/schemas');

const valid = { sku: 'TST-0001', name: 'Test product', unit: 'pcs', price: '9.99', quantity: '5', minStock: '1' };

test.before(() => { console.log = () => {}; }); // silence the request logger
test.after(() => fs.rmSync(directory, { recursive: true, force: true }));

test('validator converts a valid product', () => {
    const { values, errors } = check(productSchema, valid);
    assert.deepEqual(errors, {});
    assert.equal(values.price, 9.99);
});

test('validator returns all errors at once', () => {
    const { errors } = check(productSchema, { sku: 'bad', price: '0', quantity: '-1', unit: 'ton' });
    assert.deepEqual(Object.keys(errors).sort(), ['minStock', 'name', 'price', 'quantity', 'sku', 'unit']);
});

test('GET /api/products filters and sorts', async () => {
    const res = await request(app).get('/api/products?unit=pcs&sort=price&order=desc').expect(200);
    const prices = res.body.map((p) => p.price);
    assert.ok(res.body.every((p) => p.unit === 'pcs'));
    assert.deepEqual(prices, [...prices].sort((a, b) => b - a));
});

test('GET /api/products searches case-insensitively', async () => {
    const res = await request(app).get('/api/products?q=HEX').expect(200);
    assert.equal(res.body.length, 2);
});

test('GET /api/products rejects invalid sort and order', async () => {
    const res = await request(app).get('/api/products?sort=id&order=up').expect(400);
    assert.deepEqual(Object.keys(res.body.details), ['sort', 'order']);
});

test('GET /api/products/:id returns 404 JSON for an unknown id', async () => {
    const res = await request(app).get('/api/products/nope').expect(404);
    assert.equal(res.body.error, 'NotFound');
});

test('GET /api/calculate returns the result', async () => {
    const res = await request(app)
        .get('/api/calculate?annualDemand=1000&orderCost=50&holdingCost=4&leadTimeDays=7&safetyStock=20')
        .expect(200);
    assert.equal(res.body.result.eoq, 158.11);
});

test('POST /products redirects with 303 and a duplicate SKU gives 409', async () => {
    const created = await request(app).post('/products').type('form').send(valid).expect(303);
    assert.match(created.headers.location, /^\/products\/[0-9a-f-]{36}\?msg=created$/);
    const again = await request(app).post('/products').type('form').send(valid).expect(409);
    assert.match(again.text, /already exists/);
});

test('simultaneous creates with one SKU produce one product', async () => {
    const body = { ...valid, sku: 'TST-0002' };
    const responses = await Promise.all(
        Array.from({ length: 5 }, () => request(app).post('/products').type('form').send(body)),
    );
    assert.deepEqual(responses.map((r) => r.status).sort(), [303, 409, 409, 409, 409]);
});

test('user text is escaped in pages', async () => {
    const name = '<script>alert(1)</script>';
    const created = await request(app).post('/products').type('form').send({ ...valid, sku: 'XSS-0001', name });
    const page = await request(app).get(created.headers.location).expect(200);
    assert.ok(!page.text.includes(name));
    assert.ok(page.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});
