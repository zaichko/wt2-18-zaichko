'use strict';

const DAYS_PER_YEAR = 365;

const CATEGORIES = {
    infrequent: { key: 'infrequent', maxOrdersPerYear: 4, label: 'Infrequent ordering (up to quarterly)' },
    regular: { key: 'regular', maxOrdersPerYear: 12, label: 'Regular ordering (up to monthly)' },
    frequent: { key: 'frequent', maxOrdersPerYear: Infinity, label: 'Frequent ordering (more than monthly)' },
};

function categorize(ordersPerYear) {
    if (ordersPerYear <= CATEGORIES.infrequent.maxOrdersPerYear) return CATEGORIES.infrequent.key;
    if (ordersPerYear <= CATEGORIES.regular.maxOrdersPerYear) return CATEGORIES.regular.key;
    return CATEGORIES.frequent.key;
}

function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculate(input) {
    const annualDemand = Number(input.annualDemand);
    const orderCost = Number(input.orderCost);
    const holdingCost = Number(input.holdingCost);
    const leadTimeDays = Number(input.leadTimeDays);
    const safetyStock = Number(input.safetyStock);

    const eoq = Math.sqrt((2 * annualDemand * orderCost) / holdingCost);
    const ordersPerYear = annualDemand / eoq;
    const reorderPoint = (annualDemand / DAYS_PER_YEAR) * leadTimeDays + safetyStock;

    return {
        eoq: round2(eoq),
        ordersPerYear: round2(ordersPerYear),
        reorderPoint: round2(reorderPoint),
        category: categorize(ordersPerYear),
    };
}

module.exports = { calculate, categorize, CATEGORIES, DAYS_PER_YEAR };
