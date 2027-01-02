import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GraduatesEmptyTop } from '@/components/feed/graduates/GraduatesEmptyTop';
import { GraduatesTop } from '@/components/feed/graduates/GraduatesTop';
import { graduateMoveTool, graduatePhotoSlot } from '@/lib/feedGraduates';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import { buildRenderContext } from '@/lib/invitation/render';
import type { Graduate } from '@/lib/invitation/sections';
import messages from '@/messages/en.json';

afterEach(cleanup);

const media = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), (mediaId) => `https://media.example/${mediaId}.webp`);

const NAMES = ['Μαρία Παπαδοπούλου', 'Νίκος', 'Ελένη', 'Γιώργος', 'Άννα', 'Κώστας', 'Σοφία'];

function graduates(count: number, withPhotos = true): Graduate[] {
    return NAMES.slice(0, count).map((name, index) => ({
        id: `g${index}`,
        name,
        degree: 'Πτυχίο Νομικής',
        university: 'ΑΠΘ',
        ...(withPhotos ? { photo: { source: 'media' as const, mediaId: `m-${index}` } } : {}),
    }));
}

function renderTop(list: Graduate[], extra: { photoTool?: (graduate: Graduate, photo: ReactNode) => ReactNode; hasCamera?: boolean } = {}) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <GraduatesTop graduates={list} title="Δοκιμή αποφοίτησης" media={media} {...extra} />
        </NextIntlClientProvider>,
    );
}

const rowsOf = (container: HTMLElement) => Array.from(container.querySelectorAll('[data-graduates-row]'));

describe('GraduatesTop', () => {
    it.each([
        [1, [1]],
        [2, [2]],
        [3, [3]],
        [5, [2, 3]],
        [7, [2, 3, 2]],
    ])('puts %i graduates in rows of %j', (count, rows) => {
        const { container } = renderTop(graduates(count));
        expect(rowsOf(container).map((row) => row.querySelectorAll('[data-graduate-tile]').length)).toEqual(rows);
        expect(screen.getAllByRole('img')).toHaveLength(count);
    });

    it("gives each photo the graduate's name as alt", () => {
        renderTop(graduates(2));
        expect(screen.getByRole('img', { name: 'Μαρία Παπαδοπούλου' }).getAttribute('src')).toBe('https://media.example/m-0.webp');
        expect(screen.getByRole('img', { name: 'Νίκος' })).toBeTruthy();
    });

    it('shows a photo never moved from its top, where the tools start too', () => {
        const places: unknown[] = [];
        const fieldPhoto = ({ place }: { place: unknown }) => (places.push(place), null);
        const [graduate] = graduates(1);
        renderTop([graduate], { photoTool: (_, photo) => photo });
        graduateMoveTool({ fieldPhoto } as unknown as CanvasTools, graduatePhotoSlot('cover', graduate.id), graduate, 'x.jpg');
        expect(screen.getByRole('img').className).toContain('object-top');
        expect(places).toEqual([expect.objectContaining({ imageX: 50, imageY: 100, zoom: 1 })]);
    });

    it('draws a photo where the host left it', () => {
        const [graduate] = graduates(1);
        renderTop([{ ...graduate, photoPlace: { imageX: 30, imageY: 50, zoom: 2, imageWidth: 0, imageHeight: 0 } }]);
        expect(screen.getByRole('img').style).toMatchObject({ objectPosition: '70% 50%', transform: 'scale(2)' });
    });

    it('keeps the initials of a graduate without a photo where the tools only move one', () => {
        renderTop(graduates(1, false), { photoTool: (_, photo) => photo, hasCamera: false });
        expect(screen.getByText('ΜΠ')).toBeTruthy();
    });

    it('shows initials and no image for a graduate without a photo', () => {
        const { container } = renderTop(graduates(2, false));
        expect(screen.queryAllByRole('img')).toHaveLength(0);
        const [first] = Array.from(container.querySelectorAll('[data-graduate-tile]')) as HTMLElement[];
        expect(within(first).getByText('ΜΠ')).toBeTruthy();
        expect(within(first).getByText('Μαρία Παπαδοπούλου')).toBeTruthy();
    });

    it('wraps each photo in the photo tool', () => {
        const photoTool = vi.fn((graduate: Graduate, photo: ReactNode) => <div data-testid={`tool-${graduate.id}`}>{photo}</div>);
        renderTop(graduates(3), { photoTool });
        expect(photoTool).toHaveBeenCalledTimes(3);
        for (const [index, name] of NAMES.slice(0, 3).entries()) {
            expect(within(screen.getByTestId(`tool-g${index}`)).getByRole('img', { name })).toBeTruthy();
        }
    });

    it("leaves the initials' place to the photo tool's camera in edit mode", () => {
        const { container } = renderTop(graduates(2, false), { photoTool: (graduate, photo) => <div key={graduate.id}>{photo}</div> });
        const [first] = Array.from(container.querySelectorAll('[data-graduate-tile]')) as HTMLElement[];
        expect(within(first).queryByText('ΜΠ')).toBeNull();
        expect(within(first).getByText('Μαρία Παπαδοπούλου')).toBeTruthy();
    });

    it('puts only the names on the photos when there are two or more graduates', () => {
        const { container } = renderTop(graduates(2));
        const [first] = Array.from(container.querySelectorAll('[data-graduate-tile]')) as HTMLElement[];
        expect(within(first).getByText('Μαρία Παπαδοπούλου')).toBeTruthy();
        expect(screen.queryByText(/Πτυχίο Νομικής/)).toBeNull();
        expect(screen.getByRole('heading', { name: 'Δοκιμή αποφοίτησης' })).toBeTruthy();
    });

    it("shows a lone graduate's name, degree and university under the photo, then the title", () => {
        const { container } = renderTop(graduates(1));
        const tile = container.querySelector('[data-graduate-tile]') as HTMLElement;
        expect(within(tile).queryByText('Μαρία Παπαδοπούλου')).toBeNull();
        const name = screen.getByText('Μαρία Παπαδοπούλου');
        const details = screen.getByText('Πτυχίο Νομικής · ΑΠΘ');
        const title = screen.getByRole('heading', { name: 'Δοκιμή αποφοίτησης' });
        expect(name.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(details.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
});

describe('GraduatesEmptyTop', () => {
    it('adds a graduate', () => {
        const onAdd = vi.fn();
        render(
            <NextIntlClientProvider locale="en" messages={messages}>
                <GraduatesEmptyTop onAdd={onAdd} />
            </NextIntlClientProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Add graduate' }));
        expect(onAdd).toHaveBeenCalledTimes(1);
    });
});
