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

## Content and SEO

- All texts and company data live in `src/content/site/homepage.json` (schema in `src/content/config.ts`). Edit, rebuild, deploy.
- Structured data (`GeneralContractor` with services, `FAQPage`) is built in `src/layouts/Layout.astro` from the same JSON, so the visible FAQ and the data for Google always match.
- Service pages (`/tetti-e-facciate/`, `/piscine/` …) are built by `src/pages/[servizio].astro`, one per file in `src/content/servizi/` (the file name is the address). Each file holds the page's title, description, what the work includes and three FAQ; the few texts shared by all service pages are under `servicePage` in `homepage.json`. Each home card points to its page with `page`. Each page adds `Service` (provider: the home `GeneralContractor`), `BreadcrumbList` and its own `FAQPage` data. Write only facts already on the site or confirmed by the company: no prices, timings or guarantees.
- `public/llms.txt` is the plain summary for AI assistants: keep it in line with the JSON.
- Address policy: the office (Capannori, as on the Google profile) is the public address; the legal seat (Montecarlo) appears only in the footer legal line with the VAT number.
- Update `company.rating` when the Google rating or review count changes.

## Design

The look comes from the Claude Design system "Cangu Edil" (logo, colours and fonts of the company's quote paper).
`src/styles/tokens.css` holds its tokens, `src/styles/components.css` its `ce-` component classes, `src/styles/site.css` the page layout, the "sopralluogo in 3 passi" form and the phone action bar.
