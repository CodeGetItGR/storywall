'use client';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useSiteSelection } from '@/hooks/useSiteSelection';
import { cn } from '@/lib/utils';

// saving: "You save {amount}".
export function ExtrasBundlePrice({ from, saving }: { from: string; saving: string }) {
    const { bundle } = useSiteSelection().prices;
    if (!bundle) return null;

    return (
        <p className="flex flex-col items-end gap-1">
            {bundle.before && <s className="text-[17px] leading-[1.5] text-[#767676]">{bundle.before}</s>}
            <span className={cn(SITE_SERIF, 'text-[20px] leading-none text-[#555]')}>
                {bundle.now.from && `${from} `}
                <b className="text-[46px] text-[#141414]">{bundle.now.label}</b>
            </span>
            {bundle.saving && (
                <span className="rounded-[8px] bg-[#e6f6ef] px-2.5 py-1.25 text-[14px] leading-none font-bold text-[#23804a]">
                    {saving.replace('{amount}', bundle.saving)}
                </span>
            )}
        </p>
    );
}
