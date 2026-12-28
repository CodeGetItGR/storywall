import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { DesignZipError, readDesignZip } from '@/lib/designs/compile/zip';

const text = (value = 'x') => strToU8(value);
const DESIGN = { 'index.html': text('<section>'), 'design.json': text('{}'), 'img/lion.webp': text('lion') };
const paths = (entries: Parameters<typeof zipSync>[0]) => [...readDesignZip(zipSync(entries)).files.keys()].sort();
const codes = (entries: Parameters<typeof zipSync>[0]) => readDesignZip(zipSync(entries)).problems.map(({ code, detail }) => `${code} ${detail}`);

// The one file of a stored zip listed as many times, each time as 0 bytes long.
function repeated(zip: Uint8Array, times: number) {
    const read = new DataView(zip.buffer, zip.byteOffset, zip.length);
    const end = zip.length - 22;
    const start = read.getUint32(end + 16, true);
    const names = Array.from({ length: times }, (_, at) => {
        const entry = zip.slice(start, end);
        new DataView(entry.buffer).setUint32(24, 0, true);
        entry.set(strToU8(`img/${at}.webp`), 46);
        return entry;
    });
    const last = zip.slice(end);
    const write = new DataView(last.buffer);
    write.setUint16(8, times, true);
    write.setUint16(10, times, true);
    write.setUint32(12, names.length * names[0].length, true);
    return new Uint8Array([zip.slice(0, start), ...names, last].flatMap((part) => [...part]));
}

describe('readDesignZip', () => {
    it('gives the files by their place, whether they are at the top or in one folder', () => {
        const all = ['design.json', 'img/lion.webp', 'index.html'];
        expect(paths(DESIGN)).toEqual(all);
        const inFolder = Object.fromEntries(Object.entries(DESIGN).map(([path, bytes]) => [`circus/${path}`, bytes]));
        expect(paths(inFolder)).toEqual(all);
        expect(paths(Object.fromEntries(Object.entries(DESIGN).map(([path, bytes]) => [`Το τσίρκο\\${path.replace('/', '\\')}`, bytes])))).toEqual(
            all,
        );
        const { files } = readDesignZip(zipSync(inFolder));
        expect(new TextDecoder().decode(files.get('img/lion.webp'))).toBe('lion');
    });

    it('leaves out what Windows and macOS add', () => {
        const added = {
            '__MACOSX/._index.html': text(),
            '.DS_Store': text(),
            'img/.DS_Store': text(),
            'img/Thumbs.db': text(),
            'desktop.ini': text(),
        };
        expect(paths({ ...DESIGN, ...added })).toEqual(['design.json', 'img/lion.webp', 'index.html']);
        expect(codes({ ...DESIGN, ...added })).toEqual([]);
        expect(paths({ ...Object.fromEntries(Object.entries(DESIGN).map(([path, bytes]) => [`circus/${path}`, bytes])), ...added })).toHaveLength(3);
    });

    it('names every file that has no business there', () => {
        const other = {
            'script.js': text(),
            'img/λιοντάρι.webp': text(),
            'img/a lion.webp': text(),
            'img/lion.svg': text(),
            'img/more/lion.webp': text(),
            'font.woff2': text(),
        };
        expect(codes({ ...DESIGN, ...other }).sort()).toEqual(
            Object.keys(other)
                .map((path) => `fileUnknown ${path}`)
                .sort(),
        );
        expect(codes({ ...DESIGN, 'design-kit.js': text(), 'looks.css': text(), 'img/a_b-2.jpeg': text(), 'img/armL.webp': text() })).toEqual([]);
    });

    it.each(['../index.html', '/index.html', 'img/../../a.webp', 'C:/a.webp', '..\\a.webp'])('refuses the place %s', (path) => {
        const { files, problems } = readDesignZip(zipSync({ ...DESIGN, [path]: text() }));
        expect(problems).toEqual([{ code: 'fileName', detail: path.replaceAll('\\', '/') }]);
        expect(files.size).toBe(3);
    });

    it('stops at a zip that is too big, packed or unpacked', () => {
        const noise = new Uint8Array(10 * 1024 * 1024 + 1);
        expect(readDesignZip(noise)).toEqual({ files: new Map(), problems: [{ code: 'zipTooBig', detail: '11 MB' }] });
        const bomb = zipSync({ ...DESIGN, 'img/a.webp': new Uint8Array(41 * 1024 * 1024) });
        expect(bomb.length).toBeLessThan(100 * 1024);
        expect(readDesignZip(bomb)).toEqual({ files: new Map(), problems: [{ code: 'zipTooBig', detail: '42 MB' }] });
    });

    it('counts what a zip holds, also where the zip says it is nothing', () => {
        const zip = zipSync({
            ...DESIGN,
            ...Object.fromEntries(Array.from({ length: 5 }, (_, at) => [`img/b${at}.webp`, new Uint8Array(9 * 1024 * 1024)])),
        });
        // Five pictures that all point to the first one's bytes, as stored and of no size.
        const stored = zipSync({ 'img/a.webp': new Uint8Array(9 * 1024 * 1024) }, { level: 0 });
        expect(readDesignZip(zip).problems).toEqual([{ code: 'zipTooBig', detail: '46 MB' }]);
        expect(readDesignZip(repeated(stored, 5)).problems).toEqual([{ code: 'zipTooBig', detail: '45 MB' }]);
    });

    it('names a place two files would have', () => {
        const { files, problems } = readDesignZip(zipSync({ ...DESIGN, 'img\\lion.webp': text('another lion') }));
        expect(problems).toEqual([{ code: 'fileName', detail: 'img/lion.webp' }]);
        expect(new TextDecoder().decode(files.get('img/lion.webp'))).toBe('lion');
    });

    it('throws on what is no zip', () => {
        for (const bytes of [new Uint8Array(), text('<!DOCTYPE html>'), zipSync(DESIGN).slice(0, 60)])
            expect(() => readDesignZip(bytes)).toThrow(DesignZipError);
    });
});
