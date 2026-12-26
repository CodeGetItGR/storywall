'use client';

import { use } from 'react';

import PublicFeedBoundary from './PublicFeedBoundary';

export default function PublicFeedPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = use(params);

    return <PublicFeedBoundary token={token} />;
}
