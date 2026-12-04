import { NextResponse } from 'next/server';
import { query, bookFromRow } from '../../../lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const fail = (status, message, kind = 'fail') =>
  NextResponse.json({ status: kind, message }, { status, headers: corsHeaders });

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search')?.toLowerCase() || null;
    const { rows } = await query(
      `SELECT * FROM books
       WHERE ($1::text IS NULL OR $1 = 'All' OR lower(category) = lower($1))
         AND ($2::text IS NULL OR lower(title) LIKE '%' || $2 || '%' OR lower(author) LIKE '%' || $2 || '%' OR lower(category) LIKE '%' || $2 || '%')
       ORDER BY created_at DESC, title ASC`,
      [category, search]
    );
    const books = rows.map(bookFromRow);
    return NextResponse.json(
      { status: 'success', results: books.length, data: { books } },
      { headers: corsHeaders }
    );
  } catch (err) {
    return fail(500, err.message, 'error');
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { title, author, category, price, image, description, badge, stock } = body;
    if (!title || !price) return fail(400, 'Title and Price are required');

    const { rows } = await query(
      `INSERT INTO books (id,title,author,category,price,rating,badge,stock,image,description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        'bk_' + Date.now(),
        title,
        author || 'Unknown author',
        category || 'General',
        Number(price),
        body.rating !== undefined && body.rating !== '' ? Number(body.rating) : null,
        badge || null,
        Number(stock) || 0,
        image || '/image/30.png',
        description || '',
      ]
    );
    return NextResponse.json(
      { status: 'success', message: 'Book created successfully', data: { book: bookFromRow(rows[0]) } },
      { status: 201, headers: corsHeaders }
    );
  } catch (err) {
    return fail(500, err.message, 'error');
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const { id } = body;
    if (!id) return fail(400, 'Book ID is required for updating');

    const map = {
      title: 'title', author: 'author', category: 'category', price: 'price', rating: 'rating',
      badge: 'badge', stock: 'stock', image: 'image', description: 'description',
    };
    const sets = [];
    const vals = [];
    for (const [key, col] of Object.entries(map)) {
      if (body[key] === undefined) continue;
      vals.push(['price', 'stock', 'rating'].includes(key) ? Number(body[key]) : body[key]);
      sets.push(`${col} = $${vals.length}`);
    }
    vals.push(id);
    const { rows } = await query(
      `UPDATE books SET ${sets.concat('updated_at = now()').join(', ')} WHERE id = $${vals.length} RETURNING *`,
      vals
    );
    if (rows.length === 0) return fail(404, 'Book not found');
    return NextResponse.json(
      { status: 'success', message: 'Book updated successfully', data: { book: bookFromRow(rows[0]) } },
      { headers: corsHeaders }
    );
  } catch (err) {
    return fail(500, err.message, 'error');
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');
    let ids = searchParams.get('ids')?.split(',').filter(Boolean);
    const body = await request.json().catch(() => ({}));
    if (body.id) id = body.id;
    if (Array.isArray(body.ids)) ids = body.ids;

    if (!id && (!ids || ids.length === 0)) return fail(400, 'Book ID or IDs are required for deletion');

    if (ids && ids.length > 0) {
      const r = await query('DELETE FROM books WHERE id = ANY($1::text[])', [ids]);
      return NextResponse.json(
        { status: 'success', message: `Deleted ${r.rowCount} books successfully` },
        { headers: corsHeaders }
      );
    }
    const r = await query('DELETE FROM books WHERE id = $1', [id]);
    if (r.rowCount === 0) return fail(404, 'Book not found');
    return NextResponse.json(
      { status: 'success', message: 'Book deleted successfully' },
      { headers: corsHeaders }
    );
  } catch (err) {
    return fail(500, err.message, 'error');
  }
}
