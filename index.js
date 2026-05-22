#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

function extractLinks(content) {
  const links = [];
  const mdLink = /\[([^\]]*)\]\(([^)]+)\)/g;
  let m;
  while ((m = mdLink.exec(content)) !== null) {
    const url = m[2].split(' ')[0];
    if (url.startsWith('http://') || url.startsWith('https://')) {
      links.push(url);
    }
  }
  return [...new Set(links)];
}

function findMarkdownFiles(dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) results.push(...findMarkdownFiles(full));
    else if (e.name.endsWith('.md') || e.name.endsWith('.mdx')) results.push(full);
  }
  return results;
}

function checkUrl(url, timeout = 8000) {
  return new Promise((resolve) => {
    const mod = url.startsWith('https') ? https : http;
    try {
      const req = mod.request(url, { method: 'HEAD', timeout }, (res) => {
        resolve({ url, status: res.statusCode, ok: res.statusCode < 400 });
      });
      req.on('timeout', () => { req.destroy(); resolve({ url, status: 'timeout', ok: false }); });
      req.on('error', (e) => resolve({ url, status: e.message, ok: false }));
      req.end();
    } catch (e) {
      resolve({ url, status: e.message, ok: false });
    }
  });
}

async function checkBatch(urls, concurrency = 5) {
  const results = [];
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const r = await Promise.all(batch.map(checkUrl));
    results.push(...r);
  }
  return results;
}

async function run() {
  const args = process.argv.slice(2);
  const target = args[0] || '.';
  const skipExternal = args.includes('--internal-only');

  const files = fs.statSync(target).isDirectory()
    ? findMarkdownFiles(target)
    : [target];

  const linkMap = {};
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf-8');
    const links = extractLinks(content);
    for (const l of links) {
      if (!linkMap[l]) linkMap[l] = [];
      linkMap[l].push(f);
    }
  }

  const urls = Object.keys(linkMap);
  if (!urls.length) { console.log('No external links found.'); return; }

  console.log(`Checking ${urls.length} unique links across ${files.length} file(s)...\n`);
  const results = skipExternal ? [] : await checkBatch(urls);

  const broken = results.filter(r => !r.ok);
  if (!broken.length) {
    console.log(`✓ All ${urls.length} links OK`);
    process.exit(0);
  }

  console.log(`✗ ${broken.length} broken link(s):\n`);
  for (const r of broken) {
    console.log(`  [${r.status}] ${r.url}`);
    for (const f of linkMap[r.url]) console.log(`    → ${f}`);
  }
  process.exit(1);
}

module.exports = { extractLinks, findMarkdownFiles };
if (require.main === module) run();
