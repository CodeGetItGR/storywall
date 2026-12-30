import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/nextjs-vite';
import { mergeConfig } from 'vite';

const INTL_SERVER = fileURLToPath(new URL('./intlServer.ts', import.meta.url));

const config: StorybookConfig = {
    stories: ['../components/**/*.stories.@(ts|tsx)', '../app/**/*.stories.@(ts|tsx)'],
    addons: ['@storybook/addon-a11y', 'msw-storybook-addon'],
    framework: {
        name: '@storybook/nextjs-vite',
        options: {},
    },
    // public/ holds the logo, icons and MSW's mockServiceWorker.js. assets/
    // holds images only stories use, so they stay out of the app.
    staticDirs: ['../public', { from: './assets', to: '/storybook-assets' }],
    // Server components render in the browser here, where next-intl's own getTranslations throws. intlServer.ts
    // reads the same messages instead.
    viteFinal: (viteConfig) =>
        mergeConfig(viteConfig, {
            resolve: { alias: [{ find: /^next-intl\/server$/, replacement: INTL_SERVER }] },
        }),
};

export default config;
