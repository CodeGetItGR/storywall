import { describe, expect, it } from 'vitest';

import {
    type AdminDesignVersionDto,
    designCreateRequest,
    designReportText,
    designVersionRequest,
    designVersionState,
    formatFileSize,
    isFirstPublish,
} from '@/lib/adminDesigns';
import type { CheckedDesign } from '@/lib/designs/compile/checkDesignFile';

const version = (overrides: Partial<AdminDesignVersionDto>) => ({ live: false, publishedAt: null, ...overrides });
const checked = (details: CheckedDesign['design']['details']): CheckedDesign => ({
    design: { pack: { format: 1 } as never, problems: [], files: {}, details },
    files: new Map(),
    problems: [],
    fileBytes: 1234,
});
const circus = { name: 'Το τσίρκο', eventType: 'BAPTISM' as const, card: null };

describe('designVersionState', () => {
    it('is live, earlier or a draft', () => {
        expect(designVersionState(version({ live: true, publishedAt: '2026-12-28T10:00:00Z' }))).toBe('LIVE');
        expect(designVersionState(version({ publishedAt: '2026-12-28T10:00:00Z' }))).toBe('EARLIER');
        expect(designVersionState(version({}))).toBe('DRAFT');
    });
});

describe('isFirstPublish', () => {
    it('is the one that puts a new design in the hosts’ list', () => {
        expect(isFirstPublish({ status: 'DRAFT', liveVersion: null })).toBe(true);
        expect(isFirstPublish({ status: 'DRAFT' })).toBe(true);
        expect(isFirstPublish({ status: 'HIDDEN', liveVersion: null })).toBe(false);
        expect(isFirstPublish({ status: 'DRAFT', liveVersion: 1 })).toBe(false);
        expect(isFirstPublish({ status: 'ACTIVE', liveVersion: 1 })).toBe(false);
    });
});

describe('what is sent', () => {
    it('names a new design after its file, with an address no theme has', () => {
        const request = designCreateRequest(checked(circus), []);
        expect(request).toEqual({ name: 'Το τσίρκο', slug: 'to-tsirko', eventTypes: ['BAPTISM'] });
        expect(designCreateRequest(checked(circus), ['to-tsirko']).slug).not.toBe('to-tsirko');
    });

    it('takes the card’s colour and picture when the file has them', () => {
        const file = checked({ ...circus, card: { color: '#d62828', picture: 'p-0123456789abcdef0123' } as never });
        expect(designCreateRequest(file, []).cardColor).toBe('#d62828');
        expect(designVersionRequest(file)).toEqual({
            pack: { format: 1 },
            report: { errors: [], warnings: [] },
            fileBytes: 1234,
            cardPictureId: 'p-0123456789abcdef0123',
        });
        expect(designVersionRequest(checked(circus))).not.toHaveProperty('cardPictureId');
    });
});

describe('designReportText', () => {
    it('is a line for each problem, then each font', () => {
        expect(designReportText([{ code: 'eventType' }, { code: 'property', section: 'cover', detail: '.a' }], ['No font X.'])).toBe(
            'eventType\nproperty · cover · .a\nNo font X.',
        );
    });
});

describe('formatFileSize', () => {
    it('is in megabytes, written the reader’s way', () => {
        expect(formatFileSize('en', 1_572_864)).toBe('1.5 MB');
        expect(formatFileSize('el', 1_572_864)).toBe('1,5 MB');
    });
});
