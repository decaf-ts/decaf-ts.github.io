#!/usr/bin/env node
/**
 * @module scripts/check-screenshots
 * @description Build-time screenshot provenance gate.
 * @summary Enforces a bidirectional contract between `src/assets/brand/app/` and
 * `src/assets/data/screenshots.json`: every product image must have a manifest
 * entry with a `real|partial|illustrative` status, complete provenance fields and a
 * matching `sha256`; every manifest entry must exist on disk; and every
 * `assets/brand/app/<file>` reference under `src/**` must resolve to an entry, so no
 * unlabelled mockup can reach a product-evidence slot. Exits non-zero on any
 * violation.
 */
'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
/* global require, __dirname, process */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'src/assets/data/screenshots.json');
const appDir = path.join(root, 'src/assets/brand/app');
const failures = [];

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const entries = manifest.entries || [];
const byFile = new Map(entries.map((entry) => [entry.file, entry]));
const statuses = new Set(['real', 'partial', 'illustrative']);

if (entries.length !== manifest.counts?.total) {
  failures.push(
    `manifest has ${entries.length} entries but counts.total is ${manifest.counts?.total ?? 'missing'}`
  );
}

for (const entry of entries) {
  const filePath = path.join(appDir, entry.file);
  if (!fs.existsSync(filePath)) {
    failures.push(`manifest entry missing file: ${entry.file}`);
    continue;
  }
  if (!statuses.has(entry.status)) failures.push(`${entry.file}: invalid status "${entry.status}"`);
  for (const field of ['screen', 'component', 'dataSource', 'sha256']) {
    if (!entry[field]) failures.push(`${entry.file}: missing provenance field "${field}"`);
  }
  const digest = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
  if (entry.sha256 && digest !== entry.sha256) failures.push(`${entry.file}: sha256 mismatch`);
}

const diskFiles = fs.readdirSync(appDir).filter((name) => /\.(png|jpe?g|webp)$/i.test(name));
for (const file of diskFiles) {
  if (!byFile.has(file)) failures.push(`product image without manifest entry: ${file}`);
}

/**
 * @description Recursively scans `src/**` for `assets/brand/app/` references.
 * @summary For every `.ts`, `.html` and `.json` file it extracts
 * `assets/brand/app/<file>` image references and records each one whose file has no
 * manifest entry.
 * @param {string} dir - The directory to walk.
 * @returns {void}
 */
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (/\.(ts|html|json)$/.test(name)) {
      const text = fs.readFileSync(full, 'utf8');
      const re = /assets\/brand\/app\/([A-Za-z0-9._-]+\.(?:png|jpe?g|webp))/g;
      let match;
      while ((match = re.exec(text))) {
        if (!byFile.has(match[1])) failures.push(`${path.relative(root, full)} references unmanifested image ${match[1]}`);
      }
    }
  }
}

walk(path.join(root, 'src'));

const counts = entries.reduce(
  (acc, entry) => {
    acc[entry.status] = (acc[entry.status] || 0) + 1;
    return acc;
  },
  {}
);

if (failures.length) {
  console.error(`Screenshot provenance FAILED (${failures.length})`);
  failures.forEach((failure) => console.error(` - ${failure}`));
  process.exit(1);
}

console.log(
  `Screenshot provenance OK — ${entries.length} captures (${counts.real || 0} real, ${counts.partial || 0} partial, ${counts.illustrative || 0} illustrative), sha256 verified.`
);
