import { playpenSans } from '@/components/designs/playpenFont';
import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';

// On an element around a design, so the page carries the rules of every built-in font a design can name.
export const DESIGN_FONT_CLASSES = `${INVITATION_FONT_CLASSES} ${playpenSans.variable}`;
