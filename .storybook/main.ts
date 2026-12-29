import type { StorybookConfig } from '@storybook/nextjs-vite';

import { footprintPlugin } from '../scripts/visual/footprintPlugin';

const config: StorybookConfig = {
    // The visual check's build also records each module's compiled hash and imports, to tell which stories a change reaches.
    viteFinal: (viteConfig) =>
        process.env.VISUAL_FOOTPRINT === '1' ? { ...viteConfig, plugins: [...(viteConfig.plugins ?? []), footprintPlugin(process.cwd())] } : viteConfig,
    stories: ['../components/**/*.stories.@(ts|tsx)', '../app/**/*.stories.@(ts|tsx)'],
    addons: ['@storybook/addon-a11y', 'msw-storybook-addon'],
    framework: {
        name: '@storybook/nextjs-vite',
        options: {},
    },
    // public/ holds the logo, icons and MSW's mockServiceWorker.js. assets/
    // holds images only stories use, so they stay out of the app.
    staticDirs: ['../public', { from: './assets', to: '/storybook-assets' }],
};

export default config;
