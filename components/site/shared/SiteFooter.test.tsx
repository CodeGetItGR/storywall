import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SiteFooter } from '@/components/site/shared/SiteFooter';
import { appConfigKeys } from '@/hooks/useAppConfig';
import type { Locale } from '@/i18n/config';
import type { AppCompanyDto } from '@/lib/api/types';
import type { SitePageKey } from '@/lib/site/links';
import el from '@/messages/el.json';
import en from '@/messages/en.json';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

vi.mock('@/lib/api/client', () => ({ api: { publicGet: () => new Promise(() => {}) } }));

const COMPANY: AppCompanyDto = { name: 'Δοκιμή ΙΚΕ', supportEmail: 'help@example.com', vatNumber: '123456789', gemiNumber: '987654321000' };

type Setup = {
    company?: AppCompanyDto | null;
    // The server couldn't read them, and the browser could.
    fromBrowser?: boolean;
    page?: SitePageKey;
    locale?: Locale;
};

function mount({ company, fromBrowser = false, page = 'home', locale = 'el' }: Setup = {}) {
    const client = new QueryClient();
    if (fromBrowser) client.setQueryData(appConfigKeys.all, { company, newsletter: { enabled: false } });
    const settings = fromBrowser || company === undefined ? null : { company, newsletter: null };
    return render(
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
                <LandingMotionProvider>
                    <SiteFooter liveOccasions={['WEDDING']} packagesHref="#paketa" page={page} settings={settings} />
                </LandingMotionProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

describe('SiteFooter', () => {
    it.each([false, true])('shows the company details (asked for by the browser: %s)', (fromBrowser) => {
        mount({ company: COMPANY, fromBrowser });
        expect(screen.getByText('© 2026 StoryWall · Δοκιμή ΙΚΕ · ΑΦΜ 123456789 · ΓΕΜΗ 987654321000')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'help@example.com' })).toHaveAttribute('href', 'mailto:help@example.com');
    });

    it('drops a missing detail with its separator', () => {
        mount({ company: { ...COMPANY, name: null, vatNumber: null }, locale: 'en' });
        expect(screen.getByText('© 2026 StoryWall · Company Reg. No. 987654321000')).toBeInTheDocument();
    });

    it.each([undefined, null])('shows no placeholder without company details (%s)', (company) => {
        const { container } = mount({ company });
        expect(screen.getByText('© 2026 StoryWall')).toBeInTheDocument();
        expect(screen.queryByText('Επικοινωνία', { selector: 'b' })).toBeNull();
        expect(container.textContent).not.toMatch(/[[\]]/);
    });

    it('links live pages and writes the others as plain text', () => {
        mount();
        expect(screen.getByRole('link', { name: 'Social Feed' })).toHaveAttribute('href', '/el/social-feed');
        expect(screen.getByText('Ψηφιακό ευχολόγιο').closest('a')).toBeNull();
        expect(screen.getByRole('link', { name: 'Γάμος' })).toHaveAttribute('href', '/el/gamos');
        expect(screen.getByText('Βάπτιση').closest('a')).toBeNull();
        expect(screen.queryByText('Εταιρικά Πάρτι')).toBeNull();
        for (const link of screen.getAllByRole('link')) expect(link.getAttribute('href')).not.toMatch(/^#?$/);
    });

    it('has every legal link in its language, cookie settings and the pause button', () => {
        mount();
        const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
        for (const path of ['terms', 'privacy', 'cookies', 'withdrawal-terms', 'community-guidelines']) expect(hrefs).toContain(`/el/legal/${path}`);
        expect(hrefs).toContain('/el/contact');
        expect(hrefs).toContain('/report-content');
        expect(screen.getByRole('button', { name: 'Ρυθμίσεις cookies' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Παύση κινήσεων' })).toBeInTheDocument();
    });

    it("says the same line under the logo on every page", () => {
        mount();
        expect(screen.getByText('Προσκλητήριο, φωτογραφίες και ευχές για κάθε εκδήλωση.')).toBeInTheDocument();
        cleanup();
        mount({ page: 'qr' });
        expect(screen.getByText('Προσκλητήριο, φωτογραφίες και ευχές για κάθε εκδήλωση.')).toBeInTheDocument();
    });
});
