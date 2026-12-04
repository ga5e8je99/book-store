import { NextResponse } from 'next/server';
import { query, orderFromRow } from '../../../lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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
    return json({ status: 'success', count: rows.length, data: { orders: rows.map(orderFromRow) } });
  } catch (err) {
    return json({ status: 'error', message: err.message }, 500);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      cardNumber, cardName, customerName, customerEmail, email, phone, address, city, items,
      paymentMethod = 'card',
    } = body;

    const amount = Number(body.amount || body.price || 0);
    const orderRef = body.orderId || 'ORD-' + Math.floor(100000 + Math.random() * 900000);

    // Only a masked label is stored. The full card number is never saved.
    let cardLabel;
    if (paymentMethod === 'card') {
      const last4 = String(cardNumber || '').replace(/\D/g, '').slice(-4);
      cardLabel = last4 ? '****-****-****-' + last4 : 'Card';
    } else if (paymentMethod === 'cod') {
      cardLabel = 'Cash on Delivery (COD)';
    } else {
      cardLabel = 'PayPal Express';
    }

    const list = Array.isArray(items) ? items : [];
    const itemsCount = list.length
      ? list.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0)
      : Number(body.itemsCount) || 1;

    const { rows } = await query(
      `INSERT INTO orders (id,order_ref,customer_name,customer_email,phone,address,city,items,items_count,amount,payment_method,card_label)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12) RETURNING *`,
      [
        'ord_' + Date.now(), orderRef,
        customerName || cardName || 'Customer', customerEmail || email || '',
        phone || '', address || '', city || '',
        JSON.stringify(list), itemsCount, amount, paymentMethod, cardLabel,
      ]
    );
    const order = orderFromRow(rows[0]);
    return json(
      {
        status: 'success',
        success: true,
        message: paymentMethod === 'cod' ? 'Cash on delivery order placed successfully' : 'Order recorded successfully',
        data: { result: order, order },
      }
    );
  } catch (err) {
    console.error('Payment error:', err);
    return json({ status: 'error', success: false, message: 'Internal server error' }, 500);
  }
}
