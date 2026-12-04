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
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { status: 'fail', success: false, message: 'Please provide email and password' },
        { status: 400 }
      );
    }

    const { rows } = await query('SELECT * FROM users WHERE lower(email) = lower($1)', [email]);
    const user = rows[0];

    if (!user) {
      return NextResponse.json(
        { status: 'fail', success: false, message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return NextResponse.json(
        { status: 'fail', success: false, message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const token = createToken({ id: user.id });

    const safeUser = userFromRow(user);

    const response = NextResponse.json({
      status: 'success',
      success: true,
      token,
      data: { result: safeUser }
    });

    response.cookies.set('jwt', token, {
      httpOnly: true,
      maxAge: 3 * 24 * 60 * 60,
      path: '/'
    });

    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json(
      { status: 'error', success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

