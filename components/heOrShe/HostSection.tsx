'use client';

import { HostResults } from '@/components/heOrShe/HostResults';
import { HostSettingsSection } from '@/components/heOrShe/HostSettingsSection';
import { QuestionEditorModal } from '@/components/heOrShe/QuestionEditorModal';
import { QuestionRows } from '@/components/heOrShe/QuestionRows';
import { useHeOrSheQuestionEditor } from '@/hooks/useHeOrSheQuestionEditor';
import type { HeOrSheResultsDto, HeOrSheViewDto } from '@/lib/api/types';

type Props = {
    eventId: string;
    view: HeOrSheViewDto;
    results: HeOrSheResultsDto | undefined;
    // Off where guests vote from the invitation's link, which shows only the main question.
    asksQuestions?: boolean;
};

/** The host's part of the page: settings, extra questions, and everyone's answers. */
export function HostSection({ eventId, view, results, asksQuestions = true }: Props) {
    const editor = useHeOrSheQuestionEditor(eventId, results);
    const locked = view.status === 'CLOSED';

    return (
        <div className="space-y-10">
            {/* Settings */}
            <HostSettingsSection eventId={eventId} view={view} />

            {/* Questions */}
            {asksQuestions && (
                <>
                    <QuestionRows questions={view.questions} locked={locked} onAddAction={editor.openCreate} onEditAction={editor.openEdit} />
                    <QuestionEditorModal editor={editor} />
                </>
            )}

            {/* Results */}
            <HostResults questions={view.questions} results={results} />
        </div>
    );
}
