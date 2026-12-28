'use client';

import dynamic from 'next/dynamic';

import { FeedTopFrame, type FeedTopProps, PLAIN_PARTS } from '@/components/feed/layout/FeedTopFrame';
import { drawsLook } from '@/lib/feedLayout';

// Loaded only when a layout uses the invitation look, so the plain feed loads none of its styles or fonts.
// A design made of files (KAN-363) brings its own code, which no other page loads.
const FeedDesignTop = dynamic(() => import('@/components/feed/layout/FeedDesignTop').then((module) => module.FeedDesignTop));
const FeedLookTop = dynamic(() => import('@/components/feed/layout/FeedLookTop').then((module) => module.FeedLookTop));

// The top of the feed: plainly, as today, or in the invitation look.
export function FeedTop(props: FeedTopProps) {
    if (props.view.design && props.mode === 'invitation') return <FeedDesignTop {...props} />;
    return drawsLook(props.view, props.mode ?? 'single') ? <FeedLookTop {...props} /> : <FeedTopFrame {...props} parts={PLAIN_PARTS} />;
}
