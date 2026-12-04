import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { query, userFromRow } from '../../../../lib/db';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET is not set');
  return 'dev-only-jwt-secret-change-me';
}


export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';


const createToken = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 3 * 24 * 60 * 60 })
  ).toString('base64url');
  const secret = getJwtSecret();
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
};

export async function POST(request) {
  try {
    const { name, email, password } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { status: 'fail', success: false, message: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    const existing = await query('SELECT 1 FROM users WHERE lower(email) = lower($1)', [email]);
    if (existing.rowCount > 0) {
      return NextResponse.json(
        { status: 'fail', success: false, message: 'Email is already registered' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const inserted = await query(
      'INSERT INTO users (id, name, email, password_hash) VALUES ($1,$2,$3,$4) RETURNING *',
      ['usr_' + Date.now(), name, email, hashedPassword]
    );
    const newUser = inserted.rows[0];

    const token = createToken({ id: newUser.id });

    const safeUser = userFromRow(newUser);

    const response = NextResponse.json(
      {
        status: 'success',
        success: true,
        token,
        data: { result: safeUser }
      },
      { status: 201 }
    );

    response.cookies.set('jwt', token, {
      httpOnly: true,
      maxAge: 3 * 24 * 60 * 60,
      path: '/'
    });

    return response;
  } catch (err) {
    console.error('Signup error:', err);
    return NextResponse.json(
      { status: 'error', success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

