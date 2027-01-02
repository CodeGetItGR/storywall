// The Theme sheet's content carries this, so its focus can be told from another dialog's.
export const THEME_SHEET_MARK = 'data-theme-sheet';

// The focus is still in the Theme sheet, or nowhere: the host hasn't gone on to something else.
export function focusStillWithThemeSheet(): boolean {
    const active = document.activeElement;
    return !active || active === document.body || Boolean(active.closest('[role="dialog"]')?.querySelector(`[${THEME_SHEET_MARK}]`));
}
