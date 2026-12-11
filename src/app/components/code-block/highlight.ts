/**
 * @module app/components/code-block/highlight
 * @description Framework-free, dependency-free syntax highlighter used by the
 * module, integration and application showcase code panels.
 * @summary Every `highlight*` helper first HTML-escapes the source, then wraps the
 * matched tokens in `<span class="tok-*">` elements, so the output is safe to bind
 * as trusted HTML. It covers the languages the site documents (TypeScript, shell,
 * JSON, YAML and CSS/SCSS); unknown languages fall back to TypeScript and plain
 * HTML is escaped only. No DOM, Angular or network access is used, which keeps the
 * helper unit-testable and reusable.
 */

/**
 * @description HTML-escape lookup for the three reserved markup characters.
 * @constant
 * @type {Object}
 * @memberOf module:app/components/code-block/highlight
 */
const ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

/**
 * @description Escapes `&`, `<` and `>` so highlighted source cannot inject markup.
 * @param {string} value - The raw source fragment.
 * @returns {string} The escaped fragment.
 */
function escapeHtml(value: string): string {
  return value.replace(/[&<>]/g, (char) => ESCAPE[char]);
}

/**
 * @description Alternation of the TypeScript/JavaScript keywords the highlighter
 * treats as `tok-kw`.
 * @constant
 * @type {string}
 * @memberOf module:app/components/code-block/highlight
 */
const TS_KEYWORDS =
  'abstract|as|async|await|break|case|catch|class|const|continue|declare|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|infer|instanceof|interface|is|keyof|let|namespace|new|of|private|protected|public|readonly|return|satisfies|set|static|super|switch|this|throw|try|type|typeof|undefined|null|true|false|void|while|yield';

/**
 * @description The ordered token pattern for TypeScript/JavaScript: comments,
 * strings, keywords, decorators, numbers and PascalCase type names, captured in
 * that precedence so the replacer can classify each match.
 * @constant
 * @type {RegExp}
 * @memberOf module:app/components/code-block/highlight
 */
const TS_PATTERN = new RegExp(
  [
    '(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)',
    "('(?:\\\\.|[^'\\\\])*'|\"(?:\\\\.|[^\"\\\\])*\"|`(?:\\\\.|[^`\\\\])*`)",
    `\\b(${TS_KEYWORDS})\\b`,
    '(@[A-Za-z_$][\\w$]*)',
    '\\b(\\d[\\d._]*(?:x[0-9a-fA-F]+)?)\\b',
    '\\b([A-Z][A-Za-z0-9_$]*)\\b',
  ].join('|'),
  'g'
);

/**
 * @description Highlights TypeScript/JavaScript source with the shared token pattern.
 * @param {string} code - The raw TypeScript source.
 * @returns {string} The escaped, token-wrapped HTML.
 */
function highlightTs(code: string): string {
  let result = '';
  let last = 0;
  let match: RegExpExecArray | null;
  TS_PATTERN.lastIndex = 0;
  while ((match = TS_PATTERN.exec(code))) {
    result += escapeHtml(code.slice(last, match.index));
    const [token, comment, str, keyword, decorator, number, typeName] = match;
    const cls = comment
      ? 'tok-com'
      : str
        ? 'tok-str'
        : keyword
          ? 'tok-kw'
          : decorator
            ? 'tok-dec'
            : number
              ? 'tok-num'
              : typeName
                ? 'tok-typ'
                : '';
    result += cls ? `<span class="${cls}">${escapeHtml(token)}</span>` : escapeHtml(token);
    last = match.index + token.length;
  }
  result += escapeHtml(code.slice(last));
  return result;
}

/**
 * @description Highlights shell/bash source: `#` comments, quoted strings and
 * dashed flags.
 * @param {string} code - The raw shell source.
 * @returns {string} The escaped, token-wrapped HTML.
 */
function highlightBash(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const escaped = escapeHtml(line);
      return escaped
        .replace(/(^|\s)(#.*)$/, (_m, space, comment) => `${space}<span class="tok-com">${comment}</span>`)
        .replace(/('[^']*'|"[^"]*")/g, '<span class="tok-str">$1</span>')
        .replace(/(^|\s)(--?[A-Za-z][\w-]*)/g, (_m, space, flag) => `${space}<span class="tok-dec">${flag}</span>`);
    })
    .join('\n');
}

/**
 * @description Highlights JSON source: object keys, string values, booleans/null
 * and numbers.
 * @param {string} code - The raw JSON source.
 * @returns {string} The escaped, token-wrapped HTML.
 */
function highlightJson(code: string): string {
  const escaped = escapeHtml(code);
  return escaped
    .replace(/"([^"\n]+)"(\s*:)/g, '<span class="tok-key">"$1"</span>$2')
    .replace(/:\s*(\[|\{)/g, ': $1')
    .replace(/(:\s*)("[^"]*")/g, '$1<span class="tok-str">$2</span>')
    .replace(/\b(true|false|null)\b/g, '<span class="tok-kw">$1</span>')
    .replace(/(:\s*)(-?\d[\d.]*)/g, '$1<span class="tok-num">$2</span>');
}

/**
 * @description Highlights YAML source: full-line and trailing `#` comments, keys
 * and quoted strings.
 * @param {string} code - The raw YAML source.
 * @returns {string} The escaped, token-wrapped HTML.
 */
function highlightYaml(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const escaped = escapeHtml(line);
      if (/^\s*#/.test(line)) return `<span class="tok-com">${escaped}</span>`;
      return escaped
        .replace(/^(\s*)([\w.-]+)(:)/, '$1<span class="tok-key">$2</span>$3')
        .replace(/(#.*)$/, '<span class="tok-com">$1</span>')
        .replace(/('[^']*'|"[^"]*")/g, '<span class="tok-str">$1</span>');
    })
    .join('\n');
}

/**
 * @description Highlights CSS/SCSS source: `//` comments, at-rules, hex colours,
 * custom properties and quoted strings.
 * @param {string} code - The raw CSS/SCSS source.
 * @returns {string} The escaped, token-wrapped HTML.
 */
function highlightCss(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const escaped = escapeHtml(line);
      if (/^\s*\/\//.test(line)) return `<span class="tok-com">${escaped}</span>`;
      return escaped
        .replace(/(@[\w-]+)/g, '<span class="tok-dec">$1</span>')
        .replace(/(#[0-9a-fA-F]{3,8})\b/g, '<span class="tok-num">$1</span>')
        .replace(/(--[\w-]+)/g, '<span class="tok-key">$1</span>')
        .replace(/('[^']*'|"[^"]*")/g, '<span class="tok-str">$1</span>');
    })
    .join('\n');
}

/**
 * @description Highlights source code for the requested language.
 * @summary Dispatches to the bash, JSON, YAML or CSS highlighter by language
 * alias, escapes HTML-only content verbatim, and falls back to the TypeScript
 * highlighter for any other (or missing) language. An empty input yields `''`.
 * @param {string} code - The raw source to highlight.
 * @param {string} [lang] - The language identifier/alias (`bash`/`sh`/`shell`,
 * `json`, `yaml`/`yml`, `css`/`scss`, `html`, otherwise TypeScript).
 * @returns {string} The escaped, token-wrapped HTML (empty for empty input).
 */
export function highlightCode(code: string, lang?: string): string {
  const language = (lang || '').toLowerCase();
  if (!code) return '';
  if (language === 'bash' || language === 'sh' || language === 'shell') return highlightBash(code);
  if (language === 'json') return highlightJson(code);
  if (language === 'yaml' || language === 'yml') return highlightYaml(code);
  if (language === 'css' || language === 'scss') return highlightCss(code);
  if (language === 'html') return escapeHtml(code);
  return highlightTs(code);
}
