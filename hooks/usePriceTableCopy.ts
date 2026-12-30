'use client';

import { useQueryClient } from '@tanstack/react-query';
import { type ChangeEvent, type SubmitEvent, useCallback, useState } from 'react';

import { readPriceTable, useCopyPriceTable, useReviewPriceTableCopy } from '@/hooks/usePriceTables';
import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { PriceTableCopyRequestDto, PriceTableResponseDto, PriceTableReviewDto } from '@/lib/api/types';
import { staleEventTypes } from '@/lib/priceTableText';

type Reviewed = { request: PriceTableCopyRequestDto; reviews: PriceTableReviewDto[] };

// Copying a table to other event types: pick them, see what it does to each, and save all or none.
export function usePriceTableCopy(table: PriceTableResponseDto, onSavedAction: (tables: PriceTableResponseDto[]) => void) {
    const queryClient = useQueryClient();
    const [picked, setPicked] = useState<string[]>([]);
    const [reviewed, setReviewed] = useState<Reviewed | null>(null);
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);
    const { mutateAsync: review } = useReviewPriceTableCopy(table.eventType);
    const { mutateAsync: copy } = useCopyPriceTable(table.eventType);

    const handlePick = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const { value, checked } = event.currentTarget;
        setPicked((current) => (checked ? [...current, value] : current.filter((key) => key !== value)));
    }, []);
    const goBack = useCallback(() => {
        setReviewed(null);
        setError(null);
    }, []);

    function handleFailure(failure: unknown) {
        setError(failure);
        // Back to the picks, which stay: the next review reads every table again.
        if (staleEventTypes(failure)) setReviewed(null);
    }

    async function handleReview(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isBusy || picked.length === 0) return;
        setIsBusy(true);
        setError(null);
        try {
            const [source, ...targets] = await Promise.all([table.eventType, ...picked].map((key) => readPriceTable(queryClient, key)));
            const request = {
                version: source.version,
                targets: targets.map(({ eventType, version }) => ({ eventType, version })),
            };
            setReviewed({ request, reviews: await review(request) });
        } catch (failure) {
            handleFailure(failure);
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
            onSavedAction(await copy(reviewed.request));
        } catch (failure) {
            handleFailure(failure);
            setIsBusy(false);
        }
    }

    return {
        picked,
        reviews: reviewed?.reviews ?? null,
        error,
        isBusy,
        canReview: picked.length > 0,
        canSave:
            reviewed !== null &&
            reviewed.reviews.every(({ refusals }) => refusals.length === 0) &&
            getErrorCode(error) !== ERROR_CODES.PRICE_TABLE_REFUSED,
        handlePick,
        handleReview,
        handleSave,
        goBack,
    };
}
