// Creates the tables and, if the books table is empty, loads data/books.json.
// Usage: DATABASE_URL=postgres://... npm run db:setup
import fs from 'fs';
import path from 'path';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}
const local = /localhost|127\.0\.0\.1/.test(url);
const client = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(fs.readFileSync(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8'));
  const { rows } = await client.query('SELECT count(*)::int AS n FROM books');
  if (rows[0].n === 0) {
    const books = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'books.json'), 'utf8'));
    for (const b of books) {
      await client.query(
        `INSERT INTO books (id,title,author,category,price,rating,badge,stock,image,description,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [b.id, b.title, b.author, b.category, b.price, b.rating ?? null, b.badge ?? null,
         b.stock ?? 0, b.image ?? null, b.description ?? null, b.updatedAt ?? null]
      );
    }
    console.log(`Seeded ${books.length} books`);
  } else {
    console.log(`books already has ${rows[0].n} rows, seed skipped`);
  }
  const s = await client.query('SELECT 1 FROM settings WHERE id = 1');
  if (s.rowCount === 0) {
    const settings = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'settings.json'), 'utf8'));
    delete settings.updatedAt;
    // Promo usage counters in the old file were hand-typed, not measured. Start them at 0.
    if (Array.isArray(settings.promoCodes)) settings.promoCodes = settings.promoCodes.map((p) => ({ ...p, usageCount: 0 }));
    await client.query('INSERT INTO settings (id, data) VALUES (1, $1)', [settings]);
    console.log('Seeded settings');
  }
} finally {
  await client.end();
}
