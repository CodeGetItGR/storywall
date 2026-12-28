import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { SECTION_PARAM } from '@/hooks/useFeedSectionJump';
import { POST_PARAM } from '@/hooks/usePostModal';

// Whether the page was opened by a link to one part of it: a section or a post. Read once, because the page takes a section
// out of its address as soon as it opens.
export function useLinkedArrival(): boolean {
    const params = useSearchParams();
    const [isLinked] = useState(() => params.has(SECTION_PARAM) || params.has(POST_PARAM));
    return isLinked;
}
