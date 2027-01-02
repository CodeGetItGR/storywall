'use client';

import { useTranslations } from 'next-intl';

import { LeaveModal } from '@/components/admin/eventTypes/LeaveModal';
import { ModuleCard } from '@/components/admin/eventTypes/modules/ModuleCard';
import { ModuleNamesDrawer } from '@/components/admin/eventTypes/modules/ModuleNamesDrawer';
import { VendorSettingsDrawer } from '@/components/admin/eventTypes/modules/VendorSettingsDrawer';
import { TabSaveBar } from '@/components/admin/eventTypes/TabSaveBar';
import { MainButton, QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import { useFreshDrawer } from '@/hooks/useFreshDrawer';
import { useModulesTab } from '@/hooks/useModulesTab';
import type { EventTypeConvention, EventTypeModuleChoicesDto } from '@/lib/api/types';

export function ModulesTab({ eventTypeKey, choices }: { eventTypeKey: EventTypeConvention; choices: EventTypeModuleChoicesDto }) {
    const t = useTranslations('AdminPage');
    const tab = useModulesTab(eventTypeKey, choices);
    const drawer = useFreshDrawer<'names' | 'vendors'>();

    function openNames() {
        drawer.open('names');
    }

    function openVendors() {
        drawer.open('vendors');
    }

    const Drawer = drawer.opened?.subject === 'vendors' ? VendorSettingsDrawer : ModuleNamesDrawer;

    return (
        <>
            <div className="grid items-start gap-4 lg:grid-cols-2">
                {/* Invitation */}
                <ModuleCard
                    card="invitation"
                    always={tab.always('invitation')}
                    rows={tab.rows('invitation')}
                    isLocked={tab.bar.isSaving}
                    onFlipAction={tab.flip}
                />
                {/* Social Feed */}
                <ModuleCard
                    card="socialFeed"
                    always={tab.always('socialFeed')}
                    rows={tab.rows('socialFeed')}
                    isLocked={tab.bar.isSaving}
                    onFlipAction={tab.flip}
                    onVendorSettingsAction={openVendors}
                    action={<QuietButton onClick={openNames}>{t('eventTypesPage.modules.rename')}</QuietButton>}
                />
            </div>

            {/* Save */}
            {tab.bar.isShown && (
                <TabSaveBar
                    summary={tab.bar.summary}
                    notices={[]}
                    problems={tab.bar.problems}
                    isSaving={tab.bar.isSaving}
                    onCancelAction={tab.bar.undo}
                >
                    <MainButton onClick={tab.bar.save} disabled={tab.bar.isSaving}>
                        {t('save')}
                    </MainButton>
                </TabSaveBar>
            )}

            {/* Names, and the vendors' settings */}
            {drawer.opened && (
                <Drawer
                    key={drawer.opened.id}
                    eventTypeKey={eventTypeKey}
                    open={drawer.isOpen}
                    onCloseAction={drawer.close}
                    onClosedAction={drawer.drop}
                />
            )}

            {/* Leaving with something changed */}
            <LeaveModal guard={tab.leaveGuard} />
        </>
    );
}
