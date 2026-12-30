import type { FaqEntry } from '@/lib/structuredData';

const PRICE_SENTENCE = '{price}. ';

// A page's questions with the price filled in. Without a price the sentence that quotes it goes, and the rest of the
// answer stays.
export function siteFaqItems(items: FaqEntry[], price: string | null): FaqEntry[] {
    return items.map(({ q, a }) => ({ q, a: price ? a.replaceAll('{price}', price) : a.replaceAll(PRICE_SENTENCE, '') }));
}
