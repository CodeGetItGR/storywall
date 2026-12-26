import type { LookRecipe } from '@/lib/printDesigns/templates';

// Only the locked background (spec §6.2).
export const blankLook: LookRecipe = { stickerFrame: 'rect', headerFont: 'noto-sans', header: () => [], cell: () => [] };
