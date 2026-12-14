const test = require("node:test");
const assert = require("node:assert/strict");

const { calculate } = require("../lib/calculator");

// Helper for floating-point comparisons
function assertClose(actual, expected, tolerance = 0.000001) {
    assert.ok(
        Math.abs(actual - expected) < tolerance,
        `Expected ${actual} to be close to ${expected}`
    );
}

// 1. Typical input #1
test("Typical input: D=12000, S=50, H=2, L=5, SS=100", () => {
    const result = calculate(12000, 50, 2, 5, 100);

    assertClose(result.EOQ, 774.5966692414834);
    assertClose(result.ordersPerYear, 15.491933384829668);
    assertClose(result.ROP, 264.3835616438356);
});

// 2. Typical input #2
test("Typical input: D=3650, S=25, H=5, L=10, SS=50", () => {
    const result = calculate(3650, 25, 5, 10, 50);

    assertClose(result.EOQ, 191.049731745428);
    assertClose(result.ordersPerYear, 19.1049731745428);
    assertClose(result.ROP, 150);
});

// 3. Boundary: zero lead time
test("Boundary: zero lead time", () => {
    const result = calculate(3650, 25, 5, 0, 50);

    assertClose(result.ROP, 50);
});

// 4. Boundary: zero safety stock
test("Boundary: zero safety stock", () => {
    const result = calculate(3650, 25, 5, 10, 0);

    assertClose(result.ROP, 100);
});

// 5. EOQ result
test("EOQ is calculated correctly", () => {
    const result = calculate(1000, 20, 5, 5, 0);

    assertClose(result.EOQ, Math.sqrt(8000));
});

// 6. Orders per year result
test("Orders per year is calculated correctly", () => {
    const result = calculate(1000, 20, 5, 5, 0);

    assertClose(result.ordersPerYear, 1000 / Math.sqrt(8000));
});

// 7. Reorder point result
test("Reorder point is calculated correctly", () => {
    const result = calculate(3650, 20, 5, 5, 25);

    assertClose(result.ROP, 75);
});