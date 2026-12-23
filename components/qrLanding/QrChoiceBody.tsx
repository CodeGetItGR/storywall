import { ChevronRight } from 'lucide-react';
import Image from 'next/image';

interface QrChoiceBodyProps {
    icon: string;
    title: string;
    line: string | null;
    // The arrow of a row that leads somewhere when tapped.
    hasArrow?: boolean;
}

// Plain rows split by thin lines, so the choices read as one short list.
export const QR_CHOICE_ROW_CLASS = 'flex w-full items-center gap-4 px-2 py-4 text-left';

// What every choice on a scanned event code's page shows: its icon, its name and a short line.
export function QrChoiceBody({ icon, title, line, hasArrow = false }: QrChoiceBodyProps) {
    return (
        <>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                <Image src={icon} alt={title} width={28} height={28} className="h-7 w-7 object-contain" unoptimized />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[15px] font-semibold text-ink">{title}</span>
                {line && <span className="mt-0.5 text-[13px] text-ink-muted">{line}</span>}
            </span>
            {hasArrow && <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden="true" />}
        </>
    );
}
