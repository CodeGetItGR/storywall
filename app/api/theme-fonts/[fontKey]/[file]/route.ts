import type { NextRequest } from 'next/server';

import { serveImmutableFile, uncached } from '@/lib/api/immutableFile';

const FONT_KEY = /^[a-z0-9][a-z0-9-]{1,62}$/;
const FILE = /^(0|[1-9]\d{0,8})\.woff2$/; // the backend rejects leading zeros too

type Context = { params: Promise<{ fontKey: string; file: string }> };

// Theme font files, from our own origin so CSP can stay font-src 'self' and no R2 CORS is needed.
// The backend URL carries the file version.
async function serve(request: NextRequest, { params }: Context) {
    const { fontKey, file } = await params;
    if (!FONT_KEY.test(fontKey) || !FILE.test(file)) return uncached(404);
    return serveImmutableFile(request, `/api/theme-fonts/${fontKey}/${file}`, () => 'font/woff2');
}

export const GET = serve;
export const HEAD = serve;
