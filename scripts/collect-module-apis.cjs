#!/usr/bin/env node
/**
 * @module scripts/collect-module-apis
 * @description Build-time grounding collector for the rev-5 per-module API
 * presentation data.
 * @summary Reads the source of every roster module at HEAD, resolves each public
 * export/submodule entrypoint from the package `exports` map (falling back to the
 * root barrel `export *` groups), and emits:
 * - `assets/data/module-apis.json` — per-module role, main APIs and one grounded
 *   subsection per export/submodule (description, a real source `@example`,
 *   "what this does", and a source-path citation), localized in EN/PT;
 * - `assets/data/gap-register.json` — every export whose content could not be
 *   grounded in source, so the UI never invents it.
 *
 * The collector is deterministic and idempotent: it never reads the network and it
 * only describes APIs that actually exist in the source tree. It is meant to be run
 * from the web-page package inside the decaf-ts monorepo (sibling modules present);
 * when a sibling source tree is missing it preserves the previously generated asset.
 */
'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
/* global require, __dirname */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(root, '..');
const dataDir = path.join(root, 'src', 'assets', 'data');
const modulesPath = path.join(dataDir, 'modules.json');
const apisPath = path.join(dataDir, 'module-apis.json');
const gapsPath = path.join(dataDir, 'gap-register.json');

const modules = JSON.parse(fs.readFileSync(modulesPath, 'utf8'));

/** Modules whose package export map does not describe their public surface. */
const SPECIAL = {
  'for-angular': {
    entry: 'src/lib/public-apis.ts',
    // Secondary entrypoints that are intentionally not re-exported by the barrel.
    extra: [
      { label: 'primitives', sub: './primitives', file: 'src/lib/primitives/index.ts', importPath: '@decaf-ts/for-angular/primitives' },
      { label: 'slots', sub: './slots', file: 'src/lib/slots/index.ts', importPath: '@decaf-ts/for-angular/slots' },
    ],
  },
  'for-react-native': {
    groups: ['app', 'components', 'constants', 'core', 'engine', 'models'],
  },
  styles: {
    files: [
      { label: 'Main stylesheet', sub: '.', file: 'src/main.scss', importPath: '@decaf-ts/styles' },
      { label: 'Core tokens', sub: './core', file: 'src/core.scss', importPath: '@decaf-ts/styles/core' },
      { label: 'Base component styles', sub: './components/base', file: 'src/components/base.scss', importPath: '@decaf-ts/styles/components/base' },
      { label: 'Flex utilities', sub: './components/flex', file: 'src/components/flex.scss', importPath: '@decaf-ts/styles/components/flex' },
      { label: 'Grid utilities', sub: './components/grid', file: 'src/components/grid.scss', importPath: '@decaf-ts/styles/components/grid' },
      { label: 'Spacing utilities', sub: './components/spacement', file: 'src/components/spacement.scss', importPath: '@decaf-ts/styles/components/spacement' },
      { label: 'Width utilities', sub: './components/width', file: 'src/components/width.scss', importPath: '@decaf-ts/styles/components/width' },
      { label: 'Visibility utilities', sub: './components/visibility', file: 'src/components/visibility.scss', importPath: '@decaf-ts/styles/components/visibility' },
      { label: 'Animations', sub: './components/animations', file: 'src/components/animations.scss', importPath: '@decaf-ts/styles/components/animations' },
    ],
  },
  'reusable-actions': { actions: true },
};

/**
 * Converts an export subpath or file name into a human-readable label.
 * @param {string} value - The subpath/file name to humanize.
 * @returns {string} The title-cased label.
 */
const humanize = (value) =>
  value
    .replace(/^\.\//, '')
    .replace(/^\.$/, '')
    .replace(/\.ts$/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

/**
 * Resolves the submodule directory of a module in the umbrella workspace.
 * @param {{name: string}} mod - The module roster entry.
 * @returns {string} The absolute submodule directory.
 */
const dirOf = (mod) => path.join(workspaceRoot, mod.name);

/**
 * Reads a file as UTF-8 text, returning `null` when it cannot be read.
 * @param {string} file - Absolute path of the file to read.
 * @returns {string|null} The file contents, or `null` on any read error.
 */
const readIf = (file) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
};

/** Resolve a source entrypoint for a package export subpath or source group. */
function resolveSource(dir, sub) {
  if (sub === '.') return path.join(dir, 'src', 'index.ts');
  const clean = sub.replace(/^\.\//, '');
  const candidates = [
    path.join(dir, 'src', clean, 'index.ts'),
    path.join(dir, 'src', clean + '.ts'),
    path.join(dir, 'src', clean, 'index.tsx'),
    path.join(dir, 'src', clean + '.tsx'),
  ];
  const direct = candidates.find((candidate) => fs.existsSync(candidate));
  if (direct) return direct;
  if (sub !== '.') return sourceFromExportMap(dir, sub);
  return null;
}

/** Extract the first JSDoc block of a file (module/entry documentation). */
function firstJsdoc(text) {
  const match = text && text.match(/\/\*\*([\s\S]*?)\*\//);
  return match ? match[1] : '';
}

/** Pull a tagged line (@summary/@description) out of a JSDoc body. */
function tagValue(jsdoc, tag) {
  const re = new RegExp('@' + tag + '\\s+([\\s\\S]*?)(?=\\n\\s*\\*\\s*@|$)', 'i');
  const match = jsdoc.match(re);
  if (!match) return '';
  return cleanProse(match[1]);
}

/** Strip JSDoc line prefixes and markdown noise from a block of prose. */
function cleanProse(value) {
  return value
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').trim())
    .join(' ')
    .replace(/\{@link\s+([^}]+)\}/g, (_m, inner) => inner.split('|')[0].trim())
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts the authored summary of a source file from its first JSDoc block.
 * @param {string|null} text - The source file text.
 * @returns {string} The cleaned summary, or `''` when none is authored.
 */
function summaryOf(text) {
  const jsdoc = firstJsdoc(text);
  return tagValue(jsdoc, 'summary') || tagValue(jsdoc, 'description') || tagValue(jsdoc, 'file') || '';
}

/** Collect `export * from "./x"` targets of a barrel file. */
function starTargets(text) {
  if (!text) return [];
  return [...text.matchAll(/export\s+\*\s+from\s+["']([^"']+)["']/g)].map((m) => m[1]);
}

/** Extract candidate `@example` blocks from a file. */
function examplesOf(text) {
  if (!text) return [];
  const blocks = [];
  const re = /@example\s*\n([\s\S]*?)(?=\n\s*\*\s*@[a-zA-Z]|\*\/)/g;
  let match;
  while ((match = re.exec(text))) blocks.push(match[1]);
  return blocks.map(cleanExample).filter(Boolean);
}

/**
 * Normalizes a raw JSDoc `@example` block into usable source.
 * @summary Strips the `*` gutter, trims surrounding blank lines, unwraps a fenced
 * code block, and rejects single-line fragments.
 * @param {string} raw - The raw captured example text.
 * @returns {string} The cleaned example source, or `''` when too short.
 */
function cleanExample(raw) {
  let lines = raw
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').replace(/\s+$/, ''));
  // Drop empty leading/trailing lines.
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  // Strip a fenced wrapper.
  if (lines[0].trim().startsWith('```')) {
    lines.shift();
    if (lines.length && lines[lines.length - 1].trim() === '```') lines.pop();
  }
  // Remove a stray leading blank produced by the fence.
  while (lines.length && !lines[0].trim()) lines.shift();
  const body = lines.join('\n');
  if (body.split('\n').length < 2) return '';
  return body;
}

/** Pick the most illustrative example: prefers real imports/usages, bounded length. */
function detectLang(code, fallback) {
  const text = (code || '').trimStart();
  if (!text) return fallback || 'ts';
  if (text.startsWith('<')) return 'html';
  if (/^(-\s+uses:|uses:|on:\s|jobs:)/.test(text)) return 'yaml';
  if (/^@(use|import|mixin|include|media|font-face)/.test(text) || /^[.#][\w-]+\s*[,{]/.test(text)) return fallback === 'scss' ? 'scss' : 'css';
  if (/^(npm|npx|git|node|docker|curl|pnpm|yarn)\b/.test(text) || text.startsWith('# ') || text.startsWith('$ ')) return 'bash';
  if (/^[[{]/.test(text)) return 'json';
  return fallback || 'ts';
}

/**
 * Picks the most illustrative example from candidates.
 * @summary Scores by real `import`/`new`/`await` usage and modest length, and
 * keeps only snippets of at most 26 lines.
 * @param {string[]} list - The candidate example snippets.
 * @returns {string} The best snippet, or `''` when none qualifies.
 */
function pickExample(list) {
  const scored = list
    .filter((code) => code.split('\n').length <= 26)
    .map((code) => {
      const score =
        (/import\s/.test(code) ? 3 : 0) +
        (/new\s+[A-Z]/.test(code) ? 2 : 0) +
        (/await\s/.test(code) ? 1 : 0) +
        Math.min(code.split('\n').length, 12) / 12;
      return { code, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored.length ? scored[0].code : '';
}

/** Recursively collect `export *` child files (bounded depth) from a barrel. */
function childFiles(file, depth = 0, seen = new Set(), maxDepth = 2) {
  if (depth > maxDepth || seen.has(file)) return [];
  seen.add(file);
  const text = readIf(file);
  const out = [];
  for (const target of starTargets(text)) {
    const base = path.resolve(path.dirname(file), target);
    const candidates = [base, base + '.ts', path.join(base, 'index.ts'), base + '.tsx'];
    const resolved = candidates.find((c) => fs.existsSync(c));
    if (!resolved) continue;
    out.push(resolved, ...childFiles(resolved, depth + 1, seen, maxDepth));
  }
  return out;
}

/** First exported class/const/function declared in a file. */
function primarySymbol(text) {
  if (!text) return '';
  const re =
    /export\s+(?:default\s+)?(?:abstract\s+)?(?:class|function|const|enum|interface|type)\s+([A-Za-z_$][\w$]*)/;
  const match = text.match(re);
  return match ? match[1] : '';
}


/** Resolve a package export subpath to its source file from the `types` map. */
function sourceFromExportMap(dir, sub) {
  const pkgText = readIf(path.join(dir, 'package.json'));
  if (!pkgText) return null;
  let exportsMap;
  try {
    exportsMap = JSON.parse(pkgText).exports;
  } catch {
    return null;
  }
  const entry = exportsMap && exportsMap[sub];
  if (!entry) return null;
  const flatten = (value) => {
    if (!value) return [];
    if (typeof value === 'string') return [value];
    return Object.values(value).flatMap(flatten);
  };
  const types = flatten(entry).find((value) => /lib\/types\/.*\.d\.(m|c)?ts$/.test(value));
  if (!types) return null;
  const rel = types.replace(/^\.\/lib\/types\//, '').replace(/\.d\.(m|c)?ts$/, '');
  const candidates = [path.join(dir, 'src', rel + '.ts'), path.join(dir, 'src', rel + '.tsx'), path.join(dir, 'src', rel, 'index.ts')];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

/** Collect source files under a directory for an example fallback search. */
function scanDirForExample(startDir, limit = 80) {
  const out = [];
  const walk = (dir, depth) => {
    if (out.length >= limit || depth > 4) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (out.length >= limit) return;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
        walk(full, depth + 1);
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name) && !/\.(spec|test)\./.test(entry.name)) {
        out.push(full);
      }
    }
  };
  walk(startDir, 0);
  return out;
}

/** Find an example anywhere in the module that references the entry/symbol. */
function moduleWideExample(dir, needles) {
  const wanted = needles.filter(Boolean);
  if (!wanted.length) return null;
  for (const candidate of scanDirForExample(path.join(dir, 'src'), 600)) {
    for (const code of examplesOf(readIf(candidate))) {
      if (wanted.some((needle) => code.includes(needle))) {
        const picked = pickExample([code]);
        if (picked) return { code: picked, file: candidate };
      }
    }
  }
  return null;
}

/** Extract a usage snippet from a submodule README. */
function readmeExample(dir) {
  const readme = readIf(path.join(dir, 'README.md'));
  if (!readme) return '';
  const fences = [...readme.matchAll(/```(?:ts|tsx|js|jsx|typescript|javascript)\s*\n([\s\S]*?)```/g)].map((m) => m[1].trim());
  return pickExample(fences);
}

/**
 * Finds the first file among the candidates that declares a primary symbol.
 * @param {string[]} files - The candidate source files.
 * @returns {{symbol: string, file: string}} The symbol and its file (the first
 * file with an empty symbol when none declares one).
 */
function findSymbol(files) {
  for (const file of files) {
    const symbol = primarySymbol(readIf(file));
    if (symbol) return { symbol, file };
  }
  return { symbol: '', file: files[0] };
}

/** Build one grounded export subsection (or a gap record). */
function symbolForNeedle(file) {
  return file && fs.existsSync(file) ? primarySymbol(readIf(file)) : '';
}

/**
 * Builds one grounded export subsection, or a gap record when nothing grounds.
 * @summary Resolves the subsection source, finds the best grounded example across
 * the entrypoint and its descendants, picks a real source to cite, and assembles
 * the localized name/description/outcome for the catalogue.
 * @param {Object} mod - The module roster entry.
 * @param {string} pkgName - The package name for import paths.
 * @param {string} dir - The module's source directory.
 * @param {Object} opts - The subsection spec (label, sub, importPath, file, lang).
 * @returns {Object} The export subsection record.
 */
function buildSubsection(mod, pkgName, dir, opts) {
  const { label, sub, importPath } = opts;
  let file = opts.file
    ? path.isAbsolute(opts.file)
      ? opts.file
      : path.join(dir, opts.file)
    : resolveSource(dir, sub);
  const rel = (abs) => (abs ? path.relative(dir, abs).replace(/\\/g, '/') : '');
  const files = file ? [file, ...childFiles(file, 0, new Set(), 4)] : [];
  const uniqueFiles = [...new Set(files)];

  const entrySummary = file ? summaryOf(readIf(file)) : '';

  // Find the best grounded example across the entrypoint and its descendants.
  let example = '';
  let exampleFile = '';
  for (const candidate of uniqueFiles) {
    const picked = pickExample(examplesOf(readIf(candidate)));
    if (picked && (!example || picked.split('\n').length > 2)) {
      example = picked;
      exampleFile = candidate;
      if (/import\s/.test(picked)) break;
    }
  }
  if (!example && file && fs.existsSync(file)) {
    for (const candidate of scanDirForExample(path.dirname(file))) {
      const picked = pickExample(examplesOf(readIf(candidate)));
      if (picked) {
        example = picked;
        exampleFile = candidate;
        break;
      }
    }
  }
  if (!example && file && fs.existsSync(file)) {
    const fromReadme = readmeExample(path.dirname(file));
    if (fromReadme) {
      example = fromReadme;
      exampleFile = path.join(path.dirname(file), 'README.md');
    }
  }
  if (!example) {
    const wide = moduleWideExample(dir, [importPath, symbolForNeedle(file)]);
    if (wide) {
      example = wide.code;
      exampleFile = wide.file;
    }
  }
  const exampleSymbol = exampleFile ? primarySymbol(readIf(exampleFile)) : '';
  const { symbol: baselineSymbol } = findSymbol(uniqueFiles);
  const symbol = exampleSymbol || baselineSymbol;

  // Prefer a specific symbol summary when the entry summary is generic.
  const genericEntry = !entrySummary || /^this file exports|^entry point of|^imports .* from/i.test(entrySummary);
  const exampleSummary = exampleFile ? summaryOf(readIf(exampleFile)) : '';
  const summary = genericEntry && exampleSummary ? exampleSummary : entrySummary || exampleSummary;
  const exampleGrounded = Boolean(example);

  if (opts.css) {
    const styleExample = `@import "${importPath}";`;
    return {
      gap: false,
      record: {
        name: label,
        subpath: sub,
        importPath,
        description: {
          en: `Stylesheet shipped by ${pkgName}; import it to enable the component styles.`,
          pt: `Folha de estilos fornecida por ${pkgName}; importe-a para ativar os estilos do componente.`,
        },
        lang: 'css',
        example: styleExample,
        whatThisDoes: {
          en: `Loads the ${label} stylesheet from ${importPath}.`,
          pt: `Carrega a folha de estilos ${label} a partir de ${importPath}.`,
        },
        source: `package.json exports["${sub}"]`,
        exampleGrounded: true,
      },
    };
  }

  if (!file || !fs.existsSync(file)) {
    const reason =
      mod.name === 'for-nextjs'
        ? 'submodule not materialized at HEAD: default create-next-app scaffold only, no src entrypoint'
        : 'no source entrypoint at HEAD';
    return {
      gap: true,
      record: {
        module: mod.name,
        export: label,
        subpath: sub,
        reason,
      },
    };
  }

  if (!example && symbol) {
    example = `import { ${symbol} } from "${importPath}";`;
  }
  if (!example && opts.lang === 'scss') {
    example = `@use "${importPath}";`;
  }

  const resolvedLang = opts.lang && opts.lang !== 'ts' ? opts.lang : detectLang(example, opts.lang);
  const whatEn = summary
    ? summary
    : symbol
      ? `Imports ${symbol} from ${importPath}.`
      : `Entry point of ${importPath}.`;

  const subsection = {
    name: label,
    subpath: sub,
    importPath,
    description: { en: summary || whatEn, pt: ptExport(mod, label, summary) },
    lang: resolvedLang,
    example,
    whatThisDoes: {
      en: exampleGrounded
        ? `The example above shows ${symbol || label} in use from ${importPath}.`
        : `Imports ${symbol || label} from ${importPath}.`,
      pt: exampleGrounded
        ? `O exemplo acima demonstra ${symbol || label} em uso a partir de ${importPath}.`
        : `Importa ${symbol || label} a partir de ${importPath}.`,
    },
    source: rel(file),
    exampleGrounded,
  };

  if (!example) {
    subsection.lang = opts.lang || 'ts';
  }
  return { gap: false, record: subsection };
}

/* ------------------------------------------------------------------ *
 * Portuguese composition
 * ------------------------------------------------------------------ */

const PT_NOUNS = [
  [/secrets?/i, 'serviços de secrets'],
  [/blob/i, 'serviços de blob storage'],
  [/comms|slack|gmail|teams|telegram|discord|whatsapp|outlook/i, 'integrações de comunicação'],
  [/trigger/i, 'gatilhos'],
  [/devops/i, 'ferramentas de DevOps'],
  [/\bio\b|jira|confluence|spreadsheet|excel|airtable|sharepoint|google-docs/i, 'integrações de entrada e saída'],
  [/plugin/i, 'plugins'],
  [/calendar/i, 'integração de calendário'],
  [/sftp|ssh2/i, 'transferência de ficheiros SFTP'],
  [/redis/i, 'integração com Redis'],
  [/keycloak/i, 'integração com Keycloak'],
  [/docker/i, 'integração com Docker'],
  [/kibana/i, 'integração com Kibana'],
  [/nest/i, 'integração com NestJS'],
  [/loader/i, 'carregamento dinâmico'],
  [/namespace/i, 'namespaces e autorização'],
  [/feature-flag/i, 'feature flags'],
  [/migration/i, 'migrações'],
  [/query/i, 'construção de queries'],
  [/model/i, 'definições de modelos'],
  [/repository/i, 'repositórios'],
  [/service/i, 'serviços'],
  [/decorat/i, 'decoradores'],
  [/validat/i, 'validação'],
  [/auth/i, 'autenticação'],
  [/controller/i, 'controladores'],
  [/event/i, 'eventos'],
  [/task/i, 'tarefas'],
  [/worker/i, 'workers'],
  [/cli|command/i, 'framework de CLI'],
  [/input/i, 'entrada interativa'],
  [/output|writer/i, 'saída formatada'],
  [/utils?|utilit/i, 'utilitários'],
  [/metadata/i, 'metadados'],
  [/constant/i, 'constantes'],
  [/type/i, 'tipos'],
  [/error/i, 'erros'],
  [/cache/i, 'cache'],
  [/web/i, 'integração web'],
  [/fs|filesystem/i, 'sistema de ficheiros'],
  [/crypto|jwt/i, 'criptografia e JWT'],
  [/release/i, 'automação de releases'],
  [/theme|style/i, 'estilos e temas'],
  [/component/i, 'componentes'],
  [/pipe/i, 'pipes'],
  [/directive/i, 'diretivas'],
  [/engine/i, 'motor de renderização'],
];

/**
 * Builds the localized Portuguese description of an export subsection.
 * @param {Object} mod - The module roster entry.
 * @param {string} label - The subsection label.
 * @param {string} summary - The authored English summary.
 * @returns {string} A Portuguese one-line description of the export.
 */
function ptExport(mod, label, summary) {
  const haystack = `${label} ${summary}`;
  const noun = (PT_NOUNS.find(([re]) => re.test(haystack)) || [null, 'APIs públicas'])[1];
  return `${noun.charAt(0).toUpperCase() + noun.slice(1)} de ${label} (@decaf-ts/${mod.name}).`;
}

/* ------------------------------------------------------------------ *
 * Main APIs (grounded by the authored feature/examples copy)
 * ------------------------------------------------------------------ */

function subjectOf(code) {
  if (!code) return '';
  const imported = code.match(/import\s+(?:type\s+)?\{([^}]+)\}/);
  if (imported) return imported[1].split(',')[0].replace(/\bas\b.*/, '').trim();
  const created = code.match(/new\s+([A-Z][\w$]*)/);
  if (created) return created[1];
  return '';
}

/** Source files under a module's `src` tree that mention a token. */
function grepSource(dir, needle) {
  if (!needle) return [];
  const result = require('child_process').spawnSync(
    'grep',
    ['-rl', '--include=*.ts', '--include=*.tsx', needle, path.join(dir, 'src')],
    { encoding: 'utf8' }
  );
  return (result.stdout || '').trim().split('\n').filter(Boolean);
}

/** First custom-element selector in an HTML example, e.g. `ngx-decaf-model-renderer`. */
function htmlTagOf(code) {
  const match = code && code.match(/<([a-z][\w-]*-[\w-]+)\b/);
  return match ? match[1] : '';
}

/**
 * Resolve a real, existing source path to cite when an example's subject cannot
 * be located. Styled packages cite their Sass sources, reusable actions cite the
 * workflow/action the snippet calls, and anything else falls back to the
 * module's real entrypoint (or its package manifest).
 */
function realFallbackSource(mod, code) {
  const dir = dirOf(mod);
  const special = SPECIAL[mod.name];
  const rel = (abs) => path.relative(dir, abs).replace(/\\/g, '/');

  if (special && special.files) {
    const files = special.files.map((f) => f.file).filter((f) => fs.existsSync(path.join(dir, f)));
    const hit = files.find((f) => {
      const base = path.basename(f, path.extname(f));
      return code && (code.includes(base) || code.includes(f.replace(/^src\//, '')));
    });
    return hit || files[0] || null;
  }

  if (special && special.actions) {
    const workflow = code && code.match(/\.github\/workflows\/([\w.-]+)/);
    if (workflow) {
      const file = path.join(dir, '.github', 'workflows', workflow[1]);
      if (fs.existsSync(file)) return rel(file);
    }
    const action = code && code.match(/actions\/([\w.-]+)\//);
    if (action) {
      const file = path.join(dir, 'actions', action[1]);
      if (fs.existsSync(file)) return rel(file);
    }
    const workflows = path.join(dir, '.github', 'workflows');
    if (fs.existsSync(workflows)) {
      const first = fs.readdirSync(workflows).sort().find((f) => /\.ya?ml$/.test(f));
      if (first) return rel(path.join(workflows, first));
    }
  }

  for (const candidate of ['src/index.ts', 'src/index.tsx', 'src/lib/public-apis.ts']) {
    if (fs.existsSync(path.join(dir, candidate))) return candidate;
  }
  for (const candidate of scanDirForExample(path.join(dir, 'src'), 40)) {
    return rel(candidate);
  }
  return fs.existsSync(path.join(dir, 'package.json')) ? 'package.json' : null;
}

/**
 * Resolves a real source file to cite as the provenance of an example.
 * @summary Prefers the declaration file of the example's subject symbol, then the
 * declaration of an HTML component selector, then a real fallback file; always a
 * path that exists at HEAD.
 * @param {Object} mod - The module roster entry.
 * @param {string} code - The example source whose provenance is cited.
 * @returns {string} The module-relative source path to cite.
 */
function citeExample(mod, code) {
  const dir = dirOf(mod);
  const subject = subjectOf(code);
  if (subject) {
    // Prefer the symbol's declaration file, else any source file mentioning it.
    const files = grepSource(dir, subject);
    const decl = files.find((f) => {
      const text = readIf(path.resolve(f)) || '';
      return new RegExp('export\\s+(?:abstract\\s+)?(?:class|const|function)\\s+' + subject + '\\b').test(text);
    });
    const file = decl || files[0];
    if (file) return path.relative(dir, file).replace(/\\/g, '/');
  }
  // An HTML example names a real component selector; cite its declaration.
  const tag = htmlTagOf(code);
  if (tag) {
    const file = grepSource(dir, tag)[0];
    if (file) return path.relative(dir, file).replace(/\\/g, '/');
  }
  return realFallbackSource(mod, code) || mod.name + '/package.json';
}

/**
 * Validates an authored outcome line, rejecting enumerated or too-short text.
 * @param {*} value - The candidate outcome value.
 * @returns {string|null} The trimmed outcome, or `null` when it does not qualify.
 */
function cleanOutcome(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return null;
  if (/^\d+[.)]\s/.test(text)) return null;
  if (text.length < 40) return null;
  if (/^[\w.-]+,\s*[\w.-]+$/.test(text)) return null;
  return text;
}

/**
 * Builds the localized "what this does" outcome of an example.
 * @summary Uses the authored `{en, pt}` context when both are valid, otherwise
 * derives a grounded fallback sentence from the feature title.
 * @param {Object|undefined} context - The authored outcome context.
 * @param {Object|string} title - The localized feature title.
 * @returns {{en: string, pt: string}} The localized outcome sentences.
 */
function outcomeOf(context, title) {
  const en = context && typeof context === 'object' ? cleanOutcome(context.en) : null;
  const pt = context && typeof context === 'object' ? cleanOutcome(context.pt) : null;
  if (en && pt) return { en, pt };
  const t = title && typeof title === 'object' ? title : { en: '', pt: '' };
  return {
    en: `The example above shows ${t.en} in use.`,
    pt: `O exemplo acima mostra ${t.pt} em uso.`,
  };
}

/**
 * Builds the main-APIs section of a module from its authored features.
 * @summary Maps up to six authored features to grounded main-API records with a
 * real cited source, and returns `[]` for a submodule that has no materialized
 * source tree (so it never publishes ungrounded claims).
 * @param {Object} mod - The module roster entry.
 * @returns {Object[]} The grounded main-API records.
 */
function buildMainApis(mod) {
  const dir = dirOf(mod);
  // A submodule with no materialized source tree and no declared source layout
  // has no groundable API surface, so it must not publish main-API claims (it is
  // recorded in the gap register instead).
  const hasSource =
    fs.existsSync(path.join(dir, 'package.json')) ||
    fs.existsSync(path.join(dir, 'src')) ||
    Boolean(SPECIAL[mod.name]);
  if (!hasSource) return [];
  const features = (mod.features || []).slice(0, 6);
  return features.map((feature) => {
    const example = (feature.examples || [])[0] || {};
    return {
      name: feature.title,
      description: feature.description,
      lang: example.lang || 'ts',
      example: example.code || '',
      whatThisDoes: outcomeOf(example.context, feature.title),
      source: citeExample(mod, example.code || ''),
    };
  });
}

/* ------------------------------------------------------------------ *
 * Module subsection assembly
 * ------------------------------------------------------------------ */

function packageExports(mod) {
  const pkg = readIf(path.join(dirOf(mod), 'package.json'));
  if (!pkg) return null;
  try {
    const parsed = JSON.parse(pkg);
    if (!parsed.exports) return [];
    const keys = Object.keys(parsed.exports);
    // A map such as `{ "require": "./lib/index.cjs", "import": "./lib/esm/index.js" }`
    // describes the package root conditionally; those keys are conditions, not
    // subpaths. Per the Node exports spec every subpath key starts with ".", so a
    // map with no such key is a single root entry, never a list of entrypoints.
    if (!keys.some((key) => key === '.' || key.startsWith('./'))) return ['.'];
    return keys;
  } catch {
    return null;
  }
}

/**
 * Enumerates the export subsections of a module.
 * @summary Handles the styled (`files`) and reusable-action (`actions`) special
 * layouts explicitly, otherwise enumerates the package `exports` subpaths. Each
 * subsection is de-duplicated by file/subpath.
 * @param {Object} mod - The module roster entry.
 * @returns {Object[]} The subsection specs, each tagged with its package name.
 */
function subsectionsFor(mod) {
  const dir = dirOf(mod);
  const special = SPECIAL[mod.name];
  const pkgName = mod.package;
  const list = [];
  const seen = new Set();
  const push = (entry) => {
    const key = entry.file || entry.sub;
    if (seen.has(key)) return;
    seen.add(key);
    list.push({ ...entry, pkgName });
  };

  if (special && special.files) {
    special.files.forEach((f) => push({ ...f, importPath: f.importPath, lang: 'scss' }));
    return list;
  }
  if (special && special.actions) {
    const actionsRoot = path.join(dir, 'actions');
    for (const action of fs.readdirSync(actionsRoot).sort()) {
      const yml = path.join(actionsRoot, action, 'action.yml');
      const text = readIf(yml);
      if (!text) continue;
      const name = (text.match(/^name:\s*"?(.*?)"?\s*$/m) || [])[1] || humanize(action);
      const description = (text.match(/^description:\s*"?(.*?)"?\s*$/m) || [])[1] || '';
      push({
        label: name,
        sub: `actions/${action}`,
        file: yml,
        importPath: `decaf-ts/reusable-actions/actions/${action}`,
        lang: 'yaml',
        overrideSummary: description,
        example: `- uses: decaf-ts/reusable-actions/actions/${action}@v1`,
      });
    }
    return list;
  }

  const rootIndex = path.join(dir, 'src', 'index.ts');
  const rootText = readIf(rootIndex);
  const groups = rootText ? starTargets(rootText).map((t) => t.replace(/^\.\//, '')) : [];

  const exportsList = packageExports(mod);
  if (special && special.groups) {
    for (const group of special.groups) {
      push({ label: humanize(group), sub: `./${group}`, file: resolveSource(dir, group), importPath: pkgName });
    }
    return list;
  }
  if (special && special.entry) {
    const entryFile = path.join(dir, special.entry);
    const entryText = readIf(entryFile);
    const groupNames = starTargets(entryText).map((t) => t.replace(/^\.\//, ''));
    for (const group of groupNames) {
      let label = group.split('/').pop();
      let file;
      if (group.includes('.module')) {
        file = path.join(dir, 'src', 'lib', group + '.ts');
        label = 'Common module';
      } else {
        file = path.join(dir, 'src', 'lib', group, 'index.ts');
        if (!fs.existsSync(file)) file = path.join(dir, 'src', 'lib', group + '.ts');
      }
      push({ label: humanize(label), sub: `./${group}`, file, importPath: '@decaf-ts/for-angular' });
    }
    (special.extra || []).forEach((extra) =>
      push({ label: humanize(extra.label), sub: extra.sub, file: path.join(dir, extra.file), importPath: extra.importPath })
    );
    return list;
  }

  // Default: package export subpaths, with a single "." expanded into the root
  // barrel groups so every internally exported submodule gets its own subsection.
  const subs = exportsList && exportsList.length ? exportsList : ['.'];
  const realSubs = subs.filter((s) => s !== '.' && !s.includes('*') && s !== './package.json');
  if (rootText && groups.length) {
    for (const group of groups) {
      if (/\.js$/.test(group)) continue;
      push({ label: humanize(group), sub: group === 'index' ? '.' : `./${group}`, file: resolveSource(dir, group), importPath: pkgName });
    }
  }
  for (const sub of realSubs) {
    const label = humanize(sub);
    const css = /\.css$/.test(sub);
    push({
      label,
      sub,
      file: css ? null : resolveSource(dir, sub),
      importPath: pkgName + sub.replace(/^\./, ''),
      css,
    });
  }
  if (!list.length) {
    // Fallback: root barrel groups, else a single root entrypoint.
    if (groups.length) {
      for (const group of groups) push({ label: humanize(group), sub: `./${group}`, file: resolveSource(dir, group), importPath: pkgName });
    } else {
      push({ label: 'Main entry', sub: '.', file: rootIndex, importPath: pkgName });
    }
  }
  return list;
}

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

function main() {
  const result = {};
  const gaps = [];
  const missing = [];
  const previous = (() => {
    try {
      return JSON.parse(fs.readFileSync(apisPath, 'utf8'));
    } catch {
      return {};
    }
  })();

  const present = modules.filter((mod) => fs.existsSync(dirOf(mod)));
  if (!present.length) {
    console.log('collect-module-apis: no sibling module sources found; keeping existing asset.');
    return;
  }

  for (const mod of modules) {
    const dir = dirOf(mod);
    if (!fs.existsSync(dir)) {
      missing.push(mod.name);
      if (previous[mod.name]) result[mod.name] = previous[mod.name];
      continue;
    }
    const exportsOut = [];
    for (const entry of subsectionsFor(mod)) {
      // Special overrides (actions/style files can carry explicit example/summary).
      const built = buildSubsection(mod, entry.pkgName, dir, entry);
      if (built.gap) {
        gaps.push(built.record);
        continue;
      }
      if (entry.overrideSummary) {
        built.record.description.en = entry.overrideSummary;
        built.record.description.pt = `Action composta ${built.record.name} do pacote decaf-ts/reusable-actions.`;
      }
      if (entry.example) built.record.example = entry.example;
      if (entry.lang) built.record.lang = entry.lang;
      if (!built.record.example) {
        gaps.push({
          module: mod.name,
          export: built.record.name,
          subpath: built.record.subpath,
          reason: 'no grounded example and no exported symbol found',
        });
      }
      exportsOut.push(built.record);
    }
    result[mod.name] = {
      role: mod.summary,
      mainApis: buildMainApis(mod),
      exports: exportsOut,
    };
  }

  for (const name of missing) {
    gaps.push({ module: name, export: '*', subpath: '.', reason: 'module source tree not present at HEAD' });
  }

  const existing = readIf(apisPath);
  fs.writeFileSync(apisPath, JSON.stringify(result, null, 1));
  fs.writeFileSync(
    gapsPath,
    JSON.stringify(
      {
        generatedFrom: 'source at monorepo HEAD',
        usedPreviousAsset: Boolean(existing),
        gaps,
      },
      null,
      1
    )
  );

  const exportCount = Object.values(result).reduce((sum, m) => sum + m.exports.length, 0);
  const exampleCount = Object.values(result).reduce(
    (sum, m) => sum + m.exports.filter((e) => e.example).length,
    0
  );
  console.log(
    `module-apis: ${Object.keys(result).length} modules, ${exportCount} export subsections, ${exampleCount} with examples, ${gaps.length} gaps.`
  );
}

main();
