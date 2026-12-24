import { getPermalink, getAsset } from './utils/permalinks';
import { profile } from './utils/academic';

export const headerData = {
  links: [
    {
      text: 'Research',
      href: getPermalink('/research'),
    },
    {
      text: 'Academic Activities',
      href: getPermalink('/activities'),
    },
    {
      text: 'Contact',
      href: getPermalink('/contact'),
    },
  ],
  actions: profile.cv ? [{ text: 'CV', href: getAsset(profile.cv), target: '_blank', icon: 'tabler:download' }] : [],
};

export const footerData = {
  links: [
    {
      title: 'Site',
      links: [
        { text: 'Home', href: getPermalink('/') },
        { text: 'Research', href: getPermalink('/research') },
        { text: 'Academic Activities', href: getPermalink('/activities') },
        { text: 'Contact', href: getPermalink('/contact') },
      ],
    },
    {
      title: 'Profiles',
      links: profile.links.map(({ label, href }) => ({ text: label, href })),
    },
    {
      title: 'Documents',
      links: [
        ...(profile.cv ? [{ text: 'Curriculum vitae (PDF)', href: getAsset(profile.cv) }] : []),
        { text: 'PhD thesis (PDF)', href: 'https://libarchive.cmi.ac.in/theses/dharmveer_math2023.pdf' },
      ],
    },
  ],
  secondaryLinks: [],
  socialLinks: [
    { ariaLabel: 'Email', icon: 'tabler:mail', href: `mailto:${profile.email}` },
    ...profile.links.map(({ label, href, icon }) => ({ ariaLabel: label, icon, href })),
  ],
  footNote: `
    © ${new Date().getFullYear()} ${profile.name} · Built with <a class="text-blue-600 underline dark:text-muted" href="https://github.com/arthelokyo/astrowind">AstroWind</a>.
  `,
};
