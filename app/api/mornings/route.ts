import { NextRequest, NextResponse } from 'next/server';
import { readMornings, saveMornings } from '@/lib/ahead-server';
import { devData, devMornings } from '@/dev/fixtures';

export const runtime = 'nodejs';

// His morning settings for order ahead (home_kv 'daizu_mornings'): when
// he's up, how long the machine warms, how long a drink takes. Both sides
// read it; the hub's more tab writes it.
export async function GET(req: NextRequest) {
  // DEV ONLY: ?data=worst etc. (dev/fixtures.ts); null in production
  const dev = devData(req);
  if (dev) return NextResponse.json({ mornings: devMornings(dev) });
  return NextResponse.json({ mornings: await readMornings() });
}

export async function POST(req: NextRequest) {
  return NextResponse.json({ mornings: await saveMornings(await req.json().catch(() => ({}))) });
}
