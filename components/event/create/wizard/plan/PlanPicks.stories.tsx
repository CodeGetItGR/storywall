import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useMemo, useState } from 'react';

import { withAppContext } from '@/.storybook/appContext';
import { PlanStep } from '@/components/event/create/wizard/plan/PlanStep';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { SingleProduct } from '@/lib/site/combinations';
import { CreateEventFormContext, type CreateEventFormValue } from '@/providers/createEvent/CreateEventFormContext';

type StepProps = { start: string; missing?: SingleProduct[]; sold?: 'all' | 'withoutSocialFeed' };

// The plan step where every price comes from a price table, on a form that keeps what is ticked.
function PicksStep({ start, missing = [], sold = 'all' }: StepProps) {
    const [selectedCode, setSelectedCode] = useState(start);
    const value = useMemo(
        () =>
            ({
                eventPlans: sold === 'all' ? COMBINATION_PLANS : COMBINATION_PLANS.filter(({ product }) => product !== 'FEED' && product !== 'ALL'),
                modules: [],
                media: {},
                selectedCode,
                durationPicks: {},
                onSelectPlan: setSelectedCode,
                onSelectPlanDuration: setSelectedCode,
                isPlansLoading: false,
                missingProducts: missing,
                selectedEventType: 'WEDDING',
                trial: null,
            }) as unknown as CreateEventFormValue,
        [missing, selectedCode, sold],
    );
    return (
        <CreateEventFormContext.Provider value={value}>
            <div className="mx-auto max-w-140 bg-[#fffaf6] p-5">
                <PlanStep />
            </div>
        </CreateEventFormContext.Provider>
    );
}

const meta = {
    title: 'Event/PlanPicks',
    component: PicksStep,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PicksStep>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InvitationOnly: Story = { args: { start: 'WEDDING_INVITATION' } };

// Two together: the discount and the total.
export const Together: Story = { tags: ['visual-mobile-only'], args: { start: 'WEDDING_INVITATION_QR' } };

// Social Feed brings QR photos and the guest book, and asks how many guests.
export const SocialFeed: Story = { args: { start: 'WEDDING_ALL_200' } };

// The link asked for Social Feed, which this event type doesn't sell.
export const NotSold: Story = { tags: ['visual-mobile-only'], args: { start: 'WEDDING_INVITATION', missing: ['FEED'], sold: 'withoutSocialFeed' } };
