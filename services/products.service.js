const crypto = require("node:crypto");
const repository = require("../models/products.repository");
const { UNITS } = require("../lib/constants");

// Business rule: SKU must be unique.
function createError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

// Serialize business operations that modify products.
let mutationQueue = Promise.resolve();

function enqueueMutation(operation) {
    const result = mutationQueue.then(operation);
    mutationQueue = result.catch(() => {});
    return result;
}

// Check SKU uniqueness, optionally excluding the current product.
async function checkUniqueSku(sku, excludeId = null) {
    const products = await repository.findAll();

    const exists = products.some(
        product => product.sku === sku && product.id !== excludeId
    );

    if (exists) {
        throw createError(
            "SKU_CONFLICT",
            `Product with SKU "${sku}" already exists`
        );
    }
}

// Get all products with search, filter and sort.
async function getAllProducts(query = {}) {
    const { q, unit, sort, order } = query;

    if (unit && !UNITS.includes(unit)) {
        throw createError("INVALID_QUERY", "Invalid unit value");
    }

    const allowedSortFields = [
        "sku",
        "name",
        "price",
        "quantity"
    ];

    if (sort && !allowedSortFields.includes(sort)) {
        throw createError("INVALID_QUERY", "Invalid sort field");
    }

    if (order && !["asc", "desc"].includes(order)) {
        throw createError("INVALID_QUERY", "Invalid sort order");
    }

    if (order && !sort) {
        throw createError(
            "INVALID_QUERY",
            "Order requires a sort field"
        );
    }

    if (q !== undefined && typeof q !== "string") {
        throw createError("INVALID_QUERY", "Invalid search query");
    }

    let products = await repository.findAll();

    // Search in text fields.
    if (q) {
        const search = q.trim().toLowerCase();

        products = products.filter(product =>
            product.name.toLowerCase().includes(search) ||
            product.sku.toLowerCase().includes(search)
        );
    }

    // Filter by unit.
    if (unit) {
        products = products.filter(
            product => product.unit === unit
        );
    }

    // Sort by an allowed field.
    if (sort) {
        const direction = order === "desc" ? -1 : 1;

        products.sort((a, b) => {
            const first = a[sort];
            const second = b[sort];

            if (typeof first === "string") {
                return first.localeCompare(second) * direction;
            }

            return (first - second) * direction;
        });
    }

    return products;
}

// Find one product.
async function getProductById(id) {
    return repository.findById(id);
}

// Create a product.
async function createProduct(data) {
    return enqueueMutation(async () => {
        await checkUniqueSku(data.sku);

        const now = new Date().toISOString();

        const product = {
            id: crypto.randomUUID(),
            ...data,
            createdAt: now,
            updatedAt: now
        };

        return repository.create(product);
    });
}

// Update a product.
async function updateProduct(id, data) {
    return enqueueMutation(async () => {
        const existing = await repository.findById(id);

        if (!existing) {
            return null;
        }

        if (data.sku !== undefined) {
            await checkUniqueSku(data.sku, id);
        }

        const updatedProduct = {
            ...data,
            updatedAt: new Date().toISOString()
        };

        return repository.update(id, updatedProduct);
    });
}

// Delete a product.
async function deleteProduct(id) {
    return enqueueMutation(async () => {
        return repository.remove(id);
    });
}

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};