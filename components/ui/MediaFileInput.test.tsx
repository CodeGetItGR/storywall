import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MediaFileInput } from '@/components/ui/MediaFileInput';

const TYPES = 'image/jpeg,image/png,image/webp';

// The uploads that aren't images: a font and a design's zip.
const NOT_IMAGES = ['ThemeFontDrawer.tsx', 'DesignUploadDrawer.tsx'];

function componentFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return componentFiles(path);
        return entry.name.endsWith('.tsx') && !/\.(test|stories)\.tsx$/.test(entry.name) ? [path] : [];
    });
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('MediaFileInput', () => {
    it('keeps the exact types, which an iPhone needs to turn HEIC into JPEG', () => {
        render(<MediaFileInput accept={TYPES} aria-label="Photo" />);
        expect(screen.getByLabelText('Photo')).toHaveAttribute('accept', TYPES);
        expect(screen.getByLabelText('Photo')).toHaveAttribute('type', 'file');
    });

    it('asks Samsung Internet for any image, so it opens the gallery', () => {
        vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
            'Mozilla/5.0 (Linux; Android 16; SAMSUNG SM-S938B) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36',
        );
        render(<MediaFileInput accept={TYPES} aria-label="Photo" />);
        expect(screen.getByLabelText('Photo')).toHaveAttribute('accept', 'image/*');
    });

    it('renders the exact types on the server, where the browser is not known', () => {
        expect(renderToString(<MediaFileInput accept={TYPES} />)).toContain(`accept="${TYPES}"`);
    });

    it('passes the ref and the other attributes on', () => {
        const ref = createRef<HTMLInputElement>();
        render(<MediaFileInput ref={ref} accept={TYPES} multiple disabled className="sr-only" />);
        expect(ref.current).toHaveAttribute('multiple');
        expect(ref.current).toBeDisabled();
        expect(ref.current).toHaveClass('sr-only');
    });

    it('is the input of every image upload', () => {
        const own = componentFiles('components')
            .filter((path) => !path.endsWith('MediaFileInput.tsx') && !NOT_IMAGES.some((name) => path.endsWith(name)))
            .filter((path) => /type="file"/.test(readFileSync(path, 'utf8')));
        expect(own).toEqual([]);
    });
});
