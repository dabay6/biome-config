import { type DefaultTheme, defineConfig } from 'vitepress';

/** The site's base path on GitHub Pages, and the prefix of every URL in `head` (SITE-3, SITE-6). */
const BASE = '/biome-config/';

/** The Guide sidebar, in the reading order of GUIDE-1. */
const GUIDE_SIDEBAR: DefaultTheme.SidebarItem[] = [
  { link: '/guide/', text: 'Getting started' },
  { link: '/guide/presets', text: 'Presets' },
  { link: '/guide/vue', text: 'The vue preset' },
  { link: '/guide/biome-only', text: 'Biome without ESLint' },
  { link: '/guide/overriding-a-rule', text: 'Overriding a rule' },
  { link: '/guide/path-scoped-overrides', text: 'Path-scoped overrides' },
  { link: '/guide/monorepos', text: 'Monorepos' },
];

export default defineConfig({
  base: BASE,
  cleanUrls: true,
  description: 'Shared Biome configuration presets for dabay6 Node, TypeScript, React and Vue projects.',
  // VitePress prefixes `base` onto the logo and hero image, but not onto `head` URLs (SITE-6).
  head: [['link', { href: `${BASE}brand/favicon.svg`, rel: 'icon', type: 'image/svg+xml' }]],
  themeConfig: {
    logo: {
      alt: 'The @dabay6/biome-config terrarium',
      dark: '/brand/terrarium-mark-dark.svg',
      light: '/brand/terrarium-mark-light.svg',
    },
    nav: [{ activeMatch: '^/guide/', link: '/guide/', text: 'Guide' }],
    sidebar: {
      '/guide/': GUIDE_SIDEBAR,
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/dabay6/biome-config' }],
  },
  title: '@dabay6/biome-config',
});
