import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode, useContext, useEffect, useState } from 'react';
import { expect, vi } from 'vitest';

import type { StoryAppContext } from '@/.storybook/appContext';
import { storyAppConfig, storyUser } from '@/.storybook/fixtures';
import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import { newQueryClient, settle, stubBrowser, TestApp } from '@/components/feed/edit/feedEditTopTestKit';
import { eventPlan } from '@/lib/__fixtures__/eventPlans';
import { FEED_TOUR_SEEN_KEY } from '@/lib/feedEditTour';
import { browserStorage, markEditorTourSeen } from '@/lib/invitation/editorTour';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import type { InvitationTrialDto } from '@/lib/invitationTrial/types';
import { AuthContext } from '@/providers/AuthProvider';

// The visitor's pages against a server that keeps their invitations as guestwall-be does, and the browser's own address.

const LIVE = '2099-01-01T00:00:00Z';
const { design, document } = storyTheme();
export const publicTheme = (eventType = 'WEDDING'): InvitationThemePublicDto => ({
    slug: 'olive',
    name: 'Olive',
    eventType,
    design,
    document,
    assetUrls: {},
});

type StoredTrial = InvitationTrialDto & { key: string };
type Refusal = { status: number; errorCode?: number };
type Call = { method: string; path: string; key: string | null; body: unknown };

export function fakeTrialServer({ eventType = 'WEDDING' } = {}) {
    stubBrowser();
    const trials = new Map<string, StoredTrial>();
    const calls: Call[] = [];
    // The next answers to a request, before it is served.
    const refusals: Record<string, Refusal[]> = {};
    const state = { user: null as string | null, themeIsHidden: false };
    let owners: Record<string, string | null> = {};

    const seed = (overrides: Partial<StoredTrial> = {}, owner: string | null = null) => {
        const id = overrides.id ?? 't-1';
        const trial = {
            token: null,
            eventId: null,
            eventType,
            revision: 0,
            expiresAt: LIVE,
            owned: owner !== null,
            uploadsAccepted: false,
            themeSlug: 'olive',
            document,
            design,
            imageUrls: {},
            coverUrl: null,
            key: `key-${id}`,
            ...overrides,
            id,
        } as StoredTrial;
        trials.set(id, trial);
        owners = { ...owners, [id]: owner };
        return trial;
    };
    const answer = ({ key: _key, ...dto }: StoredTrial, token: string | null = null) => ({ ...dto, token });

    const serve = (method: string, path: string, key: string | null, body: unknown): [number, unknown] => {
        const [, id, action] = /^\/api\/invitation-trials(?:\/([^/]+))?(?:\/(\w+))?$/.exec(path) ?? [];
        if (path.startsWith('/api/invitation-trials')) {
            if (!id && method === 'GET') return [200, [...trials.values()].filter((trial) => state.user && owners[trial.id] === state.user)];
            if (!id) {
                const trial = seed({ ...(body as object), id: `t-${trials.size + 1}` }, state.user);
                return [201, answer(trial, state.user ? null : trial.key)];
            }
            const trial = trials.get(id);
            const owner = owners[id];
            if (!trial || (owner ? owner !== state.user : key !== trial.key)) return [404, { status: 404 }];
            if (method === 'GET') return [200, answer(trial)];
            if (action === 'claim') {
                owners[id] = state.user;
                trial.owned = true;
                return [200, answer(trial)];
            }
            if (action === 'images') {
                const form = body as FormData;
                if (!state.user && !trial.uploadsAccepted && form.get('adultConfirmed') !== 'true') return [400, { status: 400, errorCode: 5244 }];
                trial.uploadsAccepted = true;
                const mediaId = `m-${calls.length}`;
                trial.imageUrls = { ...trial.imageUrls, [mediaId]: `/${mediaId}.jpg` };
                return [201, { mediaId, url: `/${mediaId}.jpg`, width: 10, height: 10 }];
            }
            const { revision, ...content } = body as { revision: number };
            if (revision !== trial.revision) return [409, { status: 409, errorCode: 5208 }];
            Object.assign(trial, content, { revision: revision + 1 });
            return [200, { revision: trial.revision, expiresAt: LIVE }];
        }
        if (path === '/api/invitation-themes/olive' && !state.themeIsHidden) return [200, publicTheme(eventType)];
        if (path.startsWith('/api/invitation-themes/')) return [404, { status: 404 }];
        if (path === '/api/plan-tiers') return [200, [eventPlan('INV', ['save_my_date', 'rsvp', 'schedule', 'wishlist', 'gallery'])]];
        if (path === '/api/config') return [200, storyAppConfig];
        if (path.startsWith('/api/legal/')) return [200, { version: '7', title: '', content: '' }];
        return [200, []];
    };

    vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://test');
            const method = init?.method ?? 'GET';
            const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : init?.body;
            const key = new Headers(init?.headers).get('X-Invitation-Draft-Token');
            calls.push({ method, path: url.pathname, key, body });
            const refused = refusals[`${method} ${url.pathname}`]?.shift();
            const [status, content] = refused ? [refused.status, refused] : serve(method, url.pathname, key, body);
            return new Response(JSON.stringify(content), { status, headers: { 'Content-Type': 'application/json' } });
        }),
    );

    return {
        trials,
        calls,
        state,
        seed,
        refuse: (request: string, ...answers: Refusal[]) => (refusals[request] = answers),
        sent: (method: string, path: RegExp) => calls.filter((call) => call.method === method && path.test(call.path)),
    };
}

type VisitOptions = { address: string; user?: StoryAppContext['user']; children: ReactNode };

// Signing in later leaves the tree as it is: rendering TestApp again would start it over.
let signInAs: (user: StoryAppContext['user']) => void;

function SignedInAs({ user: first, children }: { user: StoryAppContext['user']; children: ReactNode }) {
    const auth = useContext(AuthContext)!;
    const [user, setUser] = useState(first);
    useEffect(() => {
        signInAs = setUser;
    }, []);
    return <AuthContext.Provider value={{ ...auth, user: user ?? null, isAuthenticated: Boolean(user) }}>{children}</AuthContext.Provider>;
}

// Whatever the address opens is on screen: the guide, the editor or a message.
export async function opened() {
    await waitFor(() => expect(window.document.querySelector('[data-editor-section], [role="dialog"], [role="alert"], h1')).not.toBeNull(), {
        timeout: 5000,
    });
    await settle(100);
}

export async function visit({ address, user = null, children }: VisitOptions) {
    // The tour opens by itself once.
    markEditorTourSeen(browserStorage(), FEED_TOUR_SEEN_KEY);
    window.history.pushState(null, '', address);
    const client = newQueryClient();
    const view = render(
        <TestApp app={{ event: null, member: null }} client={client}>
            <SignedInAs user={user}>{children}</SignedInAs>
        </TestApp>,
    );
    await settle(100);
    return {
        ...view,
        // As AuthProvider: the query cache is emptied.
        signIn: async () => {
            act(() => {
                client.clear();
                signInAs(storyUser);
            });
            await settle(100);
        },
    };
}

export const press = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
    await settle(100);
};
