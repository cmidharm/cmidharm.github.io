import type { Publication } from '~/types';

/**
 * Reads a BibTeX file (src/data/publication.bib) into the two lists of the
 * Research page. An entry goes under "Submitted papers" when its `keywords`
 * contain `preprint`; entries marked `preparation` are left out; every other
 * entry is a published paper.
 *
 * Lines starting with % are ignored, except `% DOI = {…}` and `% URL = {…}`:
 * those are still used to link the title.
 */

type Fields = Record<string, string>;

const ACCENTS: Record<string, string> = {
  '"': '\u0308',
  "'": '\u0301',
  '`': '\u0300',
  '^': '\u0302',
  '~': '\u0303',
  c: '\u0327',
  v: '\u030C',
  u: '\u0306',
  H: '\u030B',
  '=': '\u0304',
  '.': '\u0307',
};
const LETTERS: Record<string, string> = {
  '\\i': 'ı',
  '\\j': 'ȷ',
  '\\ss': 'ß',
  '\\o': 'ø',
  '\\O': 'Ø',
  '\\l': 'ł',
  '\\L': 'Ł',
  '\\ae': 'æ',
  '\\AE': 'Æ',
  '\\aa': 'å',
  '\\AA': 'Å',
};

/** LaTeX text to plain text: accents, dashes and protective braces. Math between $…$ is left alone. */
const clean = (value = ''): string =>
  value
    .split(/(\$[^$]*\$)/)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part
            .replace(/\\([`'^"~=.])\s*\{?\\?([A-Za-z])\}?/g, (_, accent, letter) =>
              (letter + ACCENTS[accent]).normalize('NFC')
            )
            .replace(/\\([cvuH])\s*\{\\?([A-Za-z])\}/g, (_, accent, letter) =>
              (letter + ACCENTS[accent]).normalize('NFC')
            )
            .replace(/\\(?:i|j|ss|o|O|l|L|ae|AE|aa|AA)(?![A-Za-z])/g, (match) => LETTERS[match])
            .replace(/\\href\s*\{[^{}]*\}/g, '')
            .replace(/\\([&%#_ ])/g, '$1')
            .replace(/---/g, '—')
            .replace(/--/g, '–')
            .replace(/~/g, ' ')
            .replace(/[{}]/g, '')
    )
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

/** The value that starts at `start`: {…} with nested braces, "…", or a bare word. */
const readValue = (text: string, start: number): [string, number] => {
  let i = start;
  while (/\s/.test(text[i] ?? '')) i++;
  if (text[i] === '{') {
    let depth = 0;
    const from = i + 1;
    for (; i < text.length; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}' && --depth === 0) return [text.slice(from, i), i + 1];
    }
    throw new Error('a { is never closed');
  }
  if (text[i] === '"') {
    const end = text.indexOf('"', i + 1);
    if (end < 0) throw new Error('a " is never closed');
    return [text.slice(i + 1, end), end + 1];
  }
  const match = /^[^,}\s]*/.exec(text.slice(i));
  return [match ? match[0] : '', i + (match ? match[0].length : 0)];
};

const parseEntries = (source: string): Fields[] => {
  const text = source
    .split('\n')
    .map((line) => line.replace(/^\s*%+\s*(?=(?:doi|url)\s*=)/i, ''))
    .filter((line) => !/^\s*%/.test(line))
    .join('\n');

  const entries: Fields[] = [];
  const header = /@(\w+)\s*\{\s*([^,\s]+)\s*,/g;
  let match: RegExpExecArray | null;
  while ((match = header.exec(text))) {
    if (/^(comment|string|preamble)$/i.test(match[1])) continue;
    const fields: Fields = { key: match[2] };
    let i = header.lastIndex;
    for (;;) {
      const field = /^\s*([A-Za-z][\w-]*)\s*=/.exec(text.slice(i));
      if (!field) break;
      try {
        const [value, next] = readValue(text, i + field[0].length);
        fields[field[1].toLowerCase()] = value;
        i = next;
      } catch (error) {
        throw new Error(`entry "${match[2]}", line "${field[1]}": ${(error as Error).message}`, { cause: error });
      }
      const comma = /^\s*,/.exec(text.slice(i));
      if (comma) i += comma[0].length;
    }
    header.lastIndex = i;
    entries.push(fields);
  }
  return entries;
};

/** "Kummini, Manoj and Veer, Dharm" → ["Manoj Kummini", "Dharm Veer"] */
const authors = (value = ''): string[] =>
  clean(value)
    .split(/\s+and\s+/)
    .map((name) => (name.includes(',') ? name.split(',').reverse().join(' ') : name).replace(/\s+/g, ' ').trim())
    .filter(Boolean);

const sentence = (names: string[]): string =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '');

// Full names for journals whose entry has no FJOURNAL line. Add a line here for any other abbreviation.
const FULL_NAMES: Record<string, string> = {
  'J. Algebra Appl.': 'Journal of Algebra and its Applications',
  'J. Algebra': 'Journal of Algebra',
  'J. Pure Appl. Algebra': 'Journal of Pure and Applied Algebra',
  'J. Commut. Algebra': 'Journal of Commutative Algebra',
  'J. Algebraic Combin.': 'Journal of Algebraic Combinatorics',
  'J. Combin. Theory Ser. A': 'Journal of Combinatorial Theory, Series A',
  'Comm. Algebra': 'Communications in Algebra',
  'Electron. J. Combin.': 'Electronic Journal of Combinatorics',
  'Proc. Amer. Math. Soc.': 'Proceedings of the American Mathematical Society',
  'Trans. Amer. Math. Soc.': 'Transactions of the American Mathematical Society',
  'Math. Scand.': 'Mathematica Scandinavica',
  'Collect. Math.': 'Collectanea Mathematica',
};

/** The journal's full name: the FJOURNAL line of the entry (MathSciNet writes one), else the table above, else as written. */
const fullName = (fields: Fields, journal: string): string =>
  clean(fields.fjournal) || FULL_NAMES[journal.replace(/\s+/g, ' ').trim()] || journal;

const toPublication = (fields: Fields, self: string): Publication & { year: number } => {
  // @misc entries describe themselves in `howpublished`, e.g. {Preprint, arXiv:2609.26397v1} or {Submitted}.
  const journal = clean(fields.journal ?? fields.howpublished);
  const href = /\\href\s*\{([^{}]+)\}/.exec(fields.howpublished ?? '')?.[1];
  const arxiv = /arXiv:\s*([\w./-]+\d)/i.exec(`${journal} ${fields.eprint ? `arXiv:${fields.eprint}` : ''}`)?.[1];
  const year = clean(fields.year);
  const note = clean(fields.note);

  let venue = '';
  if (arxiv && /arxiv/i.test(journal || 'arxiv')) {
    venue = `arXiv:${arxiv}${year ? ` (${year})` : ''}.`;
  } else if (!fields.journal) {
    // Already under the "Submitted papers" heading, so a bare "Submitted" adds nothing.
    venue = /^(submitted|preprint)\.?$/i.test(journal) ? '' : journal;
  } else if (journal) {
    venue =
      [
        `${fullName(fields, journal)}${fields.volume ? ` ${clean(fields.volume)}` : ''}${year ? ` (${year})` : ''}`,
        fields.number ? `no. ${clean(fields.number)}` : '',
        clean(fields.pages),
      ]
        .filter(Boolean)
        .join(', ') + '.';
  }
  if (note) venue = venue ? `${venue} ${note}` : note;

  const doi = clean(fields.doi);
  const url =
    clean(fields.url) || href || (doi ? `https://doi.org/${doi}` : arxiv ? `https://arxiv.org/abs/${arxiv}` : '');
  const others = authors(fields.author).filter((name) => name.toLowerCase() !== self.toLowerCase());

  return {
    title: clean(fields.title),
    ...(url ? { url } : {}),
    ...(others.length ? { coauthors: sentence(others) } : {}),
    ...(venue ? { venue } : {}),
    year: Number(year) || 0,
  };
};

export const readBibtex = (source: string, self: string): { published: Publication[]; submitted: Publication[] } => {
  // Entries marked `preparation` are not shown.
  const entries = parseEntries(source).filter((fields) => !/\bpreparation\b/i.test(fields.keywords ?? ''));
  entries.forEach((fields) => {
    if (!fields.title) throw new Error(`entry "${fields.key}" has no title`);
  });
  // Newest year first; entries of the same year keep the order of the file.
  const pick = (preprint: boolean) =>
    entries
      .filter((fields) => /\bpreprint\b/i.test(fields.keywords ?? '') === preprint)
      .map((fields) => toPublication(fields, self))
      .sort((a, b) => b.year - a.year)
      .map(({ year: _year, ...publication }) => publication);
  return { published: pick(false), submitted: pick(true) };
};
