// The shot store (KAN-238): every staging base captured once, in a Cloudflare R2 bucket.
// Images are stored once, under the hash of their pixels; each staging commit adds a small manifest that lists its
// captures, with each capture's footprint key. Only the staging baseline job writes. PR jobs read through the
// bucket's public address, so a base that dropped out of the Actions cache never has to be captured again.
//
//   img/<pixel hash>.png
//   bases/<capture settings>/<commit sha>.json

import { createHash, createHmac } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { captureParts, loadBuild } from './footprint';
import { decodePng, hashRaw } from './images';
import { runPool } from './pool';
import { readRecords, saveRecords, targetsFrom } from './steps';
import type { CaptureRecord } from './types';

export const STORE_VERSION = 1;
const STORE_CONCURRENCY = 16;
const HASH = /^[0-9a-f]{64}$/;
const SETTINGS = /^[0-9a-f]{64}-[\w.-]+$/;

export type StoredRecord = CaptureRecord & { key: string | null };
export type StoredBase = { v: number; sha: string; settings: string; records: StoredRecord[] };

export type StoreReader = { get(path: string): Promise<Buffer | null> };
export type StoreWriter = { has(path: string): Promise<boolean>; put(path: string, body: Buffer, contentType: string): Promise<void> };

export const imagePath = (hash: string) => `img/${hash}.png`;
export const basePath = (settings: string, sha: string) => `bases/${settings}/${sha}.json`;

// The base cache key is visual-base-<sha>-<capture settings>. The settings part changes with the capture code,
// the story list code, the config and the Playwright version; shots taken with other settings never mix.
export function settingsFrom(baseKey: string, sha: string): string {
    const prefix = `visual-base-${sha}-`;
    const settings = baseKey.startsWith(prefix) ? baseKey.slice(prefix.length) : '';
    if (!SETTINGS.test(settings)) throw new Error(`Not a base cache key for ${sha}: ${baseKey}`);
    return settings;
}

const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest();

export type SignInput = {
    method: string;
    url: URL;
    headers: Record<string, string>;
    payloadHash: string;
    keyId: string;
    secret: string;
    region: string;
    amzDate: string;
};

// AWS Signature Version 4, as R2's S3 API takes it. Signs every header given (lower-case names) plus host.
export function signV4({ method, url, headers, payloadHash, keyId, secret, region, amzDate }: SignInput): string {
    const all: Record<string, string> = { ...headers, host: url.host };
    const names = Object.keys(all).sort();
    const canonicalHeaders = names.map((name) => `${name}:${all[name].trim()}\n`).join('');
    const signedHeaders = names.join(';');
    const query = [...url.searchParams].sort(([a], [b]) => a.localeCompare(b));
    const canonicalQuery = query.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&');
    const canonical = [method, url.pathname, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join('\n');
    const date = amzDate.slice(0, 8);
    const scope = `${date}/${region}/s3/aws4_request`;
    const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n');
    const key = hmac(hmac(hmac(hmac(`AWS4${secret}`, date), region), 's3'), 'aws4_request');
    const signature = createHmac('sha256', key).update(toSign).digest('hex');
    return `AWS4-HMAC-SHA256 Credential=${keyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
}

const amzDateOf = (now: Date) => now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

type WriterConfig = { endpoint: string; bucket: string; keyId: string; secret: string };

// Writes through R2's S3 API with the staging job's key. Existence checks go there too, not to the public address.
export function r2Writer({ endpoint, bucket, keyId, secret }: WriterConfig, fetchImpl: typeof fetch = fetch): StoreWriter {
    async function send(method: 'HEAD' | 'PUT', path: string, body?: Buffer, contentType?: string) {
        const url = new URL(`${endpoint.replace(/\/$/, '')}/${bucket}/${path}`);
        const payloadHash = body ? sha256(body) : sha256('');
        const headers: Record<string, string> = { 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDateOf(new Date()) };
        const authorization = signV4({ method, url, headers, payloadHash, keyId, secret, region: 'auto', amzDate: headers['x-amz-date'] });
        return fetchImpl(url, {
            method,
            headers: { ...headers, authorization, ...(contentType ? { 'content-type': contentType } : {}) },
            body: body ? new Uint8Array(body) : undefined,
        });
    }
    return {
        async has(path) {
            const response = await send('HEAD', path);
            if (response.status === 404) return false;
            if (!response.ok) throw new Error(`Store HEAD ${path}: ${response.status}`);
            return true;
        },
        async put(path, body, contentType) {
            const response = await send('PUT', path, body, contentType);
            if (!response.ok) throw new Error(`Store PUT ${path}: ${response.status} ${await response.text()}`);
        },
    };
}

// Reads through the bucket's public address. A missing object is null; anything else that fails throws.
export function httpReader(baseUrl: string, fetchImpl: typeof fetch = fetch): StoreReader {
    return {
        async get(path) {
            const response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/${path}`);
            if (response.status === 404) return null;
            if (!response.ok) throw new Error(`Store GET ${path}: ${response.status}`);
            return Buffer.from(await response.arrayBuffer());
        },
    };
}

// What a capture's pixels depend on, as one hash: the capture settings, what every capture shares, and its own
// footprint parts. Null when the build has no footprint or the capture has no trace.
export function shotKey(build: ReturnType<typeof loadBuild>, record: CaptureRecord, settings: string): string | null {
    if (!build || !record.trace || record.status !== 'ok') return null;
    const parts = captureParts(build, record, record.trace);
    return parts ? sha256(JSON.stringify({ settings, shared: build.shared, parts })) : null;
}

type StoreBaseInput = { dir: string; storybookDir: string; sha: string; settings: string; store: StoreWriter };

// Uploads a joined base: every image the store doesn't have yet, then the commit's manifest, last, so a reader
// never finds a manifest whose images are still missing.
export async function storeBase({ dir, storybookDir, sha, settings, store }: StoreBaseInput): Promise<{ uploaded: number; total: number }> {
    const records = readRecords(dir);
    const build = loadBuild(storybookDir);
    const hashes = [...new Map(records.filter((record) => record.status === 'ok' && record.hash).map((record) => [record.hash as string, record.id]))];
    const uploaded = await runPool(hashes, STORE_CONCURRENCY, async ([hash, id]) => {
        if (await store.has(imagePath(hash))) return 0;
        await store.put(imagePath(hash), readFileSync(join(dir, `${id}.png`)), 'image/png');
        return 1;
    });
    const stored: StoredBase = {
        v: STORE_VERSION,
        sha,
        settings,
        records: records.map((record) => ({ ...record, key: shotKey(build, record, settings) })),
    };
    await store.put(basePath(settings, sha), Buffer.from(JSON.stringify(stored)), 'application/json');
    return { uploaded: uploaded.reduce((sum: number, count) => sum + count, 0), total: hashes.length };
}

type RestoreBaseInput = { sha: string; settings: string; storybookDir: string; outDir: string; store: StoreReader };

// Rebuilds the saved base folder (captures.json, the images, sha.txt and the base build) from the store, as the
// baseline job would have saved it. Null when the store has no manifest for this commit and these settings.
// The manifest must list exactly the captures of the base build, and every image must have the pixels it claims.
export async function restoreBase({ sha, settings, storybookDir, outDir, store }: RestoreBaseInput): Promise<number | null> {
    const raw = await store.get(basePath(settings, sha));
    if (!raw) return null;
    const stored = JSON.parse(raw.toString('utf8')) as StoredBase;
    if (stored.v !== STORE_VERSION || stored.sha !== sha || stored.settings !== settings) throw new Error('The stored base is for something else');
    const targets = new Map(targetsFrom(storybookDir).map((target) => [target.id, target]));
    const byId = new Map(stored.records.map((record) => [record.id, record]));
    if (byId.size !== stored.records.length || byId.size !== targets.size || [...targets.keys()].some((id) => !byId.has(id))) {
        throw new Error("The stored base doesn't match the base build's stories");
    }
    rmSync(outDir, { recursive: true, force: true });
    mkdirSync(outDir, { recursive: true });
    // Ids come from the base build's own story list, never from the manifest, so they are safe as file names.
    const records = [...targets.values()].map((target): CaptureRecord => {
        const { key: _key, ...record } = byId.get(target.id) as StoredRecord;
        return { ...record, ...target };
    });
    await runPool(
        records.filter((record) => record.status === 'ok'),
        STORE_CONCURRENCY,
        async (record) => {
            if (typeof record.hash !== 'string' || !HASH.test(record.hash)) throw new Error(`The stored base has a bad hash for ${record.id}`);
            const png = await store.get(imagePath(record.hash));
            if (!png) throw new Error(`The store has no image for ${record.id}`);
            if (hashRaw(await decodePng(png)) !== record.hash) throw new Error(`The stored image for ${record.id} has other pixels`);
            writeFileSync(join(outDir, `${record.id}.png`), png);
        },
    );
    saveRecords(outDir, records, sha);
    cpSync(storybookDir, join(outDir, 'storybook'), { recursive: true });
    return records.length;
}
