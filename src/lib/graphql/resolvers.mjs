import { query, bookFromRow, orderFromRow, userFromRow } from '../db.js';

// Same filters as GET /api/books, plus LIMIT/OFFSET so a GraphQL client can page.
const bookFilter = `
  WHERE ($1::text IS NULL OR $1 = 'All' OR lower(category) = lower($1))
    AND ($2::text IS NULL OR lower(title) LIKE '%' || $2 || '%'
         OR lower(author) LIKE '%' || $2 || '%'
         OR lower(category) LIKE '%' || $2 || '%')`;

const clampLimit = (n, fallback = 20) => {
  const v = Number.isInteger(n) ? n : fallback;
  return Math.min(Math.max(v, 1), 100);
};

// Only a masked label is stored, exactly like the REST payment route.
const cardLabelFor = (paymentMethod, cardNumber) => {
  if (paymentMethod === 'cod') return 'Cash on Delivery (COD)';
  if (paymentMethod === 'paypal') return 'PayPal Express';
  const last4 = String(cardNumber || '').replace(/\D/g, '').slice(-4);
  return last4 ? '****-****-****-' + last4 : 'Card';
};

export const resolvers = {
  Query: {
    books: async (_root, { category, search, limit, offset }) => {
      const { rows } = await query(
        `SELECT * FROM books ${bookFilter}
         ORDER BY created_at DESC, title ASC
         LIMIT $3 OFFSET $4`,
        [category ?? null, search ? search.toLowerCase() : null, clampLimit(limit), Math.max(offset ?? 0, 0)]
      );
      return rows.map(bookFromRow);
    },

    book: async (_root, { id }) => {
      const { rows } = await query('SELECT * FROM books WHERE id = $1', [id]);
      return rows[0] ? bookFromRow(rows[0]) : null;
    },

    orders: async (_root, { email, orderId, limit }) => {
      const { rows } = await query(
        `SELECT * FROM orders
         WHERE ($1::text IS NULL OR lower(customer_email) = $1 OR lower(customer_name) = $1)
           AND ($2::text IS NULL OR lower(order_ref) LIKE '%' || $2 || '%' OR lower(id) LIKE '%' || $2 || '%')
         ORDER BY created_at DESC
         LIMIT $3`,
        [email ? email.toLowerCase().trim() : null, orderId ? orderId.toLowerCase().trim() : null, clampLimit(limit)]
      );
      return rows.map(orderFromRow);
    },

    order: async (_root, { id }) => {
      const { rows } = await query('SELECT * FROM orders WHERE id = $1 OR order_ref = $1', [id]);
      return rows[0] ? orderFromRow(rows[0]) : null;
    },

    users: async (_root, { limit }) => {
      const { rows } = await query(
        'SELECT * FROM users ORDER BY created_at DESC LIMIT $1',
        [clampLimit(limit)]
      );
      return rows.map(userFromRow);
    },

    settings: async () => {
      const { rows } = await query('SELECT data FROM settings WHERE id = 1');
      const data = rows[0]?.data || {};
      return Object.entries(data).map(([key, value]) => ({
        key,
        value: typeof value === 'object' ? JSON.stringify(value) : String(value),
      }));
    },

    catalogSummary: async () => {
      const totals = await query(
        `SELECT count(*)::int AS titles,
                coalesce(sum(stock), 0)::int AS stock,
                coalesce(round(avg(price), 2), 0)::float AS average_price
         FROM books`
      );
      const money = await query(
        `SELECT count(*)::int AS orders, coalesce(sum(amount), 0)::float AS revenue FROM orders`
      );
      const byCategory = await query(
        `SELECT category, count(*)::int AS titles, coalesce(sum(stock), 0)::int AS stock
         FROM books GROUP BY category ORDER BY titles DESC, category ASC`
      );
      const t = totals.rows[0];
      return {
        titles: t.titles,
        stock: t.stock,
        averagePrice: t.average_price,
        orders: money.rows[0].orders,
        revenue: money.rows[0].revenue,
        categories: byCategory.rows,
      };
    },
  },

  Mutation: {
    // The order total is computed from the prices in the database. A client can
    // send any amount it likes; the mutation only reads bookId and quantity.
    placeOrder: async (_root, { input }) => {
      const errors = [];
      const lines = Array.isArray(input.items) ? input.items : [];
      if (lines.length === 0) errors.push({ field: 'items', message: 'An order needs at least one line' });

      const wanted = [];
      for (const [i, line] of lines.entries()) {
        const quantity = Number(line.quantity) || 0;
        if (quantity < 1) {
          errors.push({ field: `items[${i}].quantity`, message: 'Quantity must be at least 1' });
          continue;
        }
        wanted.push({ bookId: line.bookId, quantity });
      }

      const items = [];
      if (wanted.length > 0) {
        const ids = wanted.map((w) => w.bookId);
        const { rows } = await query(
          'SELECT id, title, price, stock, image FROM books WHERE id = ANY($1::text[])',
          [ids]
        );
        const byId = new Map(rows.map((r) => [r.id, r]));
        for (const w of wanted) {
          const book = byId.get(w.bookId);
          if (!book) {
            errors.push({ field: 'items', message: `No book with id ${w.bookId}` });
            continue;
          }
          if (book.stock < w.quantity) {
            errors.push({ field: 'items', message: `Only ${book.stock} left of ${book.title}` });
            continue;
          }
          items.push({
            bookId: book.id,
            title: book.title,
            price: Number(book.price),
            quantity: w.quantity,
            image: book.image,
          });
        }
      }

      if (!input.customerEmail || !input.customerEmail.includes('@')) {
        errors.push({ field: 'customerEmail', message: 'A valid email is required' });
      }
      if (errors.length > 0) return { order: null, errors };

      const amount = Math.round(items.reduce((sum, it) => sum + it.price * it.quantity, 0) * 100) / 100;
      const itemsCount = items.reduce((sum, it) => sum + it.quantity, 0);
      const orderRef = 'ORD-' + Math.floor(100000 + Math.random() * 900000);

      const { rows } = await query(
        `INSERT INTO orders (id,order_ref,customer_name,customer_email,phone,address,city,items,items_count,amount,payment_method,card_label)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12) RETURNING *`,
        [
          'ord_' + Date.now(), orderRef,
          input.customerName, input.customerEmail,
          input.phone || '', input.address || '', input.city || '',
          JSON.stringify(items), itemsCount, amount,
          input.paymentMethod || 'card',
          cardLabelFor(input.paymentMethod || 'card', input.cardNumber),
        ]
      );
      return { order: orderFromRow(rows[0]), errors: [] };
    },

    updateOrderStatus: async (_root, { id, status }) => {
      const { rows } = await query(
        'UPDATE orders SET status = $2, updated_at = now() WHERE id = $1 OR order_ref = $1 RETURNING *',
        [id, status]
      );
      return rows[0] ? orderFromRow(rows[0]) : null;
    },
  },

  // The row mappers in db.js already return the field names the schema uses,
  // so these only fill in the two nested shapes.
  Order: {
    // db.js keeps the masked card label under cardNumber, which is what the REST
    // payload has always called it. The schema names it cardLabel.
    cardLabel: (order) => order.cardNumber ?? null,
    shippingAddress: (order) => order.shippingAddress || { address: '', city: '' },
    items: (order) => (Array.isArray(order.items) ? order.items : []),
  },
};
