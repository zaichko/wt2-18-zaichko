const http = require("node:http");
const { readFile } = require("node:fs/promises");
const path = require("node:path");
const { calculate } = require("./lib/calculator");
const { readBody, sendHtml, sendJson, getContentType } = require("./lib/http-utils");
const { saveCalculation, getLastCalculations, clearHistory } = require("./lib/storage");
const { calculatorFields, validateCalculator } = require("./lib/validate");
const studentName = "Zaichko Yekaterina";
const studentId = "252969";

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function renderForm(values = {}, errors = {}) {
    const today = new Date().toISOString().slice(0, 10);
    const errorSummary = Object.values(errors).length
        ? `<section class="errors" role="alert"><h2>Please correct these errors</h2><ul>${Object.values(errors)
            .map((message) => `<li>${escapeHtml(message)}</li>`).join("")}</ul></section>`
        : "";
    const inputs = calculatorFields.map((field) => {
        const type = field.type || "number";
        const value = values[field.name] ?? (field.type === "date" ? today : "");
        const min = field.min === undefined ? "" : ` min="${field.min}"`;
        const max = field.max === undefined ? "" : ` max="${field.max}"`;
        const step = field.step === undefined ? "" : ` step="${field.step}"`;
        return `
        <div class="form-field">
            <label for="${field.name}">${field.label}</label>
            <input id="${field.name}" name="${field.name}" type="${type}"${min}${max}${step} required
                value="${escapeHtml(value)}">
        </div>`;
    })
        .join("\n");

    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Warehouse Inventory Calculator</title>
    <link rel="stylesheet" href="/style.css">
</head>
<body>
    <main class="page-shell">
        <header class="page-header">
            <p class="eyebrow">Variant 18 · Warehouse inventory</p>
            <h1>Warehouse Inventory Calculator</h1>
            <p>Calculate the economic order quantity (EOQ), orders per year, and reorder point.</p>
        </header>
        ${errorSummary}
        <form class="calculator-form" action="/calculate" method="post">
            ${inputs}
            <button type="submit">Calculate</button>
        </form>
    </main>
    ${renderFooter()}
</body>
</html>`;
}

function getCategory(result) {
    if (result.ordersPerYear < 10) {
        return { label: "Low order frequency", tone: "green" };
    }
    if (result.ordersPerYear <= 25) {
        return { label: "Moderate order frequency", tone: "yellow" };
    }
    return { label: "High order frequency", tone: "red" };
}

function renderFooter() {
    return `<footer class="site-footer">${escapeHtml(studentName)} · Student ID ${escapeHtml(studentId)}</footer>`;
}

function renderHistory(history) {
    if (history.length === 0) {
        return "<p>No saved calculations yet.</p>";
    }

    return `<ol class="history-list">${history.map((entry) => {
        const entryCategory = getCategory(entry.result);
        const entryDate = entry.input.calculationDate || entry.createdAt;
        return `<li class="history-card">
            <h3>${escapeHtml(entryDate)}</h3>
            <p>EOQ: ${Number(entry.result.EOQ).toFixed(2)} · Orders/year: ${Number(entry.result.ordersPerYear).toFixed(2)} · ROP: ${Number(entry.result.ROP).toFixed(2)}</p>
            <p><span class="category category--${entryCategory.tone}">${entryCategory.label}</span></p>
        </li>`;
    }).join("")}</ol>`;
}

function renderResult(input, result, history) {
    const category = getCategory(result);
    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Calculation result</title>
    <link rel="stylesheet" href="/style.css">
</head>
<body>
    <main class="page-shell">
        <header class="page-header">
            <p class="eyebrow">Your inventory plan</p>
            <h1>Calculation result</h1>
        </header>
        <section class="result-card" aria-labelledby="results-heading">
            <h2 id="results-heading">Results</h2>
            <p class="category category--${category.tone}"><span class="category-label">Category:</span> ${category.label}</p>
            <dl class="result-grid">
                <dt>Economic order quantity (EOQ)</dt><dd>${result.EOQ.toFixed(2)}</dd>
                <dt>Orders per year</dt><dd>${result.ordersPerYear.toFixed(2)}</dd>
                <dt>Reorder point (ROP)</dt><dd>${result.ROP.toFixed(2)}</dd>
            </dl>
        </section>
        <section class="input-card" aria-labelledby="inputs-heading">
            <h2 id="inputs-heading">Input values</h2>
            <dl class="input-list">${calculatorFields.map((field) =>
        `<dt>${field.label}</dt><dd>${escapeHtml(input[field.name])}</dd>`).join("")}</dl>
        </section>
        <nav class="result-links" aria-label="Calculation navigation">
            <a class="button-link" href="/">Calculate again</a>
            <a href="#history">View the last 10 calculations</a>
        </nav>
        <section id="history" class="history-section" aria-labelledby="history-heading">
            <h2 id="history-heading">Last 10 calculations</h2>
            ${renderHistory(history)}
        </section>
    </main>
    ${renderFooter()}
</body>
</html>`;
}

function parseForm(body) {
    return Object.fromEntries(new URLSearchParams(body));
}

function calculateInput(rawInput) {
    const { errors, values } = validateCalculator(rawInput);
    if (Object.keys(errors).length) {
        return { errors, values: rawInput };
    }

    const result = calculate(
        values.annualDemand,
        values.orderCost,
        values.holdingCost,
        values.leadTime,
        values.safetyStock
    );
    return { input: values, result };
}

function sendMethodNotAllowed(res, allow, isApi) {
    res.setHeader("Allow", allow);
    if (isApi) {
        sendJson(res, { error: "MethodNotAllowed" }, 405);
    } else {
        sendHtml(res, "<!doctype html><html lang='en'><body><h1>405 Method Not Allowed</h1></body></html>", 405);
    }
}

async function handleRequest(req, res) {
    const url = new URL(req.url, "http://localhost");
    const method = req.method;
    const pathname = url.pathname;
    const api = pathname.startsWith("/api/");

    if (pathname === "/" && method === "GET") {
        sendHtml(res, renderForm());
        return;
    }
    if (pathname === "/style.css" && method === "GET") {
        const css = await readFile(path.join(__dirname, "public", "style.css"), "utf8");
        res.writeHead(200, { "Content-Type": "text/css" });
        res.end(css);
        return;
    }
    if (pathname === "/calculate" && method === "POST") {
        let body;
        try {
            body = await readBody(req);
        } catch (error) {
            if (error.statusCode === 413) {
                sendHtml(res, "<!doctype html><html lang='en'><body><h1>413 Payload Too Large</h1><p>Request body must not exceed 10 KB.</p></body></html>", 413);
                return;
            }
            throw error;
        }

        const enteredValues = getContentType(req) === "application/x-www-form-urlencoded"
            ? parseForm(body)
            : {};
        const calculation = getContentType(req) === "application/x-www-form-urlencoded"
            ? calculateInput(enteredValues)
            : { errors: { form: "Content-Type must be application/x-www-form-urlencoded" }, values: enteredValues };

        if (calculation.errors) {
            sendHtml(res, renderForm(calculation.values, calculation.errors), 400);
            return;
        }

        await saveCalculation(calculation.input, calculation.result);
        sendHtml(res, renderResult(calculation.input, calculation.result, await getLastCalculations(10)));
        return;
    }
    if (pathname === "/api/calculate" && method === "POST") {
        const calculation = calculateInput(Object.fromEntries(url.searchParams));
        if (calculation.errors) {
            sendJson(res, {
                error: "ValidationError",
                details: calculation.errors
            }, 400);
            return;
        }

        await saveCalculation(calculation.input, calculation.result);
        sendJson(res, {
            input: calculation.input,
            result: calculation.result,
            calculatedAt: new Date().toISOString()
        });
        return;
    }
    if (pathname === "/api/history" && method === "GET") {
        const rawLimit = url.searchParams.get("limit");
        const limit = rawLimit === null ? 20 : Number(rawLimit);
        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            sendJson(res, { error: "ValidationError", details: { limit: "Limit must be an integer from 1 to 100" } }, 400);
            return;
        }

        sendJson(res, await getLastCalculations(limit));
        return;
    }
    if (pathname === "/api/history" && method === "DELETE") {
        await clearHistory();
        res.writeHead(204);
        res.end();
        return;
    }
    if (pathname === "/about" && method === "GET") {
        sendHtml(res, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>About</title><link rel="stylesheet" href="/style.css"></head>
<body><main class="page-shell"><h1>About</h1><dl><dt>Name</dt><dd>${studentName}</dd><dt>Student ID</dt><dd>${studentId}</dd><dt>Variant</dt><dd>18</dd><dt>Domain</dt><dd>Warehouse Inventory</dd></dl><a href="/">Back to calculator</a></main>${renderFooter()}</body>
</html>`);
        return;
    }

    const allowedMethods = {
        "/": "GET",
        "/style.css": "GET",
        "/calculate": "POST",
        "/api/calculate": "POST",
        "/api/history": "GET, DELETE",
        "/about": "GET"
    }[pathname];
    if (allowedMethods) {
        sendMethodNotAllowed(res, allowedMethods, api);
        return;
    }

    if (api) {
        sendJson(res, { error: "NotFound" }, 404);
    } else {
        sendHtml(res, "<!doctype html><html lang='en'><body><h1>404 Not Found</h1></body></html>", 404);
    }
}

const server = http.createServer((req, res) => {
    const startedAt = process.hrtime.bigint();
    const pathname = new URL(req.url, "http://localhost").pathname;
    res.on("finish", () => {
        const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
        console.log(`${new Date().toISOString()} ${req.method} ${pathname} ${res.statusCode} ${elapsedMs.toFixed(1)}ms`);
    });

    handleRequest(req, res).catch((error) => {
        if (!res.headersSent) {
            const isApi = new URL(req.url, "http://localhost").pathname.startsWith("/api/");
            if (isApi) {
                sendJson(res, { error: "InternalServerError" }, 500);
            } else {
                sendHtml(res, "<!doctype html><html lang='en'><body><h1>500 Internal Server Error</h1></body></html>", 500);
            }
        } else {
            res.end();
        }
        console.error(error);
    });
});

if (require.main === module) {
    const port = Number(process.env.PORT) || 3000;
    const host = process.env.HOST || "localhost";
    server.listen(port, host, () => {
        console.log(`Server listening on http://${host}:${port}`);
    });
}

module.exports = { server, handleRequest };
