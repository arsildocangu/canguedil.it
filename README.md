# Cangu Edil - Sito Web (Astro)

Sito web ufficiale di Cangu Edil, impresa edile familiare con sede a Montecarlo (LU), operativa dal 2001 in Toscana.

## Stack tecnico

- **Astro 4.x** statico
- **TypeScript** strict
- **Content Collections** con Zod per contenuti SEO
- **GitHub Pages** per il deploy
- Dominio custom: `canguedil.it`

## Sviluppo locale

Prerequisiti: Node 20+

```bash
npm install
npm run dev        # http://localhost:4321
```

## Build produzione

```bash
npm run build                          # genera dist/
npm run deploy                         # build + copia in docs/
```

## Deploy

Il deploy è manuale:

```bash
npm run deploy
git add docs/
git commit -m "build: deploy"
git push origin main
```

GitHub Pages serve `docs/` su `https://canguedil.it`.

## SEO

- Sitemap: `https://canguedil.it/sitemap-index.xml`
- Robots: `https://canguedil.it/robots.txt`
- JSON-LD: `LocalBusiness` + `FAQPage` iniettati in `<head>`

Per modificare meta/description/keywords/FAQ, editare `src/content/site/homepage.json`.

Per aggiungere/rimuovere sezioni, editare i componenti in `src/components/`.

## Struttura

```
src/
├── layouts/Layout.astro       # <head> SEO + slot
├── components/                # 9 componenti riutilizzabili
├── content/site/              # homepage.json (data collection)
├── scripts/main.ts            # JS vanilla convertito a TS
├── styles/global.css          # CSS originale copiato 1:1
├── lib/icons.ts               # mapping icone FA
└── pages/index.astro          # orchestrazione homepage
public/
├── assets/                    # immagini statiche
└── robots.txt
docs/                          # OUTPUT build (tracciato da git)
├── CNAME                      # preservato dal deploy script
├── superpowers/               # preservato dal deploy script
└── ...build artifacts
scripts/
└── copy-dist-to-docs.mjs      # deploy script
```

## Note operative

- I contenuti SEO vivono in `src/content/site/homepage.json` (modifica → rebuild → push).
- Il CSS è in `src/styles/global.css` ed è una copia 1:1 del CSS originale.
- I test sono manuali (diff visivo, curl, Lighthouse).
- I branch sperimentali vecchi (`redesign/*`, `feature/ui-refresh`, `feature/sobrio-elegante-responsive`) sono da cancellare dopo merge di `feature/astro-seo`.
- Per la checklist SEO post-deploy (Search Console, Google Business Profile, citazioni NAP) vedi `docs/superpowers/plans/2026-06-09-astro-seo-refactor.md` Task 17.
