import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';

import { decodePng, hashRaw } from './images';
import { basePath, imagePath, restoreBase, settingsFrom, signV4, storeBase, type StoreReader, type StoreWriter } from './shotStore';
import { buildCaptureList, type StoryIndex } from './stories';
import type { CaptureRecord } from './types';

const SETTINGS = `${'a'.repeat(64)}-pw1.55.0-sb`;
const SHA = 'b'.repeat(40);

describe('signV4', () => {
    // The GET Object example from AWS's Signature Version 4 documentation for S3.
    it("matches AWS's published example", () => {
        const emptyHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        const authorization = signV4({
            method: 'GET',
            url: new URL('https://examplebucket.s3.amazonaws.com/test.txt'),
            headers: { range: 'bytes=0-9', 'x-amz-content-sha256': emptyHash, 'x-amz-date': '20130524T000000Z' },
            payloadHash: emptyHash,
            keyId: 'AKIAIOSFODNN7EXAMPLE',
            secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
            region: 'us-east-1',
            amzDate: '20130524T000000Z',
        });
        expect(authorization).toBe(
            'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41',
        );
    });
});

describe('settingsFrom', () => {
    it('takes the capture settings out of a base cache key', () => {
        expect(settingsFrom(`visual-base-${SHA}-${SETTINGS}`, SHA)).toBe(SETTINGS);
    });

    it("refuses another commit's key, or one without settings", () => {
        expect(() => settingsFrom(`visual-base-${'c'.repeat(40)}-${SETTINGS}`, SHA)).toThrow();
        expect(() => settingsFrom(`visual-base-${SHA}-`, SHA)).toThrow();
    });
});

describe('storeBase and restoreBase', () => {
    const dirs: string[] = [];
    afterEach(() => {
        for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
    });
    const tempDir = () => {
        const dir = mkdtempSync(join(tmpdir(), 'visual-store-'));
        dirs.push(dir);
        return dir;
    };

    function memoryStore() {
        const objects = new Map<string, Buffer>();
        const puts: string[] = [];
        const store: StoreWriter & StoreReader = {
            has: async (path) => objects.has(path),
            put: async (path, body) => {
                puts.push(path);
                objects.set(path, body);
            },
            get: async (path) => objects.get(path) ?? null,
        };
        return { objects, puts, store };
    }

    const png = (red: number) => sharp({ create: { width: 4, height: 4, channels: 4, background: { r: red, g: 0, b: 0, alpha: 1 } } }).png().toBuffer();

    // A build with two stories, and a joined base where both captures look the same and one story failed in one place.
    async function setup() {
        const storybook = tempDir();
        const index: StoryIndex = {
            v: 5,
            entries: {
                'a--one': { id: 'a--one', title: 'A', name: 'One', type: 'story', importPath: './a.stories.tsx' },
                'b--one': { id: 'b--one', title: 'B', name: 'One', type: 'story', importPath: './b.stories.tsx' },
            },
        } as unknown as StoryIndex;
        writeFileSync(join(storybook, 'index.json'), JSON.stringify(index));
        writeFileSync(join(storybook, 'commit.txt'), SHA);
        const base = tempDir();
        const image = await png(200);
        const hash = hashRaw(await decodePng(image));
        const targets = buildCaptureList(index);
        const records: CaptureRecord[] = targets.map((target, at) =>
            at === 0
                ? { ...target, status: 'failed', hash: null, error: 'Timed out' }
                : { ...target, status: 'ok', hash, error: null, trace: { classes: [], messages: [], urls: [] } },
        );
        for (const record of records.filter((item) => item.status === 'ok')) writeFileSync(join(base, `${record.id}.png`), image);
        writeFileSync(join(base, 'captures.json'), JSON.stringify(records));
        return { storybook, base, hash, records };
    }

    it('stores each image once, and the manifest after the images', async () => {
        const { storybook, base, hash, records } = await setup();
        const { puts, store } = memoryStore();
        const result = await storeBase({ dir: base, storybookDir: storybook, sha: SHA, settings: SETTINGS, store });
        expect(result).toEqual({ uploaded: 1, total: 1 });
        expect(puts).toEqual([imagePath(hash), basePath(SETTINGS, SHA)]);
        // A build without a footprint stores no keys.
        const stored = JSON.parse((await store.get(basePath(SETTINGS, SHA)))!.toString('utf8'));
        expect(stored.records).toHaveLength(records.length);
        expect(stored.records.every((record: { key: string | null }) => record.key === null)).toBe(true);

        const again = await storeBase({ dir: base, storybookDir: storybook, sha: SHA, settings: SETTINGS, store });
        expect(again.uploaded).toBe(0);
    });

    it('rebuilds the saved base folder from the store', async () => {
        const { storybook, base, records } = await setup();
        const { store } = memoryStore();
        await storeBase({ dir: base, storybookDir: storybook, sha: SHA, settings: SETTINGS, store });
        const out = join(tempDir(), 'base');
        expect(await restoreBase({ sha: SHA, settings: SETTINGS, storybookDir: storybook, outDir: out, store })).toBe(records.length);
        const restored = JSON.parse(readFileSync(join(out, 'captures.json'), 'utf8')) as CaptureRecord[];
        expect(restored.map(({ id, status, hash }) => ({ id, status, hash }))).toEqual(records.map(({ id, status, hash }) => ({ id, status, hash })));
        expect(readFileSync(join(out, 'sha.txt'), 'utf8')).toBe(SHA);
        expect(readFileSync(join(out, 'storybook', 'commit.txt'), 'utf8')).toBe(SHA);
        for (const record of records) expect(existsSync(join(out, `${record.id}.png`))).toBe(record.status === 'ok');
    });

    it('has nothing for a commit or settings it never stored', async () => {
        const { storybook } = await setup();
        const { store } = memoryStore();
        expect(await restoreBase({ sha: SHA, settings: SETTINGS, storybookDir: storybook, outDir: join(tempDir(), 'base'), store })).toBeNull();
    });

    it('refuses an image whose pixels differ from its record', async () => {
        const { storybook, base, hash } = await setup();
        const { objects, store } = memoryStore();
        await storeBase({ dir: base, storybookDir: storybook, sha: SHA, settings: SETTINGS, store });
        objects.set(imagePath(hash), await png(10));
        await expect(restoreBase({ sha: SHA, settings: SETTINGS, storybookDir: storybook, outDir: join(tempDir(), 'base'), store })).rejects.toThrow(
            'other pixels',
        );
    });

    it("refuses a stored base that doesn't list the build's stories", async () => {
        const { storybook, base } = await setup();
        const { store } = memoryStore();
        await storeBase({ dir: base, storybookDir: storybook, sha: SHA, settings: SETTINGS, store });
        const index = JSON.parse(readFileSync(join(storybook, 'index.json'), 'utf8'));
        index.entries['c--one'] = { id: 'c--one', title: 'C', name: 'One', type: 'story', importPath: './c.stories.tsx' };
        writeFileSync(join(storybook, 'index.json'), JSON.stringify(index));
        await expect(restoreBase({ sha: SHA, settings: SETTINGS, storybookDir: storybook, outDir: join(tempDir(), 'base'), store })).rejects.toThrow(
            "doesn't match",
        );
    });
});
