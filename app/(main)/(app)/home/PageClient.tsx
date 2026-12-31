'use client';

import { HomeContent } from '@/components/home/HomeContent';

// showsUnfinished: designing without an account is released (lib/tryDesignRelease, read on the server).
export default function HomePage({ showsUnfinished }: { showsUnfinished: boolean }) {
    return <HomeContent showsUnfinished={showsUnfinished} />;
}
