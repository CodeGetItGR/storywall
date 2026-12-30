import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import type { PriceTableText } from '@/hooks/usePriceTableText';

export function PriceTableError({ error, text }: { error: unknown; text: PriceTableText }) {
    if (!error) return null;

    return (
        <div role="alert" className="rounded-lg bg-status-danger-wash px-3 py-2">
            <PlanProblemList lines={text.errorLines(error)} />
        </div>
    );
}
