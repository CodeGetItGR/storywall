import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { storyValues } from '@/lib/designs/values/story';

// How the couple met, and the proposal.
export function DesignStory({ section, base, words, isHost }: SavedDrawing<'ourStoryProposal'>) {
    return <DesignSection {...base} values={storyValues(section, words, base.lang, isHost)} />;
}
