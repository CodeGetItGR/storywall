'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { CREATE_EVENT_WIZARD_HEADING_ID } from '@/components/event/create/wizard/createEventWizardIds';
import { PlanCard } from '@/components/event/create/wizard/plan/PlanCard';
import { PlanExtras } from '@/components/event/create/wizard/plan/PlanExtras';
import { PlanExtrasTotal } from '@/components/event/create/wizard/plan/PlanExtrasTotal';
import { PlanPicks } from '@/components/event/create/wizard/plan/PlanPicks';
import { PlanProducts } from '@/components/event/create/wizard/plan/PlanProducts';
import { PlanSizeChips } from '@/components/event/create/wizard/plan/PlanSizeChips';
import { PlansSheet } from '@/components/event/create/wizard/plan/PlansSheet';
import { PlanTrialNoPlans } from '@/components/event/create/wizard/plan/PlanTrialNotes';
import { LoadingState } from '@/components/ui/LoadingState';
import { useCreateEventPlansSheet } from '@/hooks/useCreateEventPlansSheet';
import { useCreateEventWizardPlanStep } from '@/hooks/useCreateEventWizardPlanStep';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

// Step 2: what to buy, for how many guests, and what it costs. While an older plan is on sale for the event type: its
// products, their sizes, the plan that fits, and a way to see every plan.
export function PlanStep() {
    const t = useTranslations('CreateEventPage.wizard.plan');
    const tPage = useTranslations('CreateEventPage');
    const sizesHeadingId = useId();
    const { isLoading, isEmpty, heading, missing, picks, sizesHeading, sizesLabel, canCompare, products, chips, card, extras, ...step } =
        useCreateEventWizardPlanStep();
    // Publishing a design made before there was an event.
    const { trial } = useCreateEventForm();
    const sheet = useCreateEventPlansSheet();

    return (
        <div className="flex flex-col gap-6.5 pt-2">
            {/* Heading */}
            <h1 id={CREATE_EVENT_WIZARD_HEADING_ID} className="font-editorial text-[28px] leading-[1.15] tracking-[-0.02em] text-ink">
                {heading}
            </h1>

            {isLoading && <LoadingState label={tPage('loadingPlans')} className="rounded-xl bg-white p-6" />}
            {!isLoading && isEmpty && (
                <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-600">{trial ? <PlanTrialNoPlans /> : tPage('noPlans')}</p>
            )}

            {!isLoading && !isEmpty && (
                <>
                    {/* Not sold for this event */}
                    {missing && <p className="rounded-xl bg-[#f6f1ec] p-4 text-sm text-ink">{missing}</p>}

                    {/* Products to tick */}
                    {picks && <PlanPicks picks={picks} labelledBy={CREATE_EVENT_WIZARD_HEADING_ID} />}

                    {/* Products */}
                    {products.length > 0 && (
                        <PlanProducts
                            products={products}
                            labelledBy={CREATE_EVENT_WIZARD_HEADING_ID}
                            onSelect={step.onSelectProduct}
                            onKeyDown={step.onProductKeyDown}
                        />
                    )}

                    {/* Sizes */}
                    {chips.length > 0 && (
                        <div className="flex flex-col gap-3">
                            {sizesHeading && (
                                <h2 id={sizesHeadingId} className="text-[17px] font-bold text-ink">
                                    {sizesHeading}
                                </h2>
                            )}
                            <PlanSizeChips
                                chips={chips}
                                labelledBy={sizesLabel ? undefined : sizesHeading ? sizesHeadingId : CREATE_EVENT_WIZARD_HEADING_ID}
                                label={sizesLabel ?? undefined}
                                onSelect={step.onSelectPlan}
                                onKeyDown={step.onChipKeyDown}
                            />
                        </div>
                    )}

                    {/* Plan */}
                    {card && (
                        <PlanCard
                            card={card}
                            extras={
                                picks ? (
                                    <PlanExtrasTotal total={picks.total} />
                                ) : (
                                    extras && (
                                        <PlanExtras
                                            extras={extras}
                                            onToggle={step.onToggleExtra}
                                            onSelectSize={step.onSelectPlan}
                                            onSizeKeyDown={step.onChipKeyDown}
                                        />
                                    )
                                )
                            }
                            onDurationChange={step.onDurationChange}
                        />
                    )}

                    {/* Compare */}
                    {canCompare && (
                        <button
                            type="button"
                            onClick={sheet.open}
                            className="mx-auto h-11 px-4 text-[15px] font-bold text-ink underline underline-offset-[3px] focus-ring"
                        >
                            {t('compare')}
                        </button>
                    )}
                    <PlansSheet />
                </>
            )}
        </div>
    );
}
