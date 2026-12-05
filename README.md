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
- Structured data is one JSON-LD `@graph` built in `src/layouts/Layout.astro` from the same JSON: the business (`GeneralContractor`, with services), the `WebSite`, and the page (`WebPage` + `FAQPage`), linked by `@id`. The visible FAQ and the data for Google always match. No `AggregateRating` or `Review` markup: Google does not accept ratings a business publishes about itself.
- `public/llms.txt` is the short summary for AI assistants: keep it in line with the JSON. `/llms-full.txt` (`src/pages/llms-full.txt.ts`) is built from the JSON at build time.
- `public/robots.txt` allows every crawler and names the AI ones (GPTBot, ClaudeBot, PerplexityBot, Google-Extended…) on purpose.
- `company.googleMapsCid` is the Google Business Profile id: it gives the stable Maps link used in the structured data and in the llms files.
- Address policy: visible texts say "in provincia di Lucca"; only the structured data keeps the town (Capannori, as on the Google profile). The Capannori premises are a storehouse, not open to the public, so no street address anywhere. The legal seat (Montecarlo) appears only in the footer legal line with the VAT number.
- Update `company.rating` when the Google rating or review count changes.

## Design

The look comes from the Claude Design system "Cangu Edil" (logo, colours and fonts of the company's quote paper).
`src/styles/tokens.css` holds its tokens and the self-hosted fonts (`public/fonts/`: Archivo cut to weight 800, Public Sans 400–700, latin subset, with size-matched local fallbacks so the text does not move when the fonts load), `src/styles/components.css` its `ce-` component classes, `src/styles/site.css` the page layout, the "sopralluogo in 3 passi" form and the phone action bar.
- Service pages (`/tetti-e-facciate/`, `/piscine/` …) are built by `src/pages/[servizio].astro`, one per file in `src/content/servizi/` (the file name is the address). They are the same six areas as the cards around the house; each card points to its page with `page`. Each file holds the page's title, description, what the work includes and three FAQ; the shared texts are under `servicePage` in `homepage.json`. Each page adds `Service` and `BreadcrumbList` to the JSON-LD graph and its own `FAQPage`. Write only facts already on the site or confirmed by the company: no prices, timings or guarantees.
