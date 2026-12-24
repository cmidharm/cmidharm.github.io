/**
 * Reads the talks and the workshops/conferences lists from the LaTeX source of the CV.
 *
 * Any `.tex` file in `src/data/` is read. Two sections are looked for, by their `\section{...}` title:
 *   - a title containing "talk"                                   -> Research talks
 *   - a title containing "participation", "workshop" or "conference" -> Workshops and conferences
 *
 * Inside a section every `\item {...}` or `\cvitem{...}{...}` is one entry, shown in the order and with the wording of
 * the CV. `{\em ...}` becomes italics, `\href{address}{text}` a link, `$...$` stays math. Lines starting with `%` are
 * ignored. The result is text in the small syntax of `~/utils/inline`.
 */

const ACCENTS: Record<string, Record<string, string>> = {
  '"': { a: 'ä', o: 'ö', u: 'ü', e: 'ë', i: 'ï', A: 'Ä', O: 'Ö', U: 'Ü' },
  "'": { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', c: 'ć', n: 'ń', E: 'É' },
  '`': { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù' },
  '^': { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û' },
  '~': { n: 'ñ', a: 'ã', o: 'õ' },
};

/** The `{...}` group that starts at `start` (after optional spaces): its content and the position after it. */
const group = (text: string, start: number): [string, number] | undefined => {
  let i = start;
  while (/\s/.test(text[i] ?? '')) i++;
  if (text[i] !== '{') return undefined;
  let depth = 0;
  for (let j = i; j < text.length; j++) {
    if (text[j] === '\\') j++;
    else if (text[j] === '{') depth++;
    else if (text[j] === '}' && --depth === 0) return [text.slice(i + 1, j), j + 1];
  }
  return undefined;
};

/** Replaces every `\name{a}{b}...` (with `count` groups) using `render`. */
const command = (text: string, name: string, count: number, render: (...parts: string[]) => string): string => {
  const marker = `\\${name}`;
  let result = '';
  let at = 0;
  for (;;) {
    const found = text.indexOf(marker, at);
    if (found < 0 || /[a-zA-Z]/.test(text[found + marker.length] ?? '')) {
      if (found < 0) return result + text.slice(at);
      result += text.slice(at, found + marker.length);
      at = found + marker.length;
      continue;
    }
    const parts: string[] = [];
    let end = found + marker.length;
    for (let n = 0; n < count; n++) {
      const next = group(text, end);
      if (!next) break;
      parts.push(next[0]);
      end = next[1];
    }
    if (parts.length < count) {
      result += text.slice(at, found + marker.length);
      at = found + marker.length;
      continue;
    }
    result += text.slice(at, found) + render(...parts);
    at = end;
  }
};

/** Text outside math: LaTeX markup removed, special characters written out. */
const words = (text: string): string =>
  text
    .replace(
      /\\(["'`^~])\{?([a-zA-Z])\}?/g,
      (_whole, accent: string, letter: string) => ACCENTS[accent]?.[letter] ?? letter
    )
    .replace(/\\(?:vspace|hspace)\*?\{[^}]*\}/g, '')
    .replace(/\\(?:noindent|newline|smallskip|medskip|bigskip|par)\b/g, ' ')
    .replace(/\\\\/g, ' ')
    .replace(/\\([&%#_$])/g, '$1')
    .replace(/\\[a-zA-Z]+\s*/g, '')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/~/g, ' ')
    .replace(/``|''/g, '"')
    .replace(/[{}]/g, '');

const toInline = (source: string): string => {
  let text = source;
  text = command(text, 'href', 2, (url, label) => `[${label.trim()}](${url.trim()})`);
  text = command(text, 'url', 1, (url) => `[${url.trim()}](${url.trim()})`);
  for (const name of ['emph', 'textit', 'textsl']) text = command(text, name, 1, (inner) => `*${inner.trim()}*`);
  for (const name of ['textbf', 'textsc', 'textrm', 'mbox']) text = command(text, name, 1, (inner) => inner);
  // {\em ...} and {\it ...}
  text = text.replace(/\{\s*\\(?:em|it|sl)\b\s*([^{}]*)\}/g, (_whole, inner: string) => `*${inner.trim()}*`);

  return text
    .split(/(\$[^$]*\$)/)
    .map((part, index) => {
      if (index % 2 === 0) return words(part);
      const math = part.slice(1, -1).trim();
      if (/^[\d.,]+$/.test(math)) return math; // $2026$
      const ordinal = /^(\d+)\^\{?(st|nd|rd|th)\}?$/.exec(math); // $4^{th}$
      return ordinal ? ordinal[1] + ordinal[2] : `$${math}$`;
    })
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;])/g, '$1')
    .trim();
};

const items = (body: string): string[] => {
  const found: string[] = [];
  const start = /\\(cvitem|item)(?![a-zA-Z])/g;
  for (let match = start.exec(body); match; match = start.exec(body)) {
    let at = match.index + match[0].length;
    if (match[1] === 'cvitem') {
      const label = group(body, at); // the bullet
      if (!label) continue;
      at = label[1];
    }
    const content = group(body, at);
    const next = body.slice(at).search(/\\(?:cvitem|item)(?![a-zA-Z])|\\end\{/);
    const raw = content ? content[0] : body.slice(at, next < 0 ? undefined : at + next);
    const text = toInline(raw);
    if (text) found.push(text);
    if (content) start.lastIndex = content[1];
  }
  return found;
};

export const readCvTex = (sources: string[]): { talks: string[]; workshops: string[] } => {
  const result = { talks: [] as string[], workshops: [] as string[] };

  for (const source of sources) {
    const text = source.replace(/(^|[^\\])%.*$/gm, '$1'); // comments
    const sections = text.split(/\\section\*?(?=\s*\{)/).slice(1);
    for (const section of sections) {
      const heading = group(section, 0);
      if (!heading) continue;
      const title = heading[0].toLowerCase();
      const key = title.includes('talk')
        ? 'talks'
        : /participation|workshop|conference/.test(title)
          ? 'workshops'
          : undefined;
      if (key && result[key].length === 0) result[key] = items(section.slice(heading[1]));
    }
  }

  return result;
};
