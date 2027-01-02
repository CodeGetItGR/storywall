import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type MouseEvent, useCallback, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyMedia } from '@/.storybook/fixtures';
import { GalleryViewer } from '@/components/gallery/GalleryViewer';
import { Modal } from '@/components/ui/modal';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/common/ProtectedImage', () => ({ ProtectedImage: () => null }));
vi.mock('@/providers/EventProvider', () => ({ useActiveEvent: () => null, useActiveMember: () => null, useIsHost: () => false }));

const media = ['a', 'b'].map((id) => storyMedia(id, { mediaUrl: `https://r2.example/${id}.jpg` }));

// The gallery around the viewer: a photo button each, and a dialog opened from inside the viewer.
function Gallery() {
    const [openId, setOpenId] = useState<string | null>(null);
    const [reportOpen, setReportOpen] = useState(false);
    const index = media.findIndex((item) => item.id === openId);
    const open = useCallback((event: MouseEvent<HTMLButtonElement>) => setOpenId(event.currentTarget.dataset.mediaId ?? null), []);
    const close = useCallback(() => setOpenId(null), []);
    const previous = useCallback(() => setOpenId(media[index - 1].id), [index]);
    const next = useCallback(() => setOpenId(media[index + 1].id), [index]);
    const openReport = useCallback(() => setReportOpen(true), []);
    const closeReport = useCallback(() => setReportOpen(false), []);

    return (
        <>
            {media.map((item) => (
                <button key={item.id} type="button" data-media-id={item.id} onClick={open}>
                    {`photo ${item.id}`}
                </button>
            ))}
            <GalleryViewer
                media={media[index] ?? null}
                canDownloadOriginal={false}
                canDelete={false}
                canReport
                reportOpen={reportOpen}
                deleteOpen={false}
                originalError={null}
                isDownloadingOriginal={false}
                hasPrevious={index > 0}
                hasNext={index < media.length - 1}
                onClose={close}
                onDownloadOriginal={vi.fn()}
                onDelete={vi.fn()}
                onReport={openReport}
                onPrevious={previous}
                onNext={next}
            >
                <Modal open={reportOpen} onClose={closeReport} ariaLabel="report" layer="overStory">
                    <button type="button">inside report</button>
                </Modal>
            </GalleryViewer>
        </>
    );
}

function openPhoto(id: string) {
    const photo = screen.getByRole('button', { name: `photo ${id}` });
    photo.focus();
    fireEvent.click(photo);
    return photo;
}

const viewer = () => screen.queryByRole('dialog', { name: 'viewerLabel' });

describe('GalleryViewer keyboard', () => {
    afterEach(cleanup);

    it('moves focus into the viewer', async () => {
        render(<Gallery />);
        openPhoto('a');
        await waitFor(() => expect(viewer()).toContainElement(document.activeElement as HTMLElement));
    });

    it('closes on Escape and gives focus back to the photo', async () => {
        render(<Gallery />);
        const photo = openPhoto('a');
        await waitFor(() => expect(viewer()).toContainElement(document.activeElement as HTMLElement));

        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

        await waitFor(() => expect(viewer()).toBeNull());
        await waitFor(() => expect(photo).toHaveFocus());
    });

    it('gives focus to the photo last shown', async () => {
        render(<Gallery />);
        openPhoto('a');
        await waitFor(() => expect(viewer()).toContainElement(document.activeElement as HTMLElement));
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });

        fireEvent.click(screen.getByRole('button', { name: 'closeViewer' }));

        await waitFor(() => expect(viewer()).toBeNull());
        await waitFor(() => expect(screen.getByRole('button', { name: 'photo b' })).toHaveFocus());
    });

    it('closes on browser Back', async () => {
        render(<Gallery />);
        openPhoto('a');
        await waitFor(() => expect(viewer()).not.toBeNull());
        // The history entry is added a microtask after opening.
        await Promise.resolve();

        window.history.back();

        await waitFor(() => expect(viewer()).toBeNull());
    });

    it('closes only the report dialog on Escape, and ignores the arrows behind it', async () => {
        render(<Gallery />);
        openPhoto('a');
        fireEvent.click(await screen.findByRole('button', { name: 'reportMedia' }));
        const inside = await screen.findByRole('button', { name: 'inside report' });
        inside.focus();

        fireEvent.keyDown(inside, { key: 'ArrowRight' });
        fireEvent.keyDown(inside, { key: 'Escape' });

        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'report' })).toBeNull());
        expect(viewer()).not.toBeNull();
        expect(screen.queryByRole('button', { name: 'nextMedia' })).not.toBeNull();
    });
});
