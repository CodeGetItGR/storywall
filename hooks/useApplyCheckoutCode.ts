import { useCallback, useEffect, useRef, useState } from 'react';

import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

// Applies the typed code, then brings the answer under the field into view: on a computer it lands just below the
// wizard's visible part. Only after Apply, so coming back to the step doesn't scroll.
export function useApplyCheckoutCode() {
    const { applyCheckoutCode } = useCreateEventForm();
    const answerRef = useRef<HTMLParagraphElement>(null);
    const [answers, setAnswers] = useState(0);

    const apply = useCallback(async () => {
        await applyCheckoutCode();
        setAnswers((count) => count + 1);
    }, [applyCheckoutCode]);

    useEffect(() => {
        if (answers > 0) answerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [answers]);

    return { answerRef, apply };
}
