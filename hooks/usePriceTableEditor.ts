'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { type ChangeEvent, type FocusEvent, type MouseEvent, type SubmitEvent, useCallback, useMemo, useState } from 'react';

import { readPriceTable, useReviewPriceTable, useSavePriceTable } from '@/hooks/usePriceTables';
import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { PriceTableProduct, PriceTableRequestDto, PriceTableResponseDto, PriceTableReviewDto } from '@/lib/api/types';
import {
    addSize,
    addUpCombination,
    canAddSize,
    canRemoveSize,
    type CombinationProduct,
    isDraftChanged,
    priceTableDraft,
    priceTableDraftErrors,
    type PriceTableField,
    priceTableRequest,
    rebasePriceTableDraft,
    removeSize,
    setGuests,
    setRowField,
} from '@/lib/priceTableDraft';
import { staleEventTypes } from '@/lib/priceTableText';

// What was reviewed is what gets saved, so the two travel together.
type Reviewed = { request: PriceTableRequestDto; review: PriceTableReviewDto };

// The Edit prices drawer: the table as typed, the server's review of it, and the save.
export function usePriceTableEditor(table: PriceTableResponseDto, onSavedAction: (table: PriceTableResponseDto) => void) {
    const queryClient = useQueryClient();
    const locale = useLocale();
    const [base, setBase] = useState(table);
    const [draft, setDraft] = useState(() => priceTableDraft(table, locale));
    const [reviewed, setReviewed] = useState<Reviewed | null>(null);
    const [leftFields, setLeftFields] = useState<string[]>([]);
    const [showAllErrors, setShowAllErrors] = useState(false);
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);

    const { mutateAsync: review } = useReviewPriceTable(table.eventType);
    const { mutateAsync: save } = useSavePriceTable(table.eventType);

    const errors = useMemo(() => priceTableDraftErrors(draft), [draft]);
    const shownErrors = useMemo(
        () => (showAllErrors ? errors : errors.filter((fieldId) => leftFields.includes(fieldId))),
        [errors, leftFields, showAllErrors],
    );
    const hasChanges = useMemo(() => isDraftChanged(draft, base, locale), [base, draft, locale]);

    // Somebody saved in between: read the table again, keep what was typed here, and say so. Nothing is saved until the
    // new table has been reviewed too.
    async function handleFailure(failure: unknown) {
        setError(failure);
        if (!staleEventTypes(failure)) return;
        try {
            const latest = await readPriceTable(queryClient, base.eventType);
            setDraft((current) => rebasePriceTableDraft(current, base, latest, locale));
            setBase(latest);
            setReviewed(null);
        } catch (readFailure) {
            setError(readFailure);
        }
    }

    async function handleReview(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isBusy) return;
        if (errors.length > 0) {
            setShowAllErrors(true);
            document.getElementById(errors[0])?.focus();
            return;
        }
        const request = priceTableRequest(draft, base);
        setIsBusy(true);
        setError(null);
        try {
            setReviewed({ request, review: await review(request) });
        } catch (failure) {
            await handleFailure(failure);
        } finally {
            setIsBusy(false);
        }
    }

    async function handleSave() {
        if (!reviewed || isBusy) return;
        setIsBusy(true);
        setError(null);
        try {
            // Stays busy once saved: the drawer slides away with its button still on screen.
            onSavedAction(await save(reviewed.request));
        } catch (failure) {
            await handleFailure(failure);
            setIsBusy(false);
        }
    }

    const handleFieldChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const { value, dataset } = event.currentTarget;
        const ref = { sizeId: dataset.sizeId ?? null, product: dataset.product as PriceTableProduct };
        setDraft((current) => setRowField(current, ref, dataset.field as PriceTableField, value));
    }, []);
    const handleGuestsChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const { value, dataset } = event.currentTarget;
        setDraft((current) => setGuests(current, dataset.sizeId!, value));
    }, []);
    const handleFieldBlur = useCallback((event: FocusEvent<HTMLInputElement>) => {
        const { id } = event.currentTarget;
        setLeftFields((current) => (current.includes(id) ? current : [...current, id]));
    }, []);
    const handleAddUp = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            const product = event.currentTarget.dataset.product as CombinationProduct;
            setDraft((current) => addUpCombination(current, product, locale));
        },
        [locale],
    );
    const handleAddSize = useCallback(() => setDraft(addSize), []);
    const handleRemoveSize = useCallback((event: MouseEvent<HTMLButtonElement>) => {
        const { sizeId } = event.currentTarget.dataset;
        setDraft((current) => removeSize(current, sizeId!));
    }, []);
    const goBack = useCallback(() => {
        setReviewed(null);
        setError(null);
    }, []);

    return {
        table: base,
        draft,
        review: reviewed?.review ?? null,
        shownErrors,
        error,
        isBusy,
        hasChanges,
        // A table on sale has nothing to save until something changes; one off sale can go back as it is.
        canReview: base.status !== 'ON_SALE' || hasChanges,
        // A refusal can also come with the save itself, when a campaign or a price changed after the review.
        canSave: reviewed !== null && reviewed.review.refusals.length === 0 && getErrorCode(error) !== ERROR_CODES.PRICE_TABLE_REFUSED,
        canAddSize: canAddSize(draft),
        canRemoveSize: canRemoveSize(draft),
        handleReview,
        handleSave,
        handleFieldChange,
        handleGuestsChange,
        handleFieldBlur,
        handleAddUp,
        handleAddSize,
        handleRemoveSize,
        goBack,
    };
}

export type PriceTableEditorState = ReturnType<typeof usePriceTableEditor>;
