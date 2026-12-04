import { SCHEMA_SQL } from './schema.mjs';

// Creates the tables and, only on a database that was never initialised
// (no settings row), loads the seed books and settings in one transaction.
// Deleting every book later does not bring the seed back.
export async function setupDatabase(client, books, settings) {
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock(727001)');
    await client.query(SCHEMA_SQL);
    const done = await client.query('SELECT 1 FROM settings WHERE id = 1');
    if (done.rowCount > 0) {
      await client.query('COMMIT');
      return { seeded: false };
    }
    for (const b of books) {
      await client.query(
        `INSERT INTO books (id,title,author,category,price,rating,badge,stock,image,description,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [b.id, b.title, b.author, b.category, b.price, b.rating ?? null, b.badge ?? null,
         b.stock ?? 0, b.image ?? null, b.description ?? null, b.updatedAt ?? null]
      );
    }
    const s = { ...settings };
    delete s.updatedAt;
    // The old file's promo usage counters were typed by hand, not measured. Start at 0.
    if (Array.isArray(s.promoCodes)) s.promoCodes = s.promoCodes.map((p) => ({ ...p, usageCount: 0 }));
    await client.query('INSERT INTO settings (id, data) VALUES (1, $1)', [s]);
    await client.query('COMMIT');
    return { seeded: true, books: books.length };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  }
}
