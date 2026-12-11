import { Component, Input, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { highlightCode } from './highlight';

/**
 * @module app/components/CodeBlockComponent
 * @description Syntax-highlighted, copy-friendly code panel shared by the module,
 * integration and application showcase pages.
 * @summary Renders an optional title bar, the requested language label and the
 * highlighted code. Highlighting is delegated to the framework-free
 * {@link highlightCode} helper and memoized per `(code, lang)` pair so re-renders
 * never re-run the tokenizer. The highlighted markup is trusted HTML because it is
 * produced locally by the escaping highlighter, never from remote input.
 */

/**
 * @description Angular component rendering one highlighted code block.
 * @summary A standalone component with a `code`/`lang`/`title`/`ariaLabel` input
 * contract. The {@link html} getter returns the sanitized, memoized highlight of
 * the current code, so templates can bind it with `[innerHTML]`.
 * @class
 * @example
 * <app-code-block [code]="snippet" [lang]="'ts'" [title]="'CoreService'"></app-code-block>
 */
@Component({
  selector: 'app-code-block',
  standalone: true,
  templateUrl: './code-block.component.html',
  styleUrl: './code-block.component.scss',
})
export class CodeBlockComponent {
  private readonly sanitizer = inject(DomSanitizer);

  /** @description The raw source code to highlight. */
  @Input() code = '';
  /** @description The language identifier used to pick a highlighter (defaults to `ts`). */
  @Input() lang = 'ts';
  /** @description Optional panel title (for example the API or module name). */
  @Input() title = '';
  /** @description Optional accessible label for the code region. */
  @Input() ariaLabel = '';

  private cachedCode = '';
  private cachedLang = '';
  private cachedHtml: SafeHtml | null = null;

  /**
   * @description The sanitized, memoized highlight of the current code.
   * @summary Recomputes only when `code` or `lang` changes; otherwise returns the
   * cached `SafeHtml`. The result is produced by {@link highlightCode}, which
   * HTML-escapes the source, and is marked trusted for `[innerHTML]` binding.
   * @returns {SafeHtml} The highlighted, trusted HTML.
   */
  get html(): SafeHtml {
    if (this.cachedHtml && this.cachedCode === this.code && this.cachedLang === this.lang) {
      return this.cachedHtml;
    }
    this.cachedCode = this.code;
    this.cachedLang = this.lang;
    this.cachedHtml = this.sanitizer.bypassSecurityTrustHtml(highlightCode(this.code, this.lang));
    return this.cachedHtml;
  }

  /**
   * @description The normalized language label rendered in the panel header.
   * @returns {string} The lower-cased language, defaulting to `ts`.
   */
  get language(): string {
    return (this.lang || 'ts').toLowerCase();
  }
}
