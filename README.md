# A2: Warehouse product inventory (variant 18)

Express 5 and EJS. Requires Node 20 or newer. The only runtime packages are
`express` and `ejs`; `supertest` is a development dependency for the tests.

## Run

```bash
npm install
npm start        # http://localhost:3000 (set PORT to change)
npm run dev
npm test
```

Data is stored in `data/products.json` (set `DATA_FILE` to use another file).

## Routes

| Method | Path | Purpose | Status codes |
|---|---|---|---|
| GET | `/` | Home | 200 |
| GET | `/products` | List with search, filter, sort, pagination | 200, 400 |
| GET | `/products/new` | Empty form | 200 |
| POST | `/products` | Create | 303, 400, 409 |
| GET | `/products/:id` | Details | 200, 404 |
| GET | `/products/:id/edit` | Filled form | 200, 404 |
| POST | `/products/:id` | Update | 303, 400, 404, 409 |
| POST | `/products/:id/delete` | Delete (after `confirm()`) | 303, 404 |
| GET | `/calculator` | Reorder point and EOQ | 200, 400 |
| GET | `/about` | Name, student ID, variant, domain | 200 |
| GET | `/api/products` | JSON list, same `q`, `unit`, `sort`, `order` | 200, 400 |
| GET | `/api/products/:id` | JSON object | 200, 404 |
| GET | `/api/calculate` | JSON calculator result | 200, 400 |

List parameters: `q` (name or SKU, case-insensitive), `unit` (`pcs`, `box`, `kg`, `l`, `m`),
`sort` (`name`, `sku`, `price`, `quantity`), `order` (`asc`, `desc`).
The HTML list also accepts `page` and `limit` (1 to 100, default 10).

## Product

| Field | Rule |
|---|---|
| `sku` | required, pattern `ABC-1234`, unique |
| `name` | required, 2 to 200 characters |
| `unit` | required, one of `pcs`, `box`, `kg`, `l`, `m` |
| `price` | required, 0.01 to 1,000,000 |
| `quantity` | required, 0 to 1,000,000 |
| `minStock` | required, 0 to 1,000,000 |

`id`, `createdAt` and `updatedAt` are set by the server.

## Business rule

**SKU is unique.** Creating a product, or changing one, to an SKU that another
product uses gives **409 Conflict** and shows the form again. The check is in
`services/products.service.js` and runs in the same queued read-and-write as the
save, so simultaneous requests cannot create duplicates.

The list also marks a product "Low" when `quantity < minStock`.

## Middleware order

`parsers and static → logger → routes → not found → error handler`

- Parsers come first so that routes and validation can read `req.body`.
- Static files are answered before the logger, so asset requests are not logged.
- The logger is before the routes, so it sees every request that reaches them.
- "Not found" runs only when no route has answered.
- The error handler is last because errors are passed forward to it.

A consequence of this order: a body rejected by the parser (over 10 KB, 413)
goes straight to the error handler and is not logged.

## Escaping

User data is printed only with `<%= %>`. A product named
`<script>alert(1)</script>` appears as text and no alert opens (also covered by
`tests/api.test.js`):

![Escaped script tag](docs/xss-escaped.png)

## Screenshots

![List](docs/list-desktop.png)
![List on a phone](docs/list-phone.png)
![Form errors](docs/form-errors.png)
![Calculator on a phone](docs/calculator-phone.png)
