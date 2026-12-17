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

export function isEventRoute(pathname: string) {
    return pathname === routes.feed || pathname.startsWith(routes.feed + '/') || pathname.startsWith('/post/') || pathname.startsWith('/events/');
}

// Home, profile and notifications sit outside any one event, so they get no event navigation.
export function isAccountRoute(pathname: string) {
    return [routes.home, routes.profile, routes.notifications].some((href) => isPathActive(pathname, href));
}

// Checkout (review, success, cancelled) is a step before the event, so it shows no event bar or Overview button.
export function isCheckoutRoute(pathname: string) {
    return /^\/events\/[^/]+\/checkout(\/|$)/.test(pathname);
}

// Pages with no event bar and no Overview button: account pages and checkout.
export function isBarlessRoute(pathname: string) {
    return isAccountRoute(pathname) || isCheckoutRoute(pathname);
}

export function isFeedRoute(pathname: string) {
    // The demo event's feed sits at /demo/{eventType}/feed, outside the /events tree.
    return pathname === routes.feed || pathname.startsWith(routes.feed + '/') || /^\/(events|demo)\/[^/]+\/feed(\/|$)/.test(pathname);
}

// The professional's own page (KAN-320): it gets its own bar, its sections around Home.
export function isBusinessRoute(pathname: string) {
    return isPathActive(pathname, routes.business);
}

// One event's own pages (KAN-320): /events/{id}/…, the demo event's /demo/{eventType}/…, and a post. They draw the
// event's bar; other pages outside an event draw none, except /business.
export function isEventPageRoute(pathname: string) {
    return /^\/events\/(?!new(\/|$))[^/]+(\/|$)/.test(pathname) || /^\/demo\/[^/]+\//.test(pathname) || pathname.startsWith('/post/');
}
