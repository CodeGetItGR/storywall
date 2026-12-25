import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GalleryScreen } from '@/components/gallery/GalleryScreen';

const mocks = vi.hoisted(() => ({ modalProps: vi.fn() }));

vi.mock('@/hooks/useGalleryFrameSetting', () => ({ useGalleryFrameSetting: () => null }));
vi.mock('@/hooks/useModuleCopy', () => {
    const copy = (moduleKey: string) => ({ name: moduleKey, description: `${moduleKey} description`, cardLabel: moduleKey, Icon: () => null });
    return {
        useModuleCopy: () => copy,
        useActiveModuleCopy: copy,
        useModuleCopyResolver: () => (_eventType: unknown, moduleKey: string) => copy(moduleKey),
    };
});
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('@/components/reports/ReportTargetModal', () => ({
    ReportTargetModal: (props: Record<string, unknown>) => {
        mocks.modalProps(props);
        return null;
    },
}));
vi.mock('@/components/gallery/GalleryViewer', () => ({ GalleryViewer: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/components/gallery/GalleryArchiveDownloadModal', () => ({ GalleryArchiveDownloadModal: () => null }));
vi.mock('@/components/gallery/GalleryMediaGrid', () => ({ GalleryMediaGrid: () => null }));
vi.mock('@/components/gallery/GallerySelectionActions', () => ({ GallerySelectionActions: () => null }));
vi.mock('@/components/gallery/GallerySelectionBar', () => ({ GallerySelectionBar: () => null }));
vi.mock('@/components/gallery/GalleryUploadSection', () => ({ GalleryUploadSection: () => null }));
vi.mock('@/components/tools/ModuleNotice', () => ({ ModuleNotice: () => null }));
vi.mock('@/components/tools/ModulePageShell', () => ({ ModulePageShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/components/ui/ConfirmActionModal', () => ({ ConfirmActionModal: () => null }));
// A full event: the page is not a lite event's home.
vi.mock('@/hooks/useLiteHome', () => ({ useLiteHome: () => ({ isHome: false }) }));
vi.mock('@/components/routing/EventRouteGate', () => ({ useEventRouteContext: () => ({ eventId: 'event-1', isHost: false }) }));
vi.mock('@/hooks/useGalleryPrint', () => ({
    usePrintAvailability: () => ({ available: false, photographers: [] }),
    useGalleryPrint: () => ({ available: false, pickCount: 0, sheetOpen: false, notice: null, error: null, viewerToggle: null }),
}));
vi.mock('@/hooks/useGalleryScreen', () => ({
    useGalleryScreen: () => ({
        activeEvent: { id: 'event-1', title: 'E' },
        eventId: 'event-1',
        isHost: false,
        isDeleted: false,
        galleryEnabled: true,
        canUpload: false,
        showArchiveDownload: false,
        showGalleryActions: false,
        selectedFiles: [],
        selectedSize: 0,
        media: [],
        gallerySelection: { selectionMode: false, selectedIds: new Set(), selectedCount: 0 },
        uploadMediaBatch: {},
        originalMedia: {},
        deleteMedia: {},
        selectedMedia: { id: 'media-9', eventId: 'event-1', anonymousUploaderName: null },
        canReportMedia: true,
        reportOpen: true,
        openReport: vi.fn(),
        closeReport: vi.fn(),
    }),
}));

describe('GalleryScreen report dialog', () => {
    afterEach(cleanup);

    it('reports the selected media above the viewer', () => {
        render(<GalleryScreen />);
        expect(mocks.modalProps).toHaveBeenCalledWith(
            expect.objectContaining({ targetType: 'MEDIA', targetId: 'media-9', eventId: 'event-1', layer: 'overStory', open: true }),
        );
    });
});
