import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { SitePhone } from '@/components/site/shared/SitePhone';

afterEach(cleanup);

it('shows the captured screen with its description, loaded only when near', () => {
    render(<SitePhone alt="The feed" screen={{ src: '/landing/sw-phone-feed.webp', width: 451, height: 2048 }} />);
    expect(screen.getByRole('img', { name: 'The feed' })).toHaveAttribute('loading', 'lazy');
});
