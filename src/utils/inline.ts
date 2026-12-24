import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * Formats one line of text from the YAML data files as HTML.
 *
 * Two things are understood, everything else is shown as written:
 *   - links:  [text](https://address)
 *   - math:   $N_p$   (LaTeX, typeset with KaTeX when the site is built)
 */

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const MATH = /\$([^$\n]+)\$/;

const LINK_CLASS =
  'text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary dark:text-blue-400 dark:decoration-blue-400/40 dark:hover:decoration-blue-400';

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Plain text with `$...$` segments typeset as math. */
const withMath = (text: string): string =>
  text
    .split(MATH)
    .map((part, index) => (index % 2 === 1 ? katex.renderToString(part, { throwOnError: false }) : escapeHtml(part)))
    .join('');

export const inline = (text = ''): string => {
  let html = '';
  let last = 0;

  for (const match of text.matchAll(LINK)) {
    const [whole, label, href] = match;
    const start = match.index ?? 0;
    html += withMath(text.slice(last, start));
    html += `<a class="${LINK_CLASS}" href="${escapeHtml(href)}">${withMath(label)}</a>`;
    last = start + whole.length;
  }

  return html + withMath(text.slice(last));
};

/** The same text without links or math markup, for places that need plain text (page titles, alt text). */
export const plain = (text = ''): string => text.replace(LINK, '$1').replace(/\$/g, '');
