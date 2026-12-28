import type { NextRequest } from 'next/server';

import { serveImmutableFile, uncached } from '@/lib/api/immutableFile';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PICTURE = /^p-[0-9a-f]{20}$/;
const TYPES = ['image/webp', 'image/png', 'image/jpeg'];

type Context = { params: Promise<{ slug: string; pictureId: string }> };

// The pictures an uploaded design cuts shapes with (mask-image): a browser refuses one from another origin without CORS.
// A picture's id is made from its bytes.
async function serve(request: NextRequest, { params }: Context) {
    const { slug, pictureId } = await params;
    if (slug.length > 120 || !SLUG.test(slug) || !PICTURE.test(pictureId)) return uncached(404);
    return serveImmutableFile(request, `/api/invitation-designs/${slug}/pictures/${pictureId}`, ({ headers }) => {
        const type = headers.get('content-type');
        return type && TYPES.includes(type) ? type : null;
    });
}

export const GET = serve;
export const HEAD = serve;
