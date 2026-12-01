import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedBlockSheet } from '@/components/feed/edit/FeedBlockSheet';
import { PhotoUploadsContext } from '@/hooks/usePhotoUploadsContext';
import type { SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { feedBlockGroups, feedSettingsGroups } from '@/lib/feedEditing';
import { draftImageUploader } from '@/lib/invitation/editorUploads';
import { createPhotoUploadStore } from '@/lib/invitation/photoUploadStore';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { settingsGroups } from '@/lib/invitation/sectionSettings';
import en from '@/messages/en.json';

// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const noMedia = () => undefined;
const SLOTS = { uploads: createPhotoUploadStore(), upload: vi.fn(async () => {}), canPick: () => true, report: vi.fn() };

function renderSheet(membersOnly: boolean | null, onMembersOnly = vi.fn(), props: Partial<ComponentProps<typeof FeedBlockSheet>> = {}) {
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <PhotoUploadsContext.Provider value={SLOTS}>
                <FeedBlockSheet
                    title="Dress code"
                    open
                    scope={null}
                    groups={[]}
                    parts={[]}
                    partLabels={{} as never}
                    isDesktop
                    membersOnly={membersOnly}
                    onMembersOnly={onMembersOnly}
                    promptText={null}
                    onPromptText={vi.fn()}
                    pinned={null}
                    pinnedUploading={false}
                    media={noMedia}
                    onAddPinned={vi.fn()}
                    onRemovePinned={vi.fn()}
                    onMovePinned={vi.fn()}
                    onOpenPart={vi.fn()}
                    onClose={vi.fn()}
                    {...props}
                />
            </PhotoUploadsContext.Provider>
        </NextIntlClientProvider>,
    );
    return onMembersOnly;
}

describe('FeedBlockSheet of a Save my date section', () => {
    const background = { color: undefined, hasPhoto: false, problem: null, onColor: vi.fn(), onPickPhoto: vi.fn(), onRemovePhoto: vi.fn() };
    const content = {
        textColor: '#4A3B32',
        themeColors: ['#7A3B2E'],
        uploading: false,
        problem: null,
        onPhoto: vi.fn(),
        onTextColor: vi.fn(),
        background,
    };
    const group = (name: string) => within(screen.getByRole('group', { name }));
    const { image, color } = en.FeedEditor.background;
    const errors = en.InvitationEditor.photos.errors;
    const failed = errors.failed;

    it('adds a photo and colours the text from its settings', async () => {
        renderSheet(null, vi.fn(), { content });
        const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
        await userEvent.upload(screen.getAllByLabelText(en.FeedEditor.addPhoto)[0], file);
        expect(content.onPhoto).toHaveBeenCalledExactlyOnceWith(file);
        await userEvent.click(group(en.InvitationEditor.textColor).getByRole('button', { name: '#7A3B2E' }));
        expect(content.onTextColor).toHaveBeenCalledExactlyOnceWith('#7A3B2E');
    });

    it("says when the photo didn't upload, and has none of it on other blocks", () => {
        renderSheet(null, vi.fn(), { content: { ...content, problem: 'failed' } });
        expect(screen.getByText(failed)).toBeTruthy();
        expect(group(image).queryByText(failed)).toBeNull();
        cleanup();
        renderSheet(null, vi.fn(), { content: null });
        expect(screen.queryByLabelText(en.FeedEditor.addPhoto)).toBeNull();
        expect(screen.queryByRole('group', { name: image })).toBeNull();
    });

    it('sets a background photo, then changes and removes it', async () => {
        renderSheet(null, vi.fn(), { content });
        const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
        await userEvent.upload(group(image).getByLabelText(en.FeedEditor.addPhoto), file);
        expect(background.onPickPhoto).toHaveBeenCalledExactlyOnceWith(file);
        expect(group(image).queryByRole('button')).toBeNull();
        cleanup();
        renderSheet(null, vi.fn(), { content: { ...content, background: { ...background, hasPhoto: true } } });
        expect(group(image).getByLabelText(en.InvitationEditor.photos.change)).toBeTruthy();
        await userEvent.click(group(image).getByRole('button', { name: en.ImageDropInput.remove }));
        expect(background.onRemovePhoto).toHaveBeenCalledOnce();
    });

    it("takes another background photo after one that didn't upload", () => {
        renderSheet(null, vi.fn(), { content: { ...content, background: { ...background, problem: 'failed' } } });
        expect(group(image).getByText(failed)).toBeTruthy();
        expect(group(image).getByLabelText(en.FeedEditor.addPhoto)).toBeTruthy();
    });

    it('says why a picked photo was refused: its type, its size, or a feed with no room', () => {
        renderSheet(null, vi.fn(), { content: { ...content, problem: 'size', background: { ...background, problem: 'type' } } });
        expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([errors.size, errors.type]);
        expect(group(image).getByRole('alert')).toHaveTextContent(errors.type);
        cleanup();
        renderSheet(null, vi.fn(), { content: { ...content, problem: 'full' } });
        expect(screen.getByRole('alert')).toHaveTextContent(errors.full);
    });

    it("picks a background colour from the theme's and the four, and goes back with Default", async () => {
        const byDefault = en.InvitationEditor.lineHeightDefault;
        renderSheet(null, vi.fn(), { content });
        expect(screen.queryByRole('button', { name: byDefault })).toBeNull();
        await userEvent.click(group(color).getByRole('button', { name: '#7A3B2E' }));
        expect(background.onColor).toHaveBeenLastCalledWith('#7A3B2E');
        cleanup();
        renderSheet(null, vi.fn(), { content: { ...content, background: { ...background, color: '#B5BFA6' } } });
        await userEvent.click(screen.getByRole('button', { name: byDefault }));
        expect(background.onColor).toHaveBeenLastCalledWith(undefined);
    });
});

describe('FeedBlockSheet order', () => {
    const content = {
        textColor: '#4A3B32',
        themeColors: [],
        uploading: false,
        problem: null,
        onPhoto: vi.fn(),
        onTextColor: vi.fn(),
        background: { color: undefined, hasPhoto: false, problem: null, onColor: vi.fn(), onPickPhoto: vi.fn(), onRemovePhoto: vi.fn() },
    };
    const settings = en.InvitationEditor.sectionSettings;
    const [addPhoto, membersOnly] = [en.FeedEditor.addPhoto, en.FeedLayout.membersOnly];
    const [textColor, background] = [en.InvitationEditor.textColor, en.FeedEditor.background];

    function renderSection(section: InvitationSection) {
        const scope = sheetScope(section);
        const groups = feedSettingsGroups(settingsGroups(section, 'host', SAMPLE_THEME));
        renderSheet(false, vi.fn(), { scope, groups, content });
    }

    function sheetScope(section: InvitationSection): SettingsScope {
        return {
            section,
            edit: vi.fn(),
            mode: 'host',
            isAdmin: false,
            theme: SAMPLE_THEME,
            media: noMedia,
            fonts: [],
            uploadImage: draftImageUploader('draft-1'),
            addUploaded: vi.fn(),
            event: null,
            eventSamples: null,
            eventFieldLinks: null,
        };
    }

    // Each text's place in the sheet, which must only grow.
    function expectInOrder(texts: string[]) {
        const all = screen.getByRole('dialog').textContent ?? '';
        let from = -1;
        for (const text of texts) {
            const at = all.indexOf(text, from + 1);
            expect(at, text).toBeGreaterThan(from);
            from = at;
        }
    }

    it.each<[string, InvitationSection, string, string]>([
        ['contact', SAMPLE_SECTIONS.contact, settings.contactLinks.tiktok, settings.iconTitleColor],
        ['couple contact', SAMPLE_SECTIONS.coupleContact, settings.contactLinks.tiktok, settings.iconTitleColor],
        ['FAQ', SAMPLE_SECTIONS.faq, settings.addQuestion, settings.fill],
        ['date', SAMPLE_SECTIONS.date, settings.language, settings.dateLayout],
    ])("shows a %s section's inputs, Add photo, Members only, then its styling", (_, section, input, style) => {
        renderSection(section);
        expectInOrder([input, addPhoto, membersOnly, textColor, style, background.image, background.color]);
    });

    it("shows the gallery's photos first, and its layout with the styling", () => {
        renderSection(SAMPLE_SECTIONS.gallery);
        const { gallery } = en.InvitationEditor.photos;
        expectInOrder([gallery.add, membersOnly, textColor, gallery.layout, background.image]);
        // One heading, and its photos go in the gallery, not loose in the section.
        expect(screen.getAllByRole('heading', { name: gallery.title })).toHaveLength(1);
        const loose = screen.getAllByLabelText(addPhoto);
        expect(loose).toHaveLength(1);
        expect(within(screen.getByRole('group', { name: background.image })).getByLabelText(addPhoto)).toBe(loose[0]);
    });

    it('names the contact links by their label alone', () => {
        renderSection(SAMPLE_SECTIONS.contact);
        const field = screen.getByRole('textbox', { name: settings.contactLinks.facebook });
        expect(field.previousElementSibling?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    it("shows a Graduation event's graduates above the cover's photo and title, and a Wedding's cover without them", () => {
        const cover = SAMPLE_SECTIONS.feedCover;
        const sheet = (eventType: 'GRADUATION' | 'WEDDING') => {
            const scope = sheetScope(cover);
            const groups = feedBlockGroups(cover, settingsGroups(cover, 'host', SAMPLE_THEME), eventType);
            const partLabels = { cover: 'Cover photo', title: 'Title' } as never;
            renderSheet(null, vi.fn(), { scope, groups, parts: ['cover', 'title'], partLabels });
        };
        const graduates = en.InvitationEditor.sectionNames.graduates;

        sheet('GRADUATION');
        expect(screen.getByRole('heading', { name: graduates })).toBeTruthy();
        expectInOrder([graduates, 'Μαρία', settings.addGraduate, 'Cover photo', 'Title']);
        cleanup();

        sheet('WEDDING');
        expect(screen.queryByRole('heading', { name: graduates })).toBeNull();
        expect(screen.getByText('Cover photo')).toBeTruthy();
    });

    it("puts the event's rows and the prompt before Members only", () => {
        renderSheet(false, vi.fn(), { parts: ['date'], partLabels: { date: 'Event date' } as never, promptText: '' });
        expectInOrder([en.FeedSections.prompt.question, 'Event date', membersOnly]);
    });
});

describe('FeedBlockSheet members only', () => {
    it('turns members only on and off', async () => {
        const onMembersOnly = renderSheet(false);
        const toggle = screen.getByRole('switch', { name: en.FeedLayout.membersOnly });
        expect((toggle as HTMLInputElement).checked).toBe(false);
        await userEvent.click(toggle);
        expect(onMembersOnly).toHaveBeenCalledExactlyOnceWith(true);
    });

    it('tells screen readers who sees a members only section', () => {
        renderSheet(false);
        expect(screen.getByRole('switch', { description: 'Only people logged in to their account see this section.' })).toBeTruthy();
    });

    it("doesn't offer it on a block that can't be members only", () => {
        renderSheet(null);
        expect(screen.queryByRole('switch', { name: en.FeedLayout.membersOnly })).toBeNull();
    });
});

describe('FeedBlockSheet pinned photos', () => {
    it('lists the photos and takes new ones', () => {
        renderSheet(null, vi.fn(), { pinned: [{ id: 'a', image: { source: 'media', mediaId: 'm-a' } }], media: () => 'https://r2/a.jpg' });
        expect(screen.getByAltText('Photo 1 of 1')).toBeTruthy();
        expect(screen.getByLabelText(en.FeedEditor.addPhoto)).toBeTruthy();
    });

    it('has no photos on other blocks', () => {
        renderSheet(null);
        expect(screen.queryByLabelText(en.FeedEditor.addPhoto)).toBeNull();
    });
});

describe('FeedBlockSheet photo prompt', () => {
    it('types the photo prompt', async () => {
        const onPromptText = vi.fn();
        renderSheet(null, vi.fn(), { promptText: '', onPromptText });
        await userEvent.type(screen.getByRole('textbox', { name: en.FeedSections.prompt.question }), 'S');
        expect(onPromptText).toHaveBeenLastCalledWith('S');
    });

    it('has no prompt field on other blocks', () => {
        renderSheet(null);
        expect(screen.queryByRole('textbox', { name: en.FeedSections.prompt.question })).toBeNull();
    });
});
