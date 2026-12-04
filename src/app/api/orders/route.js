import { NextResponse } from 'next/server';
import { query, orderFromRow } from '../../../lib/db';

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

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email')?.toLowerCase().trim() || null;
    const orderId = searchParams.get('orderId')?.toLowerCase().trim() || null;
    const { rows } = await query(
      `SELECT * FROM orders
       WHERE ($1::text IS NULL OR lower(customer_email) = $1 OR lower(customer_name) = $1)
         AND ($2::text IS NULL OR lower(order_ref) LIKE '%' || $2 || '%' OR lower(id) LIKE '%' || $2 || '%')
       ORDER BY created_at DESC`,
      [email, orderId]
    );
    const orders = rows.map(orderFromRow);
    return json({ status: 'success', results: orders.length, data: { orders } });
  } catch (err) {
    return json({ status: 'error', message: err.message }, 500);
  }
}

export async function PATCH(request) {
  try {
    const { id, status } = await request.json();
    if (!id || !status) return json({ status: 'fail', message: 'Order ID and new status are required' }, 400);
    const { rows } = await query(
      'UPDATE orders SET status = $2, updated_at = now() WHERE id = $1 OR order_ref = $1 RETURNING *',
      [id, status]
    );
    if (rows.length === 0) return json({ status: 'fail', message: 'Order not found' }, 404);
    return json({ status: 'success', message: 'Order status updated', data: { order: orderFromRow(rows[0]) } });
  } catch (err) {
    return json({ status: 'error', message: err.message }, 500);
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

    if (!id && (!ids || ids.length === 0)) {
      return json({ status: 'fail', message: 'Order ID or IDs are required for deletion' }, 400);
    }
    if (ids && ids.length > 0) {
      const r = await query('DELETE FROM orders WHERE id = ANY($1::text[]) OR order_ref = ANY($1::text[])', [ids]);
      return json({ status: 'success', message: `Deleted ${r.rowCount} orders successfully` });
    }
    const r = await query('DELETE FROM orders WHERE id = $1 OR order_ref = $1', [id]);
    if (r.rowCount === 0) return json({ status: 'fail', message: 'Order not found' }, 404);
    return json({ status: 'success', message: 'Order deleted successfully' });
  } catch (err) {
    return json({ status: 'error', message: err.message }, 500);
  }
}
