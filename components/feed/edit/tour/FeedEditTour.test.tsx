import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedEditTour } from '@/components/feed/edit/tour/FeedEditTour';
import type { EditorTourState } from '@/hooks/useEditorTour';
import { FEED_TOUR_STEPS, FEED_TOUR_STEPS_AUTOSAVED, type FeedTourExtras, type FeedTourPhotoTool, type FeedTourStep, type FeedTourStepId } from '@/lib/feedEditTour';
import en from '@/messages/en.json';

// jsdom draws nothing, so there is nothing to scroll to.
Element.prototype.scrollIntoView = () => {};

function tourAt(id: FeedTourStepId | null, steps: readonly FeedTourStep[] = FEED_TOUR_STEPS, actions: Partial<EditorTourState<FeedTourStep>> = {}) {
    const index = id === null ? null : steps.findIndex((step) => step.id === id);
    return {
        isOpen: index !== null,
        step: index === null ? null : steps[index],
        index: index ?? 0,
        total: steps.length,
        isFirst: index === 0,
        isLast: index === steps.length - 1,
        start: vi.fn(),
        next: vi.fn(),
        back: vi.fn(),
        close: vi.fn(),
        ...actions,
    } satisfies EditorTourState<FeedTourStep>;
}

function renderTour(tour: EditorTourState<FeedTourStep>, photoTools: FeedTourPhotoTool[] = [], extras?: FeedTourExtras) {
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedEditTour tour={tour} photoTools={photoTools} extras={extras} />
        </NextIntlClientProvider>,
    );
}

const rowNames = () =>
    within(screen.getByRole('dialog'))
        .queryAllByRole('listitem')
        .map((row) => row.textContent);

describe('FeedEditTour', () => {
    afterEach(cleanup);

    it('shows nothing when closed', () => {
        renderTour(tourAt(null));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it.each([
        ['welcome', en.InvitationEditor.tour.welcomeTitle, en.FeedEditor.tour.welcomeBody],
        ['text', en.InvitationEditor.tour.textTitle, en.FeedEditor.tour.textBody],
        ['add', en.InvitationEditor.tour.addTitle, en.FeedEditor.tour.addBody],
        ['sectionTools', en.InvitationEditor.tour.sectionToolsTitle, en.FeedEditor.tour.sectionToolsBody],
        ['photos', en.InvitationEditor.tour.photosTitle, en.InvitationEditor.tour.photosBody],
        ['themes', en.FeedEditor.themes, en.FeedEditor.tour.themesBody],
        ['preview', en.InvitationEditor.preview, en.FeedEditor.tour.previewBody],
        ['save', en.FeedEditor.tour.saveTitle, en.FeedEditor.tour.saveBody],
    ] as const)('names the %s step', (id, title, body) => {
        renderTour(tourAt(id), ['change']);
        const dialog = screen.getByRole('dialog', { name: title });
        expect(dialog).toHaveAccessibleDescription(body);
    });

    it('names the publish step, with the words the Save my date editor has for it', () => {
        renderTour(tourAt('publish', FEED_TOUR_STEPS_AUTOSAVED));
        const { publishTitle, publishBody } = en.InvitationEditor.tour;
        expect(screen.getByRole('dialog', { name: publishTitle })).toHaveAccessibleDescription(publishBody);
    });

    it("lists a block's tools in the section tools step", () => {
        renderTour(tourAt('sectionTools'));
        const { sections } = en.InvitationEditor;
        expect(rowNames()).toEqual([sections.delete, sections.hide, sections.drag, en.InvitationEditor.sectionSettings.open]);
    });

    it('lists only the photo tools the page has', () => {
        const { photos } = en.InvitationEditor;
        renderTour(tourAt('photos'), ['change', 'delete', 'move', 'zoomIn', 'zoomOut', 'addPhotos']);
        expect(rowNames()).toEqual([photos.change, photos.gallery.delete, photos.move, photos.zoomIn, photos.zoomOut, photos.gallery.add]);

        cleanup();
        renderTour(tourAt('photos'), ['change']);
        expect(rowNames()).toEqual([photos.change]);
    });

    it('counts only the steps shown, and ends on Save with Done', () => {
        const shown = FEED_TOUR_STEPS.filter((step) => step.id !== 'text');
        const close = vi.fn();
        const next = vi.fn();
        renderTour(tourAt('save', shown, { next, close }));
        expect(screen.getByText(`${shown.length} / ${shown.length}`)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.tour.done }));
        expect(next).toHaveBeenCalledTimes(1);
    });

    describe('the newer tools (KAN-343)', () => {
        const all: FeedTourExtras = { addElements: ['spacer', 'link'], heightBar: true, readyTexts: true, fontStyle: true };
        const none: FeedTourExtras = { addElements: [], heightBar: false, readyTexts: false, fontStyle: false };
        const { InvitationEditor: editor, FeedLayout: layout } = en;

        it('lists Space and Link button under Add a section, only when the + sheet has them', () => {
            renderTour(tourAt('add'), [], all);
            expect(rowNames()).toEqual([editor.sections.addSpacer, editor.sections.addLink]);
            for (const name of [editor.sections.addSpacer, editor.sections.addLink]) expect(screen.getByAltText(name)).toBeInTheDocument();

            cleanup();
            renderTour(tourAt('add'), [], none);
            expect(rowNames()).toEqual([]);
        });

        it('adds the height bar to the section tools, only when the page has one', () => {
            renderTour(tourAt('sectionTools'), [], all);
            expect(rowNames()).toEqual([
                editor.sections.delete,
                editor.sections.hide,
                editor.sections.drag,
                editor.sectionSettings.open,
                editor.handles.sectionHeight,
            ]);

            cleanup();
            renderTour(tourAt('sectionTools'), [], none);
            expect(rowNames()).not.toContain(editor.handles.sectionHeight);
        });

        it('lists the fonts under Themes, only when the Theme sheet offers it', () => {
            renderTour(tourAt('themes'), [], all);
            expect(rowNames()).toEqual([editor.themeStyle.fonts]);

            cleanup();
            renderTour(tourAt('themes'), [], none);
            expect(rowNames()).toEqual([]);
        });

        it('lists the ready-made texts under Edit text, only when the page has them', () => {
            renderTour(tourAt('text'), [], all);
            expect(rowNames()).toEqual([layout.readyTexts.title]);

            cleanup();
            renderTour(tourAt('text'), [], none);
            expect(rowNames()).toEqual([]);
        });
    });
});
