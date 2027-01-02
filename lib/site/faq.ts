import type { FaqEntry } from '@/lib/structuredData';

const PRICE_SENTENCE = '{price}. ';

// A page's questions with the price filled in. Without a price the sentence that quotes it goes, and the rest of the
// answer stays.
export function siteFaqItems(items: FaqEntry[], price: string | null): FaqEntry[] {
    return items.map(({ q, a }) => ({ q, a: siteFaqAnswer(a, price) }));
}

export function siteFaqAnswer(answer: string, price: string | null): string {
    return price ? answer.replaceAll('{price}', price) : answer.replaceAll(PRICE_SENTENCE, '');
}

export function quotesPrice(answer: string): boolean {
    return answer.includes('{price}');
}
