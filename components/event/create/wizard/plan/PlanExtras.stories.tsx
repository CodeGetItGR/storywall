import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale, useTranslations } from 'next-intl';
import { fn } from 'storybook/test';

import { PlanExtras } from '@/components/event/create/wizard/plan/PlanExtras';
import { pricedExtraIcon, usePricedExtraCopy } from '@/hooks/usePricedExtraCopy';
import type { Locale } from '@/i18n/config';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import { invitationExtras, type PricedExtraId } from '@/lib/invitationExtras';
import { formatLandingAmount } from '@/lib/landingPricing';

// The list as the invitation's card shows it, with these extras ticked.
function ExtrasStory({ ticked, savingMinor = 0 }: { ticked: PricedExtraId[]; savingMinor?: number }) {
    const t = useTranslations('PriceBreakdown');
    const tPlan = useTranslations('CreateEventPage.wizard.plan');
    const locale = useLocale() as Locale;
    const copy = usePricedExtraCopy();
    const view = invitationExtras(COMBINATION_PLANS, ticked)!;
    const saving = view.savingMinor || savingMinor;
    return (
        <div className="flex max-w-100 flex-col gap-4.5 bg-white p-5">
            <PlanExtras
                extras={{
                    heading: copy.heading,
                    rows: view.extras.map(({ id, state, amountMinor, currency }) => ({
                        id,
                        name: copy.name(id),
                        icon: pricedExtraIcon(id),
                        tag: copy.tag(state === 'included' ? null : amountMinor, currency),
                        checked: state !== 'offered',
                        isLocked: state === 'included',
                    })),
                    chips: ticked.includes('socialFeed')
                        ? [100, 200].map((count) => ({ planCode: String(count), label: tPlan('upTo', { count }), selected: count === 100 }))
                        : [],
                    sizesHeading: tPlan('heading'),
                    sizesLabel: null,
                    total:
                        ticked.length > 0
                            ? {
                                  label: t('total'),
                                  amount: formatLandingAmount(view.totalMinor, view.currency, locale),
                                  saving: saving > 0 ? copy.saving(saving, view.currency) : null,
                              }
                            : null,
                }}
                onToggle={fn()}
                onSelectSize={fn()}
                onSizeKeyDown={fn()}
            />
        </div>
    );
}

const meta = {
    title: 'Event/PlanExtras',
    component: ExtrasStory,
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ExtrasStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NothingTicked: Story = { tags: ['visual-mobile-only'], args: { ticked: [] } };

export const TwoTicked: Story = { tags: ['visual-mobile-only'], args: { ticked: ['qr', 'wishbook'] } };

export const SocialFeedTicked: Story = { tags: ['visual-mobile-only'], args: { ticked: ['socialFeed'], savingMinor: 2500 } };
