![Project cover](assets/cover.png)

# BookStore

A demo online bookstore built with Next.js and React. It is a practice project, not a production shop.

## What it does (checked against the code)

- **Catalog:** Books are rows in PostgreSQL (table `books`), loaded by the pages through `/api/books`. `data/books.json` is only the seed file (36 books). They are shown on the home, new releases, bestsellers, science and story pages. Books have a title, author, category, price, rating, stock and image.
- **Cart:** add books, change quantities, quick-view modal. The cart is kept in the browser (`localStorage`).
- **Promo code:** the cart accepts the code `BOOK20` for a 20% discount (hard-coded in `CartContext.jsx`).
- **Accounts:** sign up and log in through the Next.js API routes. Passwords are hashed with bcryptjs and a JWT is set in a cookie. Users are stored in the `users` table.
- **Checkout:** the payment page creates a row in the `orders` table with the customer name, email, phone, address, items and total. The card number is stored masked (last four digits only). Card, cash on delivery and PayPal are options on the form, but **no real payment is processed**.
- **Profile page:** look up orders by order ID or email and update profile data.
- **API routes** (`src/app/api`): `books` (list with `category` and `search` filters, add, update, delete), `orders` (list, change status, delete), `payment`, `users`, `settings`, `auth/login`, `auth/signup`. All of them read and write PostgreSQL through `pg` (`src/lib/db.js`). The schema is in `src/lib/schema.mjs`.

## Second server (Express + MongoDB)

`server.js` and `app.js` start a separate Express server (`npm run server`) with `/api/signup`, `/api/login`, `/api/logout` and `/api/payments`. It uses two Mongoose models, `User` and `Payment` (`models/`). It connects to MongoDB only when the `DB` environment variable is set. The Next.js pages do not call this server. They use the API routes above.

## Limits, said plainly

- No automated tests. Nothing here has been load tested or security tested.
- **The API has no authentication or authorization.** Anyone who knows the URL can read the list of users and orders (names, emails, addresses) and add, change or delete books, orders and users, including from the admin dashboard, which has no login either. This is a demo. Do not enter real personal data, and do not use it for real customers until auth is added.
- Needs a PostgreSQL database (`DATABASE_URL`). Tables are created, and the 36 seed books loaded once, on the first request to an empty database (or with `npm run db:setup`). It was tested against a local Postgres-compatible engine and the API routes were exercised with real requests. It has not been run against a hosted Postgres yet.
- No reviews or ratings feature. The home page hero shows fixed marketing numbers (readers, reviews). They are text in the code, not computed from data.
- No pagination, no sorting options and no ISBN search.
- Seed data is demo data (including the placeholder author text on some books). Do not store real customer data until the routes have authorization.

## Run it locally

Requirements: Node.js 18 or newer.

```bash
git clone https://github.com/ga5e8je99/book-store.git
cd book-store
npm install
cp .env.example .env   # then set DATABASE_URL and JWT_SECRET
npm run db:setup       # creates tables, seeds the 36 books
npm run dev            # Next.js app on http://localhost:3000
npm run server         # optional: Express server (needs DB in .env)
```

Environment variables are listed in `.env.example`: `DATABASE_URL` (PostgreSQL, required), `PORT`, `NODE_ENV`, `DB` (MongoDB connection string, Express server only), `JWT_SECRET`, `JWT_EXPIRE_IN`, `JWT_COOKIE_EXPIRE_IN`. In production the login and signup routes fail if `JWT_SECRET` is not set. Never commit a real `.env`.

## GraphQL API

`/api/graphql` is a second way into the same PostgreSQL tables. It is a schema
and a set of resolvers, not a wrapper over the REST routes: the queries run
their own SQL through `src/lib/db.js`.

- `src/lib/graphql/typeDefs.mjs` - the schema (Book, User, Order, CatalogSummary, the inputs)
- `src/lib/graphql/resolvers.mjs` - the resolvers, with the SQL for each field
- `src/lib/graphql/index.mjs` - one executable schema
- `src/app/api/graphql/route.js` - the Next.js route handler (GraphQL Yoga)
- `scripts/graphql-smoke.mjs` - sends a query, a mutation and a bad request to a running server

```bash
npm run dev
open http://localhost:3000/api/graphql     # GraphiQL, the in-browser IDE
node scripts/graphql-smoke.mjs             # or run the checks from a terminal
```

Two things it does that the REST routes do not:

- `catalogSummary` returns the catalog totals, the order totals and the
  per-category counts in one request, computed by three SQL aggregates instead
  of counted in JavaScript on the client.
- `placeOrder` computes the total from the book prices in the database. The
  client sends book ids and quantities; it cannot name its own price. An
  unknown book or a quantity over stock comes back as an `errors` entry, not a
  crash and not a half-written order.

```graphql
{
  catalogSummary { titles stock averagePrice orders revenue categories { category titles } }
  books(category: "Science", limit: 3) { id title price stock }
}
```

```graphql
mutation {
  placeOrder(input: {
    customerName: "Test", customerEmail: "test@example.com"
    items: [{ bookId: "bk_1", quantity: 2 }]
  }) { order { orderId amount status } errors { field message } }
}
```

The REST routes are untouched; the cart and checkout pages still use them.

## Tech

Next.js 16, React 19, bcryptjs, jsonwebtoken, PostgreSQL (`pg`), Express 4, Mongoose 8.

## License

No license file is included in this repository yet.

## Admin dashboard

`dashboard/` is a separate Next.js app. It reads the store's API, so set `NEXT_PUBLIC_STORE_API_URL` to the store's URL (default `http://localhost:3000`). Every figure (revenue, orders, titles, users, monthly chart, best sellers) is computed from the API data. With no orders it shows zeros. The profit figures from the old version were removed because the data has no cost field. The dashboard has no login of its own.
