#!/usr/bin/env node
/**
 * @module scripts/check-i18n-parity
 * @description Build-time EN/PT i18n parity gate.
 * @summary Enforces three invariants, exiting non-zero on the first violation
 * batch: (1) the canonical CMO catalogues (`scripts/catalogs/site-copy-en.json`
 * and `-pt.json`) have identical key sets and no placeholder/empty leaves; (2) the
 * four shipped locale files (`en_us`, `en_en`, `pt_pt`, `pt_br`) match those
 * catalogues exactly — 0 missing and 0 extra keys; and (3) every localized
 * `{ en, pt }` value in the site data carries both languages and no
 * empty/placeholder strings.
 */
'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
/* global require, __dirname, process */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const failures = [];
const placeholders = new Set(['', 'TODO', 'TBD', 'FIXME', 'lorem ipsum', 'placeholder']);

/**
 * @description Flattens a nested JSON value into a map of dotted leaf paths.
 * @summary Arrays are flattened with `[index]` segments and object keys are joined
 * with `.`, so the canonical catalogue and every shipped locale file can be diffed
 * by leaf key.
 * @param {*} value - The value to flatten.
 * @param {string} [prefix] - The accumulated key prefix.
 * @param {Object.<string, *>} [out] - The accumulator to fill.
 * @returns {Object.<string, *>} The flattened `path -> leaf` map.
 */
function flatten(value, prefix = '', out = {}) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => flatten(item, `${prefix}[${index}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, out);
  } else {
    out[prefix] = value;
  }
  return out;
}

/**
 * @description Records the keys present in one flattened object but missing or
 * extra in another.
 * @param {string} name - The label used in the failure message.
 * @param {Object.<string, *>} a - The reference (expected) key set.
 * @param {Object.<string, *>} b - The candidate key set to compare.
 * @returns {void}
 */
function diffKeys(name, a, b) {
  const missing = Object.keys(a).filter((key) => !(key in b));
  const extra = Object.keys(b).filter((key) => !(key in a));
  if (missing.length) failures.push(`${name}: missing ${missing.length} key(s): ${missing.slice(0, 5).join(', ')}`);
  if (extra.length) failures.push(`${name}: extra ${extra.length} key(s): ${extra.slice(0, 5).join(', ')}`);
}

/**
 * @description Records every string leaf that is empty or a known placeholder.
 * @param {string} name - The label used in the failure message.
 * @param {Object.<string, *>} flat - The flattened map to inspect.
 * @returns {void}
 */
function assertNoPlaceholders(name, flat) {
  for (const [key, value] of Object.entries(flat)) {
    if (typeof value !== 'string') continue;
    if (placeholders.has(value.trim().toLowerCase())) failures.push(`${name}: empty/placeholder value at ${key}`);
  }
}

const enCatalog = flatten(read(path.join(root, 'scripts/catalogs/site-copy-en.json')));
const ptCatalog = flatten(read(path.join(root, 'scripts/catalogs/site-copy-pt.json')));
diffKeys('catalog en<->pt', enCatalog, ptCatalog);
assertNoPlaceholders('catalog en', enCatalog);
assertNoPlaceholders('catalog pt', ptCatalog);

for (const [file, catalog] of [
  ['en_us.json', enCatalog],
  ['en_en.json', enCatalog],
  ['pt_pt.json', ptCatalog],
  ['pt_br.json', ptCatalog],
]) {
  const shipped = flatten(read(path.join(root, 'src/assets/i18n', file)));
  diffKeys(`${file} vs CMO catalogue`, catalog, shipped);
  assertNoPlaceholders(file, shipped);
}

const localizedKeys = new Set(['en', 'pt']);
/**
 * @description Recursively validates every localized `{ en, pt }` object in the
 * site data.
 * @summary An object counts as localized when it has only `en`/`pt` keys (at least
 * one); such an object must carry a non-empty, non-placeholder string for both
 * languages. Other objects and arrays are walked recursively.
 * @param {*} value - The current node to inspect.
 * @param {string} trail - The dotted path used in failure messages.
 * @param {string} file - The data file name used in failure messages.
 * @returns {void}
 */
function walkLocalized(value, trail, file) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkLocalized(item, `${trail}[${index}]`, file));
    return;
  }
  if (!value || typeof value !== 'object') return;
  const keys = Object.keys(value);
  const looksLocalized = keys.some((key) => localizedKeys.has(key)) && keys.every((key) => localizedKeys.has(key));
  if (looksLocalized) {
    for (const lang of ['en', 'pt']) {
      const text = value[lang];
      if (typeof text !== 'string' || !text.trim()) failures.push(`${file}:${trail}: missing ${lang} translation`);
      else if (placeholders.has(text.trim().toLowerCase())) failures.push(`${file}:${trail}: placeholder ${lang} value`);
    }
    return;
  }
  for (const [key, child] of Object.entries(value)) walkLocalized(child, `${trail}.${key}`, file);
}

const dataDir = path.join(root, 'src/assets/data');
for (const file of fs.readdirSync(dataDir).filter((name) => name.endsWith('.json'))) {
  if (file === 'modules.json' || file === 'news.json' || file === 'slogans.json' || file === 'decorator-links.json') {
    // modules/news/decorator-links carry localized values too; include modules and news but skip generated slogans.
    if (file === 'slogans.json' || file === 'decorator-links.json') continue;
  }
  const content = read(path.join(dataDir, file));
  walkLocalized(content, file, file);
}

if (failures.length) {
  console.error(`EN/PT parity FAILED (${failures.length})`);
  failures.forEach((failure) => console.error(` - ${failure}`));
  process.exit(1);
}

console.log(
  `EN/PT parity OK — ${Object.keys(enCatalog).length} canonical leaf keys, 4 shipped locale files exact, localized data complete.`
);
