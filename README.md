# Warehouse Inventory Calculator

**Variant:** 18 · **Domain:** Warehouse Inventory

The application calculates economic order quantity (EOQ), orders per year, and reorder point (ROP) from demand, costs, lead time, and safety stock.

## Install and run

Requires Node.js 18 or later.

```sh
npm install
npm start
```

Open `http://localhost:3000`. Run the test suite with `npm test`.

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `HOST` | `localhost` | Network interface to bind |

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Calculator form |
| `POST` | `/calculate` | Validate form data, calculate results, and persist the calculation |
| `GET` | `/api/calculate` | Calculate using query parameters; returns JSON |
| `GET` | `/api/history?limit=10` | Return recent calculations as JSON (limit 1–100; default 20) |
| `DELETE` | `/api/history` | Clear the calculation history |
| `GET` | `/about` | Student and assignment details |

All six calculator values are required. Numeric values accept hundredth increments; annual demand, order cost, and holding cost are in `[0.01, 1,000,000,000]`, while lead time and safety stock are in `[0, 1,000,000,000]`. The calculation date must be between `2000-01-01` and `2099-12-31`. The browser form and server enforce the same constraints.

## Result screenshot

![Desktop result page showing calculation inputs, EOQ results, a readable category, and recent history](docs/result-screenshot.png)

The result page shows the submitted input, calculated values, an order-frequency category with both color and text, and up to 10 recent entries read from `data/history.json`.

## Decisions

The calculator uses the standard EOQ and reorder-point formulas, with server-side validation retained as the authority for browser and direct API requests. Numeric inputs use hundredth increments and bounded values so the browser and server can enforce identical limits. The result category is based on orders per year and includes a text label so it remains understandable without color. Calculations are stored in a local JSON file and the latest 10 are shown directly on each result page.
