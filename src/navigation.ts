import { getPermalink } from './utils/permalinks';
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
  // Buttons at the right end of the header, e.g. [{ text: 'CV', href: '/CV.pdf' }]
  actions: [],
};

export const footerData = {
  // Link columns above the copyright line. Empty: the footer is just the copyright line and the icons.
  links: [],
  secondaryLinks: [],
  socialLinks: [
    { ariaLabel: 'Email', icon: 'tabler:mail', href: `mailto:${profile.email}` },
    ...profile.links.map(({ label, href, icon }) => ({ ariaLabel: label, icon, href })),
  ],
  footNote: `
    © ${new Date().getFullYear()} ${profile.name} · Built with <a class="text-blue-600 underline dark:text-muted" href="https://github.com/arthelokyo/astrowind">AstroWind</a>.
  `,
};
