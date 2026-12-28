import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DesignReport } from '@/components/admin/saveMyDate/designs/DesignReport';
import type { DesignProblem } from '@/lib/designs/compile/problems';
import messages from '@/messages/en.json';

const renderReport = (problems: DesignProblem[], fonts: string[] = []) =>
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <DesignReport problems={problems} fonts={fonts} />
        </NextIntlClientProvider>,
    );

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('DesignReport', () => {
    it('says when nothing is wrong', () => {
        renderReport([]);
        expect(screen.getByRole('status')).toHaveTextContent('No problems found.');
        expect(screen.queryByRole('list')).toBeNull();
    });

    it('lists every problem and unknown font, and copies them as lines', async () => {
        const writeText = vi.fn(async () => {});
        vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
        renderReport(
            [
                { code: 'property', section: 'cover', detail: '.a { behavior }' },
                { code: 'fileMissing', detail: 'index.html' },
            ],
            ['Balloon Greek'],
        );
        expect(screen.getAllByRole('listitem')).toHaveLength(3);
        fireEvent.click(screen.getByRole('button', { name: 'Copy report' }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument());
        expect(writeText).toHaveBeenCalledWith(
            "property · cover · .a { behavior }\nfileMissing · index.html\nThe font Balloon Greek isn't in the library.",
        );
    });
});
