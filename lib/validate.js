const calculatorFields = [
    { name: "annualDemand", label: "Annual demand (units)", min: 0.01, max: 1000000000, step: 0.01 },
    { name: "orderCost", label: "Order cost", min: 0.01, max: 1000000000, step: 0.01 },
    { name: "holdingCost", label: "Holding cost per unit per year", min: 0.01, max: 1000000000, step: 0.01 },
    { name: "leadTime", label: "Lead time (days)", min: 0, max: 1000000000, step: 0.01 },
    { name: "safetyStock", label: "Safety stock (units)", min: 0, max: 1000000000, step: 0.01 },
    { name: "calculationDate", label: "Calculation date", type: "date", min: "2000-01-01", max: "2099-12-31" }
];

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateCalculator(body) {
    const errors = {};
    const values = {};

    for (const field of calculatorFields) {
        const raw = body[field.name];

        if (raw === undefined || raw === null ||
            (typeof raw === "string" && raw.trim() === "")) {
            errors[field.name] = `${field.label} is required`;
            continue;
        }

        if (field.type === "date") {
            if (typeof raw !== "string" || !isValidDate(raw)) {
                errors[field.name] = `${field.label} must be a valid date`;
            } else if (raw < field.min || raw > field.max) {
                errors[field.name] = `${field.label} must be between ${field.min} and ${field.max}`;
            } else {
                values[field.name] = raw;
            }
            continue;
        }

        if (typeof raw !== "number" && typeof raw !== "string") {
            errors[field.name] = `${field.label} must be a number`;
            continue;
        }

        const value = Number(raw);
        const stepCount = (value - field.min) / field.step;

        if (!Number.isFinite(value)) {
            errors[field.name] = `${field.label} must be a valid number`;
        } else if (value < field.min || value > field.max) {
            errors[field.name] = `${field.label} must be between ${field.min} and ${field.max}`;
        } else if (Math.abs(stepCount - Math.round(stepCount)) > 1e-8) {
            errors[field.name] = `${field.label} must use increments of ${field.step}`;
        } else {
            values[field.name] = value;
        }
    }

    return { errors, values };
}

module.exports = { calculatorFields, validateCalculator };
