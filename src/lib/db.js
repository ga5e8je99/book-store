import { Pool } from 'pg';
import { setupDatabase } from './setup.mjs';
import seedBooks from '../../data/books.json';
import seedSettings from '../../data/settings.json';

// One pool per server instance. On Vercel, set DATABASE_URL (a pooled
// connection string is best for serverless).
let pool;

export function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set');
  }
  if (!pool) {
    const local = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL);
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.PG_POOL_MAX) || 5,
      ssl: local || process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false },
    });
  }
  return pool;
}

// First query on a fresh database creates the tables and loads the seed once.
let ready;
async function ensureReady() {
  if (!ready) {
    ready = (async () => {
      const client = await getPool().connect();
      try {
        await setupDatabase(client, seedBooks, seedSettings);
      } finally {
        client.release();
      }
    })().catch((e) => {
      ready = undefined;
      throw e;
    });
  }
  return ready;
}

export const query = async (text, params) => {
  await ensureReady();
  return getPool().query(text, params);
};

const iso = (d) => (d ? new Date(d).toISOString() : undefined);

export const bookFromRow = (r) => ({
  id: r.id,
  title: r.title,
  author: r.author,
  category: r.category,
  price: Number(r.price),
  rating: r.rating === null ? null : Number(r.rating),
  badge: r.badge,
  stock: r.stock,
  image: r.image,
  description: r.description,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

export const userFromRow = (r) => ({
  _id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone || '',
  address: r.address || '',
  city: r.city || '',
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

export const orderFromRow = (r) => ({
  _id: r.id,
  orderId: r.order_ref,
  cardNumber: r.card_label,
  cardName: r.customer_name,
  customerName: r.customer_name,
  customerEmail: r.customer_email,
  phone: r.phone || '',
  shippingAddress: { address: r.address || '', city: r.city || '' },
  items: r.items,
  itemsCount: r.items_count,
  amount: Number(r.amount),
  paymentMethod: r.payment_method,
  status: r.status,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});
