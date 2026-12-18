#!/usr/bin/env node
// Shows which process listens on each port and what it is, so you never trust :3000 or :8080 blind
// (2026-11-18: :8080 was another project's backend and every Storywall sign-in returned 401).
// Windows only (PowerShell). Read-only.
//
//   node port-owner.mjs                 ports 3000 3101 3105 6006 8080 8090 8091 8095 5432 5544
//   node port-owner.mjs 3000 8080

import { execFileSync } from 'node:child_process';

const ports = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log('Usage: node port-owner.mjs [port ...]\nDefault ports: 3000 3101 3105 6006 8080 8090 8091 8095 5432 5544');
    process.exit(0);
}
// The usual dev ports, plus the isolated stack's (3105 8095 5544) and the cors-shim's (8091) defaults.
const list = ports.length ? ports : [3000, 3101, 3105, 6006, 8080, 8090, 8091, 8095, 5432, 5544];

const script = `
$ports = @(${list.join(',')})
foreach ($p in $ports) {
  $c = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $c) { "$p\`tfree"; continue }
  $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)" -ErrorAction SilentlyContinue
  $cmd = if ($proc) { "$($proc.Name) $($proc.CommandLine)" } else { '' }
  $parent = if ($proc) { Get-CimInstance Win32_Process -Filter "ProcessId=$($proc.ParentProcessId)" -ErrorAction SilentlyContinue }
  $pcmd = if ($parent) { "$($parent.ProcessId) $($parent.CommandLine)" } else { '' }
  "$p\`t$($c.OwningProcess)\`t$cmd\`t$pcmd"
}`;
const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8' });

function guess(cmd) {
    const c = cmd.toLowerCase();
    const wt = c.match(/\.claude[\\/]+worktrees[\\/]+([^\\/"\s]+)/);
    if (c.includes('com.docker') || c.includes('docker') || c.includes('wslrelay') || c.includes('vpnkit')) return 'Docker (a container port)';
    if (wt) return `storywall worktree "${wt[1]}"`;
    if (c.includes('webstormprojects\\storywall') || c.includes('webstormprojects/storywall')) return 'storywall main checkout';
    if (c.includes('event_social_media') || c.includes('guestwall')) return 'Storywall backend (guestwall-be)';
    if (c.includes('gymbruh')) return 'NOT Storywall: gymbruh project';
    if (c.includes('idea64') || c.includes('intellij')) return 'IntelliJ-run process: check which project';
    if (c.includes('java')) return 'a Java process: check which project';
    return 'unknown';
}

for (const line of out.split(/\r?\n/).filter(Boolean)) {
    const [port, pid, cmd = '', parentCmd = ''] = line.split('\t');
    if (pid === 'free') {
        console.log(`:${port}  free`);
        continue;
    }
    // `next dev` listens from a start-server.js child whose path runs through node_modules, which is
    // often a link into another worktree. The parent's command line names the real worktree.
    const nextChild = /start-server\.js/i.test(cmd) && parentCmd;
    console.log(`:${port}  pid ${pid}  ${guess(nextChild ? parentCmd : cmd)}`);
    if (cmd) console.log(`        ${cmd.slice(0, 220)}`);
    if (nextChild) console.log(`        parent ${parentCmd.slice(0, 220)}`);
}
