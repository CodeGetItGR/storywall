import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InstallAppBanner } from './InstallAppBanner';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/pwa/IosInstallGuide', () => ({ IosInstallGuide: () => null }));
const install = vi.fn();
vi.mock('@/hooks/usePwaInstall', () => ({ usePwaInstall: () => ({ canInstall: true, install, iosGuideOpen: false, closeIosGuide: vi.fn() }) }));

describe('InstallAppBanner', () => {
    beforeEach(() => window.localStorage.clear());
    afterEach(cleanup);

    it('takes only the room left in the row over the cover, and lets taps beside it through', () => {
        const { container } = render(<InstallAppBanner inRow />);
        expect(container.firstChild).toHaveClass('min-w-0', 'flex-1', 'pointer-events-none!');
        expect(screen.getByText('banner.title').parentElement).toHaveClass('w-fit', 'max-w-full');
    });

    it.each([true, false])('installs, and leaves its tip when it is closed (in the row: %s)', (inRow) => {
        render(<InstallAppBanner inRow={inRow} />);
        fireEvent.click(screen.getByRole('button', { name: 'install' }));
        expect(install).toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'dismiss' }));
        expect(screen.getByRole('status')).toHaveTextContent('banner.tip');
    });
});
