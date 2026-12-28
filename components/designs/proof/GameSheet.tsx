import { GameSection } from '@/components/designs/GameSection';
import type { SheetProps } from '@/components/designs/proof/CountdownSheet';
import { PROOF_EVENT_ID } from '@/components/designs/proof/proofEvent';
import { PROOF_WORDS } from '@/components/designs/proof/proofWords';

// The balloon game, with a clock of its own.
export function GameSheet({ words, still, ...section }: SheetProps) {
    return <GameSection {...section} words={words} still={still} eventId={PROOF_EVENT_ID} secondsLeft={PROOF_WORDS.secondsLeft[section.lang]} />;
}
