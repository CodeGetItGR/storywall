import type { Metadata } from 'next';

import { showsFeedEditor } from '@/lib/feedEditorRelease';
import { qrShareMetadata } from '@/lib/shareMetadata';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import QrCodeLandingPage from './PageClient';

type PageProps = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    return qrShareMetadata((await params).token);
}

// The flag decides where Join leads on a join link: the signed-out feed while the customizable feed is out (KAN-246).
export default function Page({ params }: PageProps) {
    return (
        <FeedEditorFlagProvider enabled={showsFeedEditor()}>
            <QrCodeLandingPage params={params} />
        </FeedEditorFlagProvider>
    );
}
