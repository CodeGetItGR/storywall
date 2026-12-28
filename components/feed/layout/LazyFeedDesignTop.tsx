import dynamic from 'next/dynamic';

// A design made of files (KAN-363) brings its own code, which no other page loads. One for the feed and edit mode: what a page
// has loaded is there at once when its host starts editing.
export const LazyFeedDesignTop = dynamic(() => import('@/components/feed/layout/FeedDesignTop').then((module) => module.FeedDesignTop));
