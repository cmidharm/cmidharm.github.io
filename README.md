# cmidharm.github.io

Source of [cmidharm.github.io](https://cmidharm.github.io), the website of Dharm Veer. It is built with the
[AstroWind](https://github.com/arthelokyo/astrowind) template (Astro 7 and Tailwind CSS v4) and published with GitHub
Pages.

## Editing the content

Everything you are likely to change lives in `src/data/`. Edit a file, commit, push: the site rebuilds itself.

| To change…                                                          | Edit                                                                  |
| ------------------------------------------------------------------- | --------------------------------------------------------------------- |
| The "About me" text on the home page                                | `src/data/about.md` (Markdown, as before)                             |
| Name, position, email, office, profile links, positions and degrees | `src/data/profile.yaml`                                               |
| Papers on the Research page                                         | `src/data/publications.yaml`                                          |
| Papers, from a BibTeX file instead (optional)                       | put it at `src/data/publication.bib`; it then replaces the YAML file  |
| Talks, workshops and conferences                                    | `src/data/activities.yaml`                                            |
| The CV                                                              | replace `public/CV.pdf`                                               |
| The photo                                                           | replace `src/assets/images/dharm-veer.jpeg`                           |
| The picture shown when the site is shared (1200 × 628)              | replace `src/assets/images/default.png`                               |
| Menu and footer                                                     | `src/navigation.ts`                                                   |
| Site title and the description search engines show                  | `src/config.yaml`                                                     |
| Colours and fonts                                                   | `src/components/CustomStyles.astro` (see `.agents/skills/styling.md`) |

### Adding a paper or a talk

Each file starts with a short explanation. An entry is a few lines beginning with `- `; copy one and edit it. For
example, in `src/data/publications.yaml`:

```yaml
- title: 'Symbolic powers $I^{(n)}$ of some ideals'
  url: 'https://link-to-the-paper'
  coauthors: 'A. Author and [B. Author](https://their-homepage)'
  venue: 'Journal name, volume (year), pages.'
```

Only `title` is required (talks and events also need a `date`). Entries appear in the order you write them, so put new
ones at the top. Inside the quotes you can use:

- links, written `[text](https://address)`;
- LaTeX between dollar signs, `$N_p$`, typeset with KaTeX when the site is built;
- an apostrophe, written twice: `'Stanley''s conjecture'`.

A mistake in one of these files stops the build with a message naming the file and the entry, so a broken edit never
reaches the live site.

## Pages

| Page                | Address        | File                         |
| ------------------- | -------------- | ---------------------------- |
| Home                | `/`            | `src/pages/index.astro`      |
| Research            | `/research/`   | `src/pages/research.astro`   |
| Academic Activities | `/activities/` | `src/pages/activities.astro` |
| Contact             | `/contact/`    | `src/pages/contact.astro`    |

The addresses of the previous Jekyll site (`/_pages/publications`, `/_pages/academic_activities`, `/_pages/contact`)
forward to the new pages through the three small files in `public/_pages/`, and `/CV.pdf` is unchanged.
`public/google65158d655425d42d.html` is the Google Search Console verification file from the old site; keep it.

## Working on the site on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```shell
npm install      # once
npm run dev      # preview at http://localhost:4321, refreshes as you save
npm run build    # the production site, written to dist/
npm run check    # type, lint and formatting checks
```

The build prints `No files found matching "*.md,*.mdx" in directory "src/data/post"`. That is expected while the blog
is switched off.

## Publishing

`.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `master`.

One-time setup on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## What was changed from stock AstroWind

- The template's demo pages and posts are removed, and the blog is off (`apps.blog.isEnabled` in `src/config.yaml`;
  turning it on and adding posts to `src/data/post/` brings it back).
- Two widgets were added in the template's style, `Publications` and `DatedList`
  (`src/components/widgets/`), plus the `SocialLinks` button row (`src/components/ui/`).
- `src/utils/academic.ts` reads the YAML files; `src/utils/inline.ts` turns links and LaTeX in them into HTML.
- Two packages were added: `katex` (math) and `@iconify-json/academicons` (Google Scholar, arXiv, ResearchGate icons).

Every other AstroWind widget is still in `src/components/widgets/` and ready to use; `.agents/skills/use-widgets.md`
lists them.

## License

AstroWind is released under the MIT license; see [LICENSE.md](./LICENSE.md).
