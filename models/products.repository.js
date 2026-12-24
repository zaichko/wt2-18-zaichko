'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'products.json');

// File operations run one at a time so that concurrent writes are not lost.
let queue = Promise.resolve();

function enqueue(task) {
    const result = queue.then(task);
    queue = result.catch(() => {});
    return result;
}

async function read() {
    try {
        return JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
}

async function write(products) {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    const temporary = `${DATA_FILE}.tmp`;
    await fs.writeFile(temporary, `${JSON.stringify(products, null, 2)}\n`);
    await fs.rename(temporary, DATA_FILE);
}

function findAll() {
    return enqueue(read);
}

/**
 * Read, change and write as one step. `change` receives the array, may modify
 * it, and its return value is passed on. If it throws, nothing is written.
 */
function transaction(change) {
    return enqueue(async () => {
        const products = await read();
        const result = change(products);
        await write(products);
        return result;
    });
}

module.exports = { findAll, transaction };
