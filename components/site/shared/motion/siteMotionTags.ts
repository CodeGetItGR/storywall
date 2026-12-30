import { type HTMLMotionProps, motion } from 'framer-motion';

import type { SiteMove } from '@/lib/site/motion/types';

export const SITE_MOTION_TAGS = { div: motion.div, span: motion.span, li: motion.li, g: motion.g };

// `move` says what happens, so framer-motion's own props stay out.
export type SiteMotionProps = Omit<HTMLMotionProps<'div'>, 'animate' | 'initial' | 'ref' | 'transition'> & {
    as?: keyof typeof SITE_MOTION_TAGS;
    move: SiteMove;
};
