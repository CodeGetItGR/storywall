import { GameSection } from '@/components/designs/GameSection';
import type { SheetProps } from '@/components/designs/proof/CountdownSheet';
import { PROOF_EVENT_ID } from '@/components/designs/proof/proofEvent';
import { useDesignWords } from '@/hooks/useDesignWords';

// The balloon game, with a clock of its own.
export function GameSheet({ words, still, ...section }: SheetProps) {
    const { secondsLeft } = useDesignWords();
    return <GameSection {...section} words={words} still={still} eventId={PROOF_EVENT_ID} secondsLeft={secondsLeft} />;
}
