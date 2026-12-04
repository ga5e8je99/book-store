import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

const shape = (row) => (row ? { ...row.data, updatedAt: new Date(row.updated_at).toISOString() } : {});

export async function GET() {
  try {
    const { rows } = await query('SELECT data, updated_at FROM settings WHERE id = 1');
    return NextResponse.json(
      { status: 'success', data: { settings: shape(rows[0]) } },
      { headers: corsHeaders }
    );
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    delete body.updatedAt;
    const { rows } = await query(
      `INSERT INTO settings (id, data) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET data = settings.data || EXCLUDED.data, updated_at = now()
       RETURNING data, updated_at`,
      [JSON.stringify(body)]
    );
    return NextResponse.json(
      { status: 'success', message: 'Settings updated successfully', data: { settings: shape(rows[0]) } },
      { headers: corsHeaders }
    );
  } catch (err) {
    return NextResponse.json({ status: 'error', message: err.message }, { status: 500, headers: corsHeaders });
  }
}
