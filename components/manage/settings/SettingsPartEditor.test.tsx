import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyMedia } from '@/.storybook/fixtures';
import { stubServer, TestApp } from '@/components/feed/edit/feedEditTopTestKit';
import { SettingsPartEditor } from '@/components/manage/settings/SettingsPartEditor';
import { testEventWriter } from '@/lib/eventWriter.testUtils';
import type { SettingsPart } from '@/lib/settingsPreview';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/', useSearchParams: () => new URLSearchParams(), useParams: () => ({}) }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

// The settings sheets of an event that isn't one yet: each saves through its writer, and asks the server for nothing.
const event = storyEvent({ location: { name: 'Church', address: 'Athens', mapsUrl: null }, coverMedia: null });

let server: ReturnType<typeof stubServer>;
beforeEach(() => {
    server = stubServer();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:1', revokeObjectURL: () => {} }));
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

function open(part: SettingsPart, writer = testEventWriter(), shown = event, hasWriter = true) {
    const onClose = vi.fn();
    render(
        <TestApp app={{ event: null, user: null, member: null }}>
            <SettingsPartEditor event={shown} part={part} label="Field" isDesktop canUploadCover onCloseAction={onClose} writer={hasWriter ? writer : undefined} />
        </TestApp>,
    );
    const submit = () => act(async () => void fireEvent.submit(document.querySelector('form')!));
    return { writer, onClose, submit };
}

describe('the settings sheets with a writer', () => {
    it('save the title', async () => {
        const { writer, onClose, submit } = open('title');
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Anna & Nikos' } });
        await submit();
        expect(writer.saveEvent).toHaveBeenCalledWith({ title: 'Anna & Nikos' });
        expect(onClose).toHaveBeenCalledOnce();
        expect(server.calls).toEqual([]);
    });

    it('save a start with no end, which only an event needs', async () => {
        const dateless = { ...event, schedule: { ...event.schedule, startAt: null, endAt: null, coverageEndsAt: null, projectedCoverage: null, timezone: null } };
        const { writer, submit } = open('date', testEventWriter(), dateless);
        const [startDate, endDate] = document.querySelectorAll('input[type="date"]');
        expect(endDate).not.toBeRequired();
        fireEvent.change(startDate, { target: { value: '2090-07-03' } });
        fireEvent.change(document.querySelector('input[type="time"]')!, { target: { value: '18:00' } });
        await submit();
        expect(writer.saveEvent).toHaveBeenCalledWith({ startAt: new Date('2090-07-03T18:00').toISOString(), timezone: expect.any(String) });
        cleanup();
        open('date', undefined, dateless, false);
        expect(document.querySelectorAll('input[type="date"]')[1]).toBeRequired();
    });

    it('stay open with a message when it fails', async () => {
        const { onClose, submit } = open('title', testEventWriter({ saveEvent: vi.fn().mockRejectedValue(new Error('down')) }));
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Anna' } });
        await submit();
        expect(await screen.findByRole('alert')).not.toBeEmptyDOMElement();
        expect(onClose).not.toHaveBeenCalled();
    });

    it('upload the cover photo and set it', async () => {
        const { writer, submit } = open('cover', testEventWriter({ uploadCover: vi.fn().mockResolvedValue(storyMedia('m-1')) }));
        const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
        await act(async () => void fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } }));
        expect(writer.uploadCover).toHaveBeenCalledWith(file);
        await submit();
        expect(writer.saveEvent).toHaveBeenCalledWith({ coverMediaId: 'm-1' });
        expect(server.calls).toEqual([]);
    });
});
