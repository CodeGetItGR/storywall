import { routes } from '@/lib/routes';

export function isPathActive(pathname: string, href: string, searchParams = '') {
    const [itemPathname, itemSearchParams] = href.split('?');

    if (itemSearchParams) {
        return pathname === itemPathname && searchParams === itemSearchParams;
    }

    if (pathname === itemPathname && new URLSearchParams(searchParams).has('tab')) {
        return false;
    }

    return pathname === itemPathname || pathname.startsWith(itemPathname + '/');
}

// One menu can hold an item and its child page (/manage and /manage/qr): only the
// longest matching href counts as active, so the parent isn't highlighted too.
export function mostSpecificActiveHref(pathname: string, hrefs: string[], searchParams = ''): string | null {
    let best: string | null = null;
    for (const href of hrefs) {
        if (!isPathActive(pathname, href, searchParams)) continue;
        if (best === null || href.split('?')[0].length > best.split('?')[0].length) best = href;
    }
    return best;
}

export function isEventRoute(pathname: string) {
    return pathname === routes.feed || pathname.startsWith(routes.feed + '/') || pathname.startsWith('/post/') || pathname.startsWith('/events/');
}

// Home, profile and notifications sit outside any one event, so they get no event navigation.
export function isAccountRoute(pathname: string) {
    return [routes.home, routes.profile, routes.notifications].some((href) => isPathActive(pathname, href));
}

export function isFeedRoute(pathname: string) {
    // The demo event's feed sits at /demo/{eventType}/feed, outside the /events tree.
    return pathname === routes.feed || pathname.startsWith(routes.feed + '/') || /^\/(events|demo)\/[^/]+\/feed(\/|$)/.test(pathname);
}

// One event's own pages (KAN-320): /events/{id}/…, the demo event's /demo/{eventType}/…, and a post. Pages outside an
// event, such as /business or the new event wizard, keep the old tab bar even while an event is active.
export function isEventPageRoute(pathname: string) {
    return /^\/events\/(?!new(\/|$))[^/]+(\/|$)/.test(pathname) || /^\/demo\/[^/]+\//.test(pathname) || pathname.startsWith('/post/');
}
