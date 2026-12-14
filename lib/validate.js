function validateCalculator(body) {
    const errors = {};
    const fields = [
        ["annualDemand", "Annual demand", 0, false],
        ["orderCost", "Order cost", 0, false],
        ["holdingCost", "Holding cost", 0, false],
        ["leadTime", "Lead time", 0, true],
        ["safetyStock", "Safety stock", 0, true]
    ];

    const values = {};

    for (const [field, label, min, allowZero] of fields) {
        const raw = body[field];

        if (raw === undefined || raw === null ||
            (typeof raw === "string" && raw.trim() === "")) {
            errors[field] = `${label} is required`;
            continue;
        }

        if (typeof raw !== "number" && typeof raw !== "string") {
            errors[field] = `${label} must be a number`;
            continue;
        }

        const value = Number(raw);

        if (!Number.isFinite(value)) {
            errors[field] = `${label} must be a valid number`;
        } else if (allowZero ? value < min : value <= min) {
            errors[field] = allowZero
                ? `${label} must be at least 0`
                : `${label} must be greater than 0`;
        } else {
            values[field] = value;
        }
    }

    return { errors, values };
}

module.exports = { validateCalculator };