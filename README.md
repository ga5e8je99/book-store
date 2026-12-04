# BookStore

A demo online bookstore built with Next.js and React. It is a practice project, not a production shop.

## What it does (checked against the code)

- **Catalog:** 36 books from `data/books.json`, shown on the home, new releases, bestsellers, science and story pages. Books have a title, author, category, price, rating, stock and image.
- **Cart:** add books, change quantities, quick-view modal. The cart is kept in the browser (`localStorage`).
- **Promo code:** the cart accepts the code `BOOK20` for a 20% discount (hard-coded in `CartContext.jsx`).
- **Accounts:** sign up and log in through the Next.js API routes. Passwords are hashed with bcryptjs and a JWT is set in a cookie. Users are stored in `data/users.json`.
- **Checkout:** the payment page creates an order record in `data/payments.json` with the customer name, email, phone, address, items and total. The card number is stored masked (last four digits only). Card, cash on delivery and PayPal are options on the form, but **no real payment is processed**.
- **Profile page:** look up orders by order ID or email and update profile data.
- **API routes** (`src/app/api`): `books` (list with `category` and `search` filters, add, update, delete), `orders` (list, change status, delete), `payment`, `users`, `settings`, `auth/login`, `auth/signup`. All of them read and write the JSON files in `data/`.

## Second server (Express + MongoDB)

`server.js` and `app.js` start a separate Express server (`npm run server`) with `/api/signup`, `/api/login`, `/api/logout` and `/api/payments`. It uses two Mongoose models, `User` and `Payment` (`models/`). It connects to MongoDB only when the `DB` environment variable is set. The Next.js pages do not call this server. They use the API routes above.

## Limits, said plainly

- No automated tests. Nothing here has been load tested or security tested.
- The API routes have no authorization checks. Anyone who can reach the app can list, change or delete books, orders and users through them. Do not use this as it is for real customers.
- Data lives in JSON files. On a host with a read-only or temporary file system (for example Vercel) writes do not persist.
- No reviews or ratings feature. The home page hero shows fixed marketing numbers (readers, reviews). They are text in the code, not computed from data.
- No pagination, no sorting options and no ISBN search.
- The files in `data/` should hold test data only. Do not store real customer data in them.

## Run it locally

Requirements: Node.js 18 or newer.

```bash
git clone https://github.com/ga5e8je99/book-store.git
cd book-store
npm install
cp .env.example .env   # then set your own values
npm run dev            # Next.js app on http://localhost:3000
npm run server         # optional: Express server (needs DB in .env)
```

Environment variables are listed in `.env.example`: `PORT`, `NODE_ENV`, `DB` (MongoDB connection string, Express server only), `JWT_SECRET`, `JWT_EXPIRE_IN`, `JWT_COOKIE_EXPIRE_IN`. In production the login and signup routes fail if `JWT_SECRET` is not set. Never commit a real `.env`.

## Tech

Next.js 16, React 19, bcryptjs, jsonwebtoken, Express 4, Mongoose 8.

## License

No license file is included in this repository yet.
