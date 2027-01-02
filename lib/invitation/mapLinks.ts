// A place's map link when the host didn't paste their own: a Google Maps
// search for its name and address.
export function mapsUrl(name: string, address: string): string {
    const query = [name, address].filter(Boolean).join(', ').trim();
    return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : 'https://maps.google.com';
}

// The host's own link of a saved place: '' when what is saved is only the search, for whatever name it was made.
export function ownMapLink(saved: string | null | undefined): string {
    const link = saved?.trim() ?? '';
    return /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[^&]*$/.test(link) ? '' : link;
}

// A place's map link: the host's own, or the search. Empty when there is no place to open.
export function placeMapUrl(link: string, name: string, address: string): string {
    if (link.trim()) return link;
    return name.trim() || address.trim() ? mapsUrl(name, address) : '';
}

// Hosts often type a website without https://.
export function websiteUrl(website: string): string {
    const trimmed = website.trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed.replace(/^\/+/, '')}`;
}
