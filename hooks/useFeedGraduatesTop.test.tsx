import { act, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useFeedGraduatesTop } from '@/hooks/useFeedGraduatesTop';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import type { PhotoFieldSlot } from '@/lib/invitation/photoSlots';
import type { Graduate } from '@/lib/invitation/sections';

const maria: Graduate = { id: 'g1', name: 'Μαρία', degree: '', university: '', photo: { source: 'media', mediaId: 'm-1' } };
const nikos: Graduate = { id: 'g2', name: 'Νίκος', degree: '', university: '' };

// Stand-ins for edit mode's photo tools, which say what they were given.
const canvasTools: CanvasTools = {
    photo: (slot, hasPhoto) => <i data-testid={`camera-${(slot as PhotoFieldSlot).path}`}>{String(hasPhoto)}</i>,
    personPhoto: (slot, hasPhoto, photo) => (
        <div data-testid={`tools-${slot.path}`} data-has-photo={String(hasPhoto)}>
            {photo}
        </div>
    ),
};

function setup() {
    const layout = defaultFeedLayout();
    const store = createInvitationEditorStore(layout);
    const cover = layout.sections.find((section) => section.type === 'feedCover')!;
    const openSettings = vi.fn();
    const hook = renderHook(() => useFeedGraduatesTop({ store, coverId: cover.id, openSettings, canvasTools }));
    const coverGraduates = () => {
        const section = store.getState().document.sections.find((item) => item.id === cover.id);
        return section?.type === 'feedCover' ? (section.data.graduates ?? []) : [];
    };
    return { cover, openSettings, coverGraduates, ...hook };
}

describe('useFeedGraduatesTop', () => {
    it("adds a graduate to the cover and opens the cover's settings on it", () => {
        const { cover, openSettings, coverGraduates, result } = setup();
        act(() => result.current.onAddGraduate());
        expect(coverGraduates()).toHaveLength(1);
        expect(coverGraduates()[0]).toMatchObject({ name: '', degree: '', university: '' });
        expect(openSettings).toHaveBeenCalledWith(cover.id, coverGraduates()[0].id);

        act(() => result.current.onAddGraduate());
        expect(new Set(coverGraduates().map((graduate) => graduate.id)).size).toBe(2);
    });

    it("wraps a graduate's photo in the person photo tools, on the graduate's field of the cover", () => {
        const { result } = setup();
        render(
            <>
                {result.current.graduatePhotoTool(maria, <span role="img" aria-label="Μαρία" />, '/maria.jpg')}
                {result.current.graduatePhotoTool(nikos, <span>ΝΙ</span>, undefined)}
            </>,
        );
        const withPhoto = screen.getByTestId(`tools-graduates.g1.photo`);
        expect(withPhoto).toHaveAttribute('data-has-photo', 'true');
        expect(withPhoto).toContainElement(screen.getByRole('img', { name: 'Μαρία' }));
        expect(screen.getByTestId('camera-graduates.g1.photo')).toHaveTextContent('true');

        // No photo yet: the camera in the middle of the initials tile.
        expect(screen.getByTestId(`tools-graduates.g2.photo`)).toHaveAttribute('data-has-photo', 'false');
        expect(screen.getByTestId('camera-graduates.g2.photo')).toHaveTextContent('false');
        expect(screen.getByText('ΝΙ')).toBeTruthy();
    });
});
