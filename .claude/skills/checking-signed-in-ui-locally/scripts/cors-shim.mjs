#!/usr/bin/env node
// A small proxy that lets a dev server on any port talk to an API that only allows one origin.
// It forwards every request to --target with Origin rewritten to --origin, and answers the
// browser with CORS headers for --allow. Cookies come back without their Domain so they stick
// on localhost.
//
// Local backend (allows only http://localhost:3000), dev server on :3101:
//   node cors-shim.mjs --listen 8091 --target http://localhost:8080 --origin http://localhost:3000 --allow http://localhost:3101
// Staging API (answers 403 to any localhost origin):
//   node cors-shim.mjs --listen 8091 --target https://api.staging.storywall.gr --origin https://staging.storywall.gr --allow http://localhost:3101
// Then start the dev server with NEXT_PUBLIC_API_BASE_URL=http://localhost:8091.

import http from 'node:http';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
    console.log('Usage: node cors-shim.mjs --listen <port> --target <url> --origin <origin the API allows> --allow <your dev origin>');
    process.exit(0);
}
const opt = (name) => {
    const i = argv.indexOf(name);
    if (i < 0) throw new Error(`Missing ${name}. Run with --help.`);
    return argv[i + 1];
};
const listen = Number(opt('--listen'));
const target = new URL(opt('--target'));
const origin = opt('--origin');
const allow = opt('--allow');

function corsHeaders(req) {
    return {
        'access-control-allow-origin': allow,
        'access-control-allow-credentials': 'true',
        'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
        'access-control-max-age': '600',
        vary: 'Origin',
    };
}

const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
        res.writeHead(204, corsHeaders(req));
        res.end();
        return;
    }
    try {
        const chunks = [];
        for await (const c of req) chunks.push(c);
        const body = chunks.length ? Buffer.concat(chunks) : undefined;

        const headers = { ...req.headers, origin, host: target.host };
        if (headers.referer) headers.referer = origin + '/';
        delete headers['content-length'];
        delete headers.connection;

        const upstream = await fetch(new URL(req.url, target), {
            method: req.method,
            headers,
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
            redirect: 'manual',
        });

        const out = {};
        upstream.headers.forEach((value, key) => {
            if (key.startsWith('access-control-') || key === 'content-encoding' || key === 'content-length' || key === 'transfer-encoding') return;
            if (key !== 'set-cookie') out[key] = value;
        });
        const cookies = upstream.headers.getSetCookie().map((c) => c.replace(/;\s*Domain=[^;]*/i, ''));
        if (cookies.length) out['set-cookie'] = cookies;
        res.writeHead(upstream.status, { ...out, ...corsHeaders(req) });
        res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (err) {
        res.writeHead(502, corsHeaders(req));
        res.end(`cors-shim: ${err.message}`);
    }
});

server.listen(listen, () => console.log(`cors-shim :${listen} -> ${target.origin} as ${origin}, allowing ${allow}`));
