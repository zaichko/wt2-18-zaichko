function calculate(d, s, h, l, ss) {
    if (d <= 0 || s <= 0 || h <= 0 || l < 0 || ss < 0) {
        throw new Error("Invalid input values");
    }

    const EOQ = Math.sqrt((2 * d * s) / h);
    const ordersPerYear = d / EOQ;
    const ROP = (d / 365) * l + ss;

    return { EOQ, ordersPerYear, ROP };
}

module.exports = { calculate };