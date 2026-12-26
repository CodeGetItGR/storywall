// Records which message keys a story reads, for the visual check. The check's capture sets
// window.__visualMessageReads before Storybook loads; outside a capture the catalogs are handed out as they are.
//
// A read of a string records its path ("el.PostCard.moreOptions"). Listing an object's keys records the whole
// object ("el.PostCard.*"). The check uses the values at those paths to tell whether a copy change can reach the story.

declare global {
    interface Window {
        __visualMessageReads?: Set<string>;
    }
}

const proxies = new WeakMap<object, object>();

function record(path: string) {
    window.__visualMessageReads?.add(path);
}

function traced<T extends object>(node: T, path: string): T {
    const known = proxies.get(node);
    if (known) return known as T;
    const proxy = new Proxy(node, {
        get(target, key, receiver) {
            const value: unknown = Reflect.get(target, key, receiver);
            if (typeof key !== 'string') return value;
            const child = `${path}.${key}`;
            if (value !== null && typeof value === 'object') return traced(value, child);
            record(child);
            return value;
        },
        has(target, key) {
            if (typeof key === 'string') record(`${path}.${key}`);
            return Reflect.has(target, key);
        },
        ownKeys(target) {
            record(`${path}.*`);
            return Reflect.ownKeys(target);
        },
    });
    proxies.set(node, proxy);
    return proxy;
}

// `name` is the catalog's language, the first part of every recorded path.
export function traceMessages<T extends object>(catalog: T, name: string): T {
    if (typeof window === 'undefined' || !window.__visualMessageReads) return catalog;
    return traced(catalog, name);
}
