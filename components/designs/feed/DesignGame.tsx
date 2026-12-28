import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { GameSection } from '@/components/designs/GameSection';

// The balloon game, with a clock of its own.
export function DesignGame({ base, words, app, design: { event }, still }: FeedDrawing) {
    return <GameSection {...base} words={words} still={still} eventId={event.id} secondsLeft={app.secondsLeft} />;
}
