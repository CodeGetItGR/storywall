import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { vi } from 'vitest';

import { storyAppConfig, storyHostMember, storyMember, storyUser } from '@/.storybook/fixtures';
import { circusEvent, circusHandlers, circusLayout } from '@/components/designs/feed/designedFeedData';
import { FeedDesignTop } from '@/components/feed/layout/FeedDesignTop';
import type { FeedTopProps } from '@/components/feed/layout/FeedTopFrame';
import { appConfigKeys } from '@/hooks/useAppConfig';
import { eventKeys } from '@/hooks/useEvent';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useFeedTop } from '@/hooks/useFeedTop';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import el from '@/messages/el.json';
import en from '@/messages/en.json';
import { AuthContext, type AuthContextValue } from '@/providers/AuthProvider';
import { EventContext, type EventContextValue } from '@/providers/EventProvider';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

// An invitation with a design made of files on a page of its own, for tests: the real hooks and drawings, with the server's
// answers from designedFeedData. A file that uses it mocks the two font modules, which only a build can read:
// '@/components/designs/playpenFont' and '@/components/saveMyDate/invitation/invitationFonts'.

export const designServer = setupServer(...circusHandlers());

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

// still: the viewer has movement off.
export function stubBrowser({ still = true }: { still?: boolean } = {}) {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    vi.stubGlobal('matchMedia', (media: string) => ({
        media,
        matches: still && media.includes('prefers-reduced-motion'),
        addEventListener() {},
        removeEventListener() {},
    }));
}

export type Viewer = 'guest' | 'host' | 'signedOut';

export type DesignedPage = Partial<Omit<FeedTopProps, 'view'>> & {
    as?: Viewer;
    event?: EventDetailResponseDto;
    layout?: FeedLayoutDto;
    lang?: 'el' | 'en';
    // The viewer's role isn't here yet.
    isLoading?: boolean;
};

const TITLE = <h1>The app&apos;s own cover</h1>;

function Page({ as, event, layout, ...props }: Required<Pick<DesignedPage, 'as' | 'event' | 'layout'>> & DesignedPage) {
    const view = useFeedTop(event, undefined, layout, as === 'signedOut');
    const moduleBlock = useFeedModuleBlockPart(event);
    return <FeedDesignTop view={view} mode="invitation" cover={TITLE} stories={null} rsvp={<p>The reply</p>} moduleBlock={moduleBlock} {...props} />;
}

type Around = Required<Pick<DesignedPage, 'as' | 'event' | 'lang' | 'isLoading'>>;

// What the app has around the page: the viewer, the event and the answers it has already.
export function aroundDesigned({ as, event, lang, isLoading }: Around) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(appConfigKeys.all, storyAppConfig);
    client.setQueryData(eventKeys.detail(event.id), event);
    const member = as === 'signedOut' ? null : as === 'host' ? storyHostMember : storyMember();
    const auth = { user: member && storyUser, isAuthenticated: member !== null, isBootstrapping: false } as AuthContextValue;
    const viewer = { activeEvent: event, activeMember: member, isHost: as === 'host', isLoading, contentAccessMode: 'standard' } as EventContextValue;
    const wrap = (children: ReactNode) => (
        <NextIntlClientProvider locale={lang} messages={lang === 'en' ? en : el} timeZone="Europe/Athens">
            <QueryClientProvider client={client}>
                <AuthContext.Provider value={auth}>
                    <EventContext.Provider value={viewer}>
                        <FeedEditorFlagProvider enabled>{children}</FeedEditorFlagProvider>
                    </EventContext.Provider>
                </AuthContext.Provider>
            </QueryClientProvider>
        </NextIntlClientProvider>
    );
    return { client, wrap };
}

export function drawDesigned({
    as = 'guest',
    event = circusEvent(),
    layout = circusLayout(),
    lang = 'el',
    isLoading = false,
    ...props
}: DesignedPage = {}) {
    const { wrap } = aroundDesigned({ as, event, lang, isLoading });
    const page = (over: DesignedPage = {}) => wrap(<Page as={as} event={event} layout={layout} {...props} {...over} />);
    const drawn = render(page());
    return { ...drawn, redraw: (over: DesignedPage) => drawn.rerender(page(over)) };
}

// The design's own sections on the page, in order.
export const drawnSections = () => [...document.querySelectorAll('[data-dz-section]')].map((section) => section.getAttribute('data-dz-section'));
export const sectionOf = (name: string) => document.querySelector<HTMLElement>(`[data-dz-section="${name}"]`);
