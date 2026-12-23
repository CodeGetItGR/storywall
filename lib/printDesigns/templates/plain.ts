import type { LookRecipe } from '@/lib/printDesigns/templates';
import { graduateGroup, headline } from '@/lib/printDesigns/templates/parts';

// Today's graduates look: rounded photo, name, degree, university.
export const plainLook: LookRecipe = {
    stickerFrame: 'rounded',
    headerFont: 'noto-serif',
    header: (header) => headline(header, 'noto-serif'),
    cell: (cell, slot) => graduateGroup(cell, slot, { frame: 'rounded', aspect: 370 / 300, nameFont: 'noto-serif', bodyFont: 'noto-sans' }).items,
};
