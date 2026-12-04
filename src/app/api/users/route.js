import { NextResponse } from 'next/server';
import { query, userFromRow } from '../../../lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const json = (body, status = 200) => NextResponse.json(body, { status, headers: corsHeaders });

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET() {
  try {
    const { rows } = await query('SELECT * FROM users ORDER BY created_at DESC');
    const users = rows.map(userFromRow);
    return json({ status: 'success', results: users.length, data: { users } });
  } catch (err) {
    return json({ status: 'error', message: err.message }, 500);
  }
}

export async function PATCH(request) {
  try {
    const { email, name, phone, address, city } = await request.json();
    if (!email) return json({ status: 'fail', message: 'User email is required' }, 400);

    const sets = [];
    const vals = [];
    const add = (col, v) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
    if (name) add('name', name);
    if (phone !== undefined) add('phone', phone);
    if (address !== undefined) add('address', address);
    if (city !== undefined) add('city', city);
    vals.push(email);
    const { rows } = await query(
      `UPDATE users SET ${sets.concat('updated_at = now()').join(', ')} WHERE lower(email) = lower($${vals.length}) RETURNING *`,
      vals
    );
    if (rows.length === 0) return json({ status: 'fail', message: 'User not found' }, 404);
    return json({ status: 'success', message: 'Profile updated successfully', data: { user: userFromRow(rows[0]) } });
  } catch (err) {
    return json({ status: 'error', message: err.message }, 500);
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');
    let email = searchParams.get('email');
    let ids = searchParams.get('ids')?.split(',').filter(Boolean);
    const body = await request.json().catch(() => ({}));
    if (body.id) id = body.id;
    if (body.email) email = body.email;
    if (Array.isArray(body.ids)) ids = body.ids;

    if (!id && !email && (!ids || ids.length === 0)) {
      return json({ status: 'fail', message: 'User ID, Email, or IDs array is required for deletion' }, 400);
    }
    if (ids && ids.length > 0) {
      const r = await query('DELETE FROM users WHERE id = ANY($1::text[]) OR email = ANY($1::text[])', [ids]);
      return json({ status: 'success', message: `Deleted ${r.rowCount} users successfully` });
    }
    const r = await query(
      'DELETE FROM users WHERE ($1::text IS NOT NULL AND id = $1) OR ($2::text IS NOT NULL AND lower(email) = lower($2))',
      [id, email]
    );
    if (r.rowCount === 0) return json({ status: 'fail', message: 'User account not found' }, 404);
    return json({ status: 'success', message: 'User deleted successfully' });
  } catch (err) {
    return json({ status: 'error', message: err.message }, 500);
  }
}
