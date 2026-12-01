'use client';

import type { ReactNode } from 'react';

import { useDisclosure } from '@/hooks/useDisclosure';

// editing: the editor shows every answer and leaves the question a plain row, so each text opens for typing in place
// (KAN-279) instead of folding the answer.
type FaqItemProps = { question: ReactNode; answer: ReactNode; editing?: boolean };

// One question; tapping it opens or closes its answer.
export function FaqItem({ question, answer, editing = false }: FaqItemProps) {
    const { open, toggle } = useDisclosure();
    const shown = editing || open;
    const chevron = (
        <span className="faq-q-right">
            <svg className={shown ? 'faq-chevron open' : 'faq-chevron'} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </span>
    );

    return (
        <div className="faq-item">
            {/* Question */}
            {editing ? (
                <div className="faq-q">
                    {question}
                    {chevron}
                </div>
            ) : (
                <button type="button" className="faq-q" aria-expanded={open} onClick={toggle}>
                    <span>{question}</span>
                    {chevron}
                </button>
            )}
            {/* Answer */}
            <div className={shown ? 'faq-a open' : 'faq-a'}>{answer}</div>
        </div>
    );
}
