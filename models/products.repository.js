const fs = require("node:fs/promises");
const path = require("node:path");

const DATA_FILE = path.join(__dirname, "../data/products.json");

let writeQueue = Promise.resolve();

function enqueueWrite(operation) {
    const result = writeQueue.then(operation);

    // A failed operation must not block future writes.
    writeQueue = result.catch(() => {});

    return result;
}

async function findAll() {
    const data = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(data);
}

async function findById(id) {
    const products = await findAll();
    return products.find(product => product.id === id) || null;
}

async function create(product) {
    return enqueueWrite(async () => {
        const products = await findAll();

        products.push(product);

        await fs.writeFile(
            DATA_FILE,
            JSON.stringify(products, null, 2),
            "utf8"
        );

        return product;
    });
}

async function update(id, data) {
    return enqueueWrite(async () => {
        const products = await findAll();

        const index = products.findIndex(
            product => product.id === id
        );

        if (index === -1) {
            return null;
        }

        products[index] = {
            ...products[index],
            ...data
        };

        await fs.writeFile(
            DATA_FILE,
            JSON.stringify(products, null, 2),
            "utf8"
        );

        return products[index];
    });
}

async function remove(id) {
    return enqueueWrite(async () => {
        const products = await findAll();

        const index = products.findIndex(
            product => product.id === id
        );

        if (index === -1) {
            return false;
        }

        products.splice(index, 1);

        await fs.writeFile(
            DATA_FILE,
            JSON.stringify(products, null, 2),
            "utf8"
        );

        return true;
    });
}

module.exports = {
    findAll,
    findById,
    create,
    update,
    remove
};
