import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FeedNative } from '@/components/feed/layout/FeedLook';
import { FeedVendorsModule } from '@/components/feed/modules/FeedModuleContentBlocks';
import type { EventDetailResponseDto } from '@/lib/api/types';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => () => ({ name: 'Vendors' }) }));
vi.mock('@/hooks/useVendorList', () => ({ useVendorList: () => ({ vendors: [], isLoading: false, openVendor: vi.fn() }) }));
vi.mock('@/hooks/useAskDates', () => ({ useAskDates: () => ({ target: null, openForVendor: vi.fn() }) }));

const event = { id: 'e1', eventType: 'WEDDING' } as EventDetailResponseDto;

describe('FeedVendorsModule', () => {
    // feedLayout.css hides a block's band only while it holds nothing at all.
    it('leaves nothing on the page while no vendor is listed', () => {
        const { container } = render(
            <FeedNative>
                <FeedVendorsModule event={event} />
            </FeedNative>,
        );
        expect(container.querySelector('.feed-native')).toBeEmptyDOMElement();
    });
});
