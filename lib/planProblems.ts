import { ApiError } from '@/lib/api/client';
import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { ModuleKey, PlanProblemDto } from '@/lib/api/types';

// What a problem needs to become a sentence. `t` reads AdminPage.plans.
export type PlanProblemContext = {
    t: (key: string, values?: Record<string, string | number>) => string;
    moduleName: (moduleKey: ModuleKey) => string;
    money: (amountMinor: number, currency: string) => string;
};

function detailOf(error: unknown, key: string): unknown {
    const details = error instanceof ApiError ? error.problem?.details : undefined;
    return typeof details === 'object' && details !== null ? (details as Record<string, unknown>)[key] : undefined;
}

// 409 5231: everything that keeps the plan off sale. Empty for any other error.
export function planProblemsOf(error: unknown): PlanProblemDto[] {
    if (getErrorCode(error) !== ERROR_CODES.PLAN_TIER_NOT_SELLABLE) return [];
    const problems = detailOf(error, 'problems');
    return Array.isArray(problems) ? (problems as PlanProblemDto[]) : [];
}

function planProblemLine(problem: PlanProblemDto, { t, moduleName, money }: PlanProblemContext): string | null {
    const modules = problem.moduleKeys.map(moduleName).join(', ');
    const posts = moduleName('posts');
    const invitation = moduleName('save_my_date');
    switch (problem.code) {
        case 'NEEDS_POSTS':
            return t('problems.needsPosts', { posts, modules });
        case 'NEEDS_POSTS_OR_INVITATION':
            return t('problems.needsPostsOrInvitation', { posts, invitation, modules });
        case 'NOTHING_TO_OPEN':
            return t('problems.nothingToOpen', { posts, invitation, gallery: moduleName('gallery'), wishbook: moduleName('wishbook') });
        case 'PRICE_TOO_LOW':
            if (problem.months === null || problem.minimumAmountMinor === null || !problem.currency) return null;
            return t('problems.priceTooLow', { months: problem.months, amount: money(problem.minimumAmountMinor, problem.currency) });
        case 'NO_DURATION':
            return t('durations.empty');
        default:
            // A code this version doesn't know yet.
            return null;
    }
}

export function planProblemLines(problems: PlanProblemDto[], ctx: PlanProblemContext): string[] {
    return [...new Set(problems.flatMap((problem) => planProblemLine(problem, ctx) ?? []))];
}

// Why the server refused a plan request. Empty when it gives no reason of its own.
export function planRefusalLines(error: unknown, ctx: PlanProblemContext): string[] {
    const code = getErrorCode(error);
    const currency = detailOf(error, 'currency');
    if (code === ERROR_CODES.PLAN_TIER_CURRENCY_UNSUPPORTED && typeof currency === 'string') return [ctx.t('problems.currency', { currency })];
    const count = detailOf(error, 'eventCount');
    if (code === ERROR_CODES.PLAN_TIER_POSTS_REQUIRED && typeof count === 'number') {
        return [ctx.t('problems.postsRequired', { posts: ctx.moduleName('posts'), count })];
    }
    return planProblemLines(planProblemsOf(error), ctx);
}
