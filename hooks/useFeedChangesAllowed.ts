'use client';

import { useContentAccessMode } from '@/providers/EventProvider';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// Whether this page may offer changes to the customizable feed. A demo visitor sees the invitation but can't edit it:
// the editor's themes, uploads and texts come from the backend, which a demo never calls.
export function useFeedChangesAllowed(): boolean {
    const isDemoVisitor = useContentAccessMode() === 'demoVisitor';
    return useFeedEditorEnabled() && !isDemoVisitor;
}
