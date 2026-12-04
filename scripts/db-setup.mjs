// Creates the tables and seeds the 36 books from data/books.json on a fresh database.
// Usage: DATABASE_URL=postgres://... npm run db:setup
// (The app also does this by itself on its first request.)
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import { setupDatabase } from '../src/lib/setup.mjs';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}
const local = /localhost|127\.0\.0\.1/.test(url);
const client = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
await client.connect();
try {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', f), 'utf8'));
  const r = await setupDatabase(client, read('books.json'), read('settings.json'));
  console.log(r.seeded ? `Seeded ${r.books} books and settings` : 'Already initialised, nothing seeded');
} finally {
  await client.end();
}
