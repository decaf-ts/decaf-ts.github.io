#!/usr/bin/env node
/**
 * @module scripts/assert-base-href
 * @description Build-time GitHub Pages base-href gate.
 * @summary Fails the build if the emitted `www/index.html` does not carry the
 * canonical `/web-page/` base href, or if the emitted `www/404.html` is missing.
 * The expected href can be overridden with the first CLI argument or `BASE_HREF`;
 * it is normalized to a leading/trailing slash. The workflow pins the href
 * explicitly (the repo folder name differs), so this gate prevents a silently
 * repo-derived base href from shipping.
 */
'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
/* global require, __dirname, process */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const indexFile = path.join(root, 'www/index.html');
const notFoundFile = path.join(root, 'www/404.html');
const raw = process.argv[2] || process.env.BASE_HREF || '/web-page/';
const expected = `/${raw.replace(/^\/+|\/+$/g, '')}/`;
const failures = [];

if (!fs.existsSync(indexFile)) {
  failures.push(`missing emitted index: ${path.relative(root, indexFile)}`);
} else {
  const html = fs.readFileSync(indexFile, 'utf8');
  const match = html.match(/<base\s+href=["']([^"']*)["']/i);
  if (!match) {
    failures.push('www/index.html has no <base href> tag');
  } else if (match[1] !== expected) {
    failures.push(`www/index.html base href is "${match[1]}", expected "${expected}"`);
  }
}

if (!fs.existsSync(notFoundFile)) {
  failures.push(`missing emitted 404: ${path.relative(root, notFoundFile)}`);
}

if (failures.length) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}

console.log(`base href OK: ${expected} (www/index.html, www/404.html present)`);
