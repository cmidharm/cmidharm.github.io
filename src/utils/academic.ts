import yaml from 'js-yaml';

import profileSource from '~/data/profile.yaml?raw';
import publicationsSource from '~/data/publications.yaml?raw';
import activitiesSource from '~/data/activities.yaml?raw';

import { readBibtex } from '~/utils/bibtex';
import { readCvTex } from '~/utils/cvtex';
import type { Activity, Profile, Publication } from '~/types';

// Optional: when src/data/publications.bib or publication.bib (a BibTeX file) exists, the Research page is written from it
// and publications.yaml is not used.
const bibtexSource = Object.values(
  import.meta.glob<string>('/src/data/publication{,s}.bib', { query: '?raw', import: 'default', eager: true })
)[0];

/**
 * Reads the YAML files in `src/data/` once per build and hands them to the
 * pages. A mistake in one of those files stops the build with a message that
 * names the file and the entry, instead of producing a half-empty page.
 */

type Entry = Record<string, unknown>;

const fail = (file: string, message: string): never => {
  throw new Error(`src/data/${file}: ${message}`);
};

const read = (file: string, source: string): Entry => {
  let data: unknown;
  try {
    data = yaml.load(source);
  } catch (error) {
    fail(file, error instanceof Error ? error.message : String(error));
  }
  if (!data || typeof data !== 'object' || Array.isArray(data))
    fail(file, 'the file is empty or is not a list of named sections');
  return data as Entry;
};

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** A named list in a file, where every entry must have the `required` lines. */
const list = <T>(file: string, data: Entry, key: string, required: string[]): T[] => {
  const entries = data[key] ?? [];
  if (!Array.isArray(entries)) return fail(file, `"${key}" must be a list (lines starting with "- ")`);

  entries.forEach((entry: Entry | null, index) => {
    for (const field of required) {
      if (!isText(entry?.[field])) fail(file, `entry ${index + 1} of "${key}" needs a "${field}" line`);
    }
  });

  return entries as T[];
};

const profileData = read('profile.yaml', profileSource);
for (const field of ['name', 'role', 'affiliation', 'email']) {
  if (!isText(profileData[field])) fail('profile.yaml', `a "${field}" line is missing`);
}

export const profile: Profile = {
  ...(profileData as unknown as Profile),
  interests: list<string>('profile.yaml', profileData, 'interests', []),
  address: list<string>('profile.yaml', profileData, 'address', []),
  links: list('profile.yaml', profileData, 'links', ['label', 'href']),
  timeline: list('profile.yaml', profileData, 'timeline', ['title']),
};

const fromYaml = () => {
  const data = read('publications.yaml', publicationsSource);
  return {
    published: list<Publication>('publications.yaml', data, 'published', ['title']),
    submitted: list<Publication>('publications.yaml', data, 'submitted', ['title']),
  };
};

const fromBibtex = (source: string) => {
  try {
    return readBibtex(source, profile.name);
  } catch (error) {
    return fail('publication.bib', error instanceof Error ? error.message : String(error));
  }
};

export const publications = bibtexSource ? fromBibtex(bibtexSource) : fromYaml();

// Optional: when a LaTeX file of the CV (any .tex file) is in src/data/, the talks and the workshops/conferences lists
// are written from its sections, and that part of activities.yaml is not used.
const cv = readCvTex(
  Object.values(import.meta.glob<string>('/src/data/**/*.tex', { query: '?raw', import: 'default', eager: true }))
);
const fromCv = (lines: string[]): Activity[] => lines.map((text) => ({ title: text, date: '', text }));

const activitiesData = read('activities.yaml', activitiesSource);

export const activities = {
  talks: cv.talks.length
    ? fromCv(cv.talks)
    : list<Activity>('activities.yaml', activitiesData, 'talks', ['title', 'date']),
  workshops: cv.workshops.length
    ? fromCv(cv.workshops)
    : list<Activity>('activities.yaml', activitiesData, 'workshops', ['title', 'date']),
};
