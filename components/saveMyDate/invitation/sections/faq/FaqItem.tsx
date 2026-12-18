'use client';

import type { ReactNode } from 'react';

import { useDisclosure } from '@/hooks/useDisclosure';

type FaqItemProps = {
    question: ReactNode;
    answer: ReactNode;
    // The editor: the question is text to type in and the answer stays open under it (KAN-326).
    editing?: boolean;
};

// One question; tapping it opens or closes its answer.
export function FaqItem({ question, answer, editing = false }: FaqItemProps) {
    const { open, toggle } = useDisclosure();

    if (editing) {
        return (
            <div className="faq-item is-editing">
                {/* Question */}
                <div className="faq-q">{question}</div>
                {/* Answer */}
                <div className="faq-a open">{answer}</div>
            </div>
        );
    }

    return (
        <div className="faq-item">
            {/* Question */}
            <button type="button" className="faq-q" aria-expanded={open} onClick={toggle}>
                <span>{question}</span>
                <span className="faq-q-right">
                    <svg className={open ? 'faq-chevron open' : 'faq-chevron'} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </span>
            </button>
            {/* Answer */}
            <div className={open ? 'faq-a open' : 'faq-a'}>{answer}</div>
        </div>
    );
}
