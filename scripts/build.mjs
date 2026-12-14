import { build } from 'esbuild';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import { VERSION } from '../src/core.js';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = await build({ entryPoints: [root + 'src/main.js'], bundle: true, write: false, format: 'iife', target: ['safari15.4', 'chrome100'], legalComments: 'none', charset: 'utf8' });
const bundle = out.outputFiles[0].text;
const metadata = `// ==UserScript==
// @name         InstaQuiet — מסנן הפיד
// @namespace    instaquiet.local
// @version      ${VERSION}
// @description  הסתרת פוסטים שלמים באינסטגרם לפי מילים בתיאור. עיבוד מקומי בלבד.
// @match        https://www.instagram.com/*
// @match        https://instagram.com/*
// @grant        GM.getValue
// @grant        GM.setValue
// @inject-into  content
// @run-at       document-start
// @noframes
// ==/UserScript==
`;
await mkdir(root + 'dist/webextension', { recursive: true });
await writeFile(root + 'dist/instaquiet.user.js', metadata + bundle);
await writeFile(root + 'dist/webextension/content.js', bundle);
await writeFile(root + 'dist/webextension/manifest.json', JSON.stringify({
  manifest_version: 3, name: 'InstaQuiet — מסנן הפיד', version: VERSION,
  description: 'סינון פוסטים שלמים באינסטגרם לפי התיאור. המידע נשאר במכשיר.',
  permissions: ['storage'],
  host_permissions: ['https://www.instagram.com/*', 'https://instagram.com/*'],
  content_scripts: [{ matches: ['https://www.instagram.com/*', 'https://instagram.com/*'], js: ['content.js'], run_at: 'document_start' }],
}, null, 2));
await copyFile(root + 'dist/instaquiet.user.js', root + 'demo/instaquiet.user.js');
console.log('Built dist/instaquiet.user.js and dist/webextension/ (no server or runtime dependencies).');
