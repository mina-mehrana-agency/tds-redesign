import { defineConfig } from 'astro/config';
// Same temporary targets the staging site uses while its inner pages are not built.
const to = (h, list) => Object.fromEntries(list.map((p) => ['/' + p, '/#' + h]));
export default defineConfig({
  base: process.env.PREVIEW_BASE || '/', // only the GitHub preview lives in a sub-folder, see tools/gh-pages.mjs
  devToolbar: { enabled: false }, server: { host: '127.0.0.1', port: 4650 }, vite: { server: { strictPort: true } },
  // /lab exists only in dev: it is where tools/stills.mjs photographs the 3D scenes
  integrations: [{ name: 'lab', hooks: { 'astro:config:setup': ({ command, injectRoute }) => { if (command === 'dev') injectRoute({ pattern: '/lab', entrypoint: './tools/lab.astro' }); } } }],
  redirects: {
    ...to('help', ['house-lockout']), ...to('car', ['car-keys']), ...to('how', ['about-us']), ...to('work', ['portfolio']), ...to('reviews', ['reviews']),
    ...to('quote', ['contact', 'rekey-locks', 'lock-repair', 'smart-lock-installation', 'commercial-locksmith', 'panic-bar-repair', 'storefront-door-repair', 'door-closer-repair', 'residential-door-repair']),
    ...to('areas', ['coquitlam', 'burquitlam', 'burnaby', 'port-moody', 'port-coquitlam', 'vancouver', 'north-vancouver'].map((c) => 'locksmith-' + c)),
  },
});
