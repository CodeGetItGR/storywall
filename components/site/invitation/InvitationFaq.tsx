import { PriceAnswer } from '@/components/site/invitation/PriceAnswer';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { quotesPrice, siteFaqItems } from '@/lib/site/faq';
import type { SitePrice } from '@/lib/site/prices';
import type { FaqEntry } from '@/lib/structuredData';

// price: the one the page opens with. Search data quotes it, whatever event type the visitor picks.
export function InvitationFaq({ price, t }: { price: SitePrice | null; t: InvitationText }) {
    const items = t.raw('faq.items') as FaqEntry[];
    const from = t.raw('faq.priceFrom') as string;
    const answers = items.flatMap(({ a }, index) => (quotesPrice(a) ? [[index, <PriceAnswer answer={a} from={from} key={index} />]] : []));

    return (
        <SiteFaq
            answers={Object.fromEntries(answers)}
            heading={t.rich('faq.heading', INVITATION_RICH)}
            items={siteFaqItems(items, price && (price.from ? from.replace('{amount}', price.label) : price.label))}
            size="product"
        />
    );
}
