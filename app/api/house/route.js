import { NextResponse } from 'next/server';

const houses = new Map();

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code')?.toUpperCase();
  if (!code) {
    return NextResponse.json({ error: 'Missing code' }, { status: 400 });
  }
  const data = houses.get(code);
  if (!data) {
    return NextResponse.json({ error: 'Household not found' }, { status: 404 });
  }
  return NextResponse.json(data);
}

export async function POST(request) {
  try {
    const data = await request.json();
    if (!data?.code) {
      return NextResponse.json({ error: 'Missing code' }, { status: 400 });
    }
    houses.set(data.code.toUpperCase(), data);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
}
