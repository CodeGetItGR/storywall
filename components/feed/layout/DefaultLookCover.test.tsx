import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyPhotos } from '@/.storybook/fixtures';
import { DefaultLookCover } from '@/components/feed/layout/DefaultLookCover';
import { DEFAULT_LOOKS } from '@/lib/defaultLook';
import en from '@/messages/en.json';

vi.mock('@/components/common/ProtectedImage', () => ({
    // eslint-disable-next-line @next/next/no-img-element -- a stand-in that shows what was asked for
    ProtectedImage: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const TITLE = 'Μαρία & Γιάννης';

function draw(props: Partial<ComponentProps<typeof DefaultLookCover>> = {}) {
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <DefaultLookCover look={DEFAULT_LOOKS.wedding} coverMedia={null} title={TITLE} actions={null} {...props} />
        </NextIntlClientProvider>,
    );
}

afterEach(cleanup);

describe('DefaultLookCover', () => {
    it('shows the painted view, described, with the title under it', () => {
        draw();
        expect(screen.getByRole('img', { name: en.InvitationRenderer.defaultLookAlt.wedding })).toHaveAttribute('src', '/default-look/view-wedding.webp');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(TITLE);
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it("shows the event's photo in its place", () => {
        draw({ coverMedia: storyPhotos[0], addPhotoHref: '/settings' });
        expect(screen.getAllByRole('img')).toHaveLength(1);
        expect(screen.getByRole('img', { name: TITLE })).toHaveAttribute('src', storyPhotos[0].mediaUrl);
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('lets the host add a photo', () => {
        draw({ addPhotoHref: '/settings' });
        expect(screen.getByRole('link', { name: en.FeedPage.addCoverPhoto })).toHaveAttribute('href', '/settings');
    });

    it('lets the host of a graduation add a graduate instead', () => {
        const onAddGraduate = vi.fn();
        draw({ addPhotoHref: '/settings', onAddGraduate });
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.addGraduate }));
        expect(onAddGraduate).toHaveBeenCalledOnce();
        expect(screen.queryByRole('link')).toBeNull();
    });
});
