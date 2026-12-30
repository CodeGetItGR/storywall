// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

// The real framer-motion: what a visitor without JavaScript, and Google, get.
describe('movement in the server HTML', () => {
    it('is finished, so nothing is hidden', () => {
        const html = renderToString(
            <LandingMotionProvider>
                <Appear move={{ initial: { opacity: 0, transform: 'scale(0.6)' }, animate: { opacity: 1, transform: 'scale(1)' }, transition: {} }}>
                    one
                </Appear>
                <Loop move={{ animate: { transform: ['translateY(0%)', 'translateY(-3%)', 'translateY(0%)'] }, transition: { duration: 6 } }}>
                    two
                </Loop>
            </LandingMotionProvider>,
        );
        expect(html).toContain('opacity:1');
        expect(html).not.toContain('opacity:0');
        expect(html).not.toContain('scale(0.6)');
        expect(html).not.toContain('translateY(-3%)');
    });
});
