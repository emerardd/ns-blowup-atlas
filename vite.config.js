import { defineConfig } from 'vite';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';

const SITE = 'https://ns.emerard.com';

// The page is authored in Chinese and translated at runtime, so /en/ and /zh/ are
// the same document with a different starting language plus its own card metadata.
// Generating them from index.html keeps one source of truth for the markup.
const copy = {
  zh: {
    lang: 'zh-CN',
    title: '流动的边界 · NS Atlas',
    description: '一座可以触摸的流体数学展品。滚动、旋转与调节变量，探索 Navier–Stokes 有限时间爆破的几何。',
    alt: '三维流线构成的涡核雕塑，左侧是标题「一场流动，无数种可能。」与两个可调变量',
    image: `${SITE}/og-image.png`,
    locale: 'zh_CN',
    alternate: 'en_US',
  },
  en: {
    lang: 'en',
    title: 'The edge of flow · NS Atlas',
    description: 'A three-dimensional mathematics exhibit you can touch. Scroll, rotate and tune the variables to explore the geometry of Navier–Stokes finite-time blowup.',
    alt: 'A vortex core drawn from three-dimensional streamlines, beside the title "One flow. Countless possibilities."',
    image: `${SITE}/og-image-en.png`,
    locale: 'en_US',
    alternate: 'zh_CN',
  },
};

function swapMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  const escaped = value.replace(/[&"<>]/g, char => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[char]);
  return html.replace(re, (_, prefix, suffix) => prefix + escaped + suffix);
}

// `lang` picks the copy; `dir` is the output subdirectory ('' for the root page).
function localize(html, lang, dir) {
  const c = copy[lang];
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${c.lang}" data-initial-lang="${lang}"`);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${c.title}</title>`);
  html = swapMeta(html, 'name', 'description', c.description);
  html = swapMeta(html, 'property', 'og:title', c.title);
  html = swapMeta(html, 'property', 'og:description', c.description);
  html = swapMeta(html, 'property', 'og:image', c.image);
  html = swapMeta(html, 'property', 'og:image:alt', c.alt);
  html = swapMeta(html, 'property', 'og:locale', c.locale);
  html = swapMeta(html, 'property', 'og:locale:alternate', c.alternate);
  html = swapMeta(html, 'property', 'og:url', `${SITE}/${dir}`);
  html = swapMeta(html, 'name', 'twitter:title', c.title);
  html = swapMeta(html, 'name', 'twitter:description', c.description);
  html = swapMeta(html, 'name', 'twitter:image', c.image);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${SITE}/${dir}$2`);
  // The root page keeps every asset beside it; a page one level down must climb out.
  if (dir) html = html.replace(/(src|href)="\.\//g, '$1="../');
  return html;
}

function languageRoutes() {
  return {
    name: 'language-routes',
    // Dev has no files at /en/ or /zh/, so serve the transformed index.html there.
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const m = /^\/(en|zh)\/?(?:\?|$)/.exec(req.url || '');
        if (!m) return next();
        try {
          const raw = await readFile(path.resolve('index.html'), 'utf8');
          // Dev serves assets from absolute /src paths, so no path rewriting here.
          const html = localize(await server.transformIndexHtml(req.url, raw, req.url), m[1], '');
          res.setHeader('Content-Type', 'text/html');
          res.end(html);
        } catch (error) {
          next(error);
        }
      });
    },
    async closeBundle() {
      const out = path.resolve('dist');
      const raw = await readFile(path.join(out, 'index.html'), 'utf8');
      for (const lang of ['en', 'zh']) {
        await mkdir(path.join(out, lang), { recursive: true });
        await writeFile(path.join(out, lang, 'index.html'), localize(raw, lang, `${lang}/`));
      }
    },
  };
}

// Relative base so the build works both at a domain root and under a
// GitHub Pages project subpath (https://<user>.github.io/<repo>/).
export default defineConfig({ base: './', plugins: [languageRoutes()] });
