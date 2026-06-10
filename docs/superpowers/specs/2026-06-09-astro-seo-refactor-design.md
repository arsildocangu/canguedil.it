# Refactor canguedil.it: Astro statico + SEO locale

**Data:** 2026-06-09
**Autore:** brainstorming sessione con utente
**Stato:** BOZZA — in attesa di approvazione utente

## Obiettivo

Convertire il sito statico `canguedil.it` (impresa edile familiare, Montecarlo LU) da HTML/CSS/JS vanilla a **Astro statico**, con l'obiettivo primario di migliorare drasticamente la SEO organica locale per attrarre più clienti nelle zone di Montecarlo, Lucca e Toscana nord-occidentale.

## Contesto attuale

- **Stack attuale:** HTML5 + CSS3 + JS vanilla, deployato su GitHub Pages branch `main` / cartella `docs/`
- **Dominio:** `canguedil.it` (CNAME già configurato)
- **Contenuti:** singola homepage con 6 sezioni (Header, Hero, About, Services, Projects, Contact) + Footer + WhatsApp FAB + Back-to-top
- **File in `main`:** `docs/index.html` (430 righe), `docs/styles.css` (1440 righe), `docs/script.js` (203 righe), `docs/assets/{logo,hero-blueprint,instagram-preview}.png`, `docs/CNAME`, `docs/README.md`
- **Branch sperimentali non in produzione:** `redesign/threejs-3d`, `redesign/blueprint-animated`, `feature/sobrio-elegante-responsive`, `feature/ui-refresh` — ignorati
- **Brand:** "Deep Charcoal & Metallic Gold", tipografia Montserrat (heading) + Inter (body), palette in `:root` custom properties

## Vincoli

- **Scope conversione:** singola homepage (nessuna pagina nuova)
- **Testi SEO:** riscrittura demandata all'agente (utente non vuole scrivere contenuti), keyword locali decise da agente in fase di implementazione sotto review utente
- **Nessun framework CSS aggiuntivo** (niente Tailwind, niente Bootstrap)
- **Niente Three.js / 3D / modelli glTF** (versione `main` non li ha)
- **Costo zero** per tool e servizi: Astro è MIT, GitHub Pages è free, Pirsch free tier fino a 100k pageview
- **Dominio custom** `canguedil.it` mantenuto
- **Hosting:** GitHub Pages, branch `main` / cartella `docs/`

## Decisioni fuori scope (esplicite)

- ❌ Multi-pagina (`/servizi`, `/chi-siamo`, `/contatti`) — non richiesto, YAGNI
- ❌ Blog, articoli, news — non richiesto, alto effort
- ❌ CMS headless (Strapi, Sanity) — overkill
- ❌ SSR / Node adapter — non serve per contenuto statico
- ❌ Animazioni 3D — non presenti in `main`
- ❌ Commenti, search, filtri servizi — feature non richieste
- ❌ Google Ads, campagne a pagamento — fuori scope codice

## Architettura ad alto livello

### Pipeline

```
src/  ──astro build──>  dist/  ──copy──>  docs/  ──git push──>  GitHub Pages
```

### Struttura repo post-refactor

```
.
├── astro.config.mjs
├── package.json
├── tsconfig.json
├── .gitignore
├── README.md
├── src/
│   ├── layouts/
│   │   └── Layout.astro
│   ├── components/
│   │   ├── Header.astro
│   │   ├── Hero.astro
│   │   ├── About.astro
│   │   ├── Services.astro
│   │   ├── Projects.astro
│   │   ├── Contact.astro
│   │   ├── Footer.astro
│   │   ├── WhatsAppFab.astro
│   │   └── BackToTop.astro
│   ├── content/
│   │   ├── config.ts
│   │   └── site/
│   │       └── homepage.json
│   ├── scripts/
│   │   └── main.ts
│   ├── lib/
│   │   └── icons.ts
│   └── styles/
│       └── global.css
├── public/
│   ├── assets/
│   │   ├── logo.png
│   │   ├── hero-blueprint.png
│   │   ├── instagram-preview.png
│   │   └── og-cover.png
│   ├── favicon.png
│   └── robots.txt
├── scripts/
│   ├── copy-dist-to-docs.mjs
│   └── migrate-css.mjs (solo fase 1, opzionale)
└── docs/  (output build, tracciato da git)
    ├── CNAME
    ├── index.html
    ├── assets/
    ├── _astro/
    └── sitemap-index.xml
```

### Configurazione

- `astro.config.mjs`: `output: 'static'`, `site: 'https://canguedil.it'`, `build.format: 'directory'`, `compressHTML: true`, integration `@astrojs/sitemap`
- `tsconfig.json`: `extends: 'astro/tsconfigs/strict'`, `noUncheckedIndexedAccess: true`
- `.gitignore`: aggiunti `node_modules/`, `dist/`, `.astro/`, `.env*`

## Contenuti SEO — Content Collection

**Schema Zod** (estratto chiave, full version nel piano):

```ts
import { defineCollection, z } from 'astro:content';

const site = defineCollection({
  type: 'data',
  schema: z.object({
    title: z.string().max(60),
    description: z.string().min(120).max(160),
    keywords: z.array(z.string()).min(3).max(15),
    canonical: z.string().url(),
    ogImage: z.string(),
    locale: z.literal('it_IT'),

    hero: z.object({
      eyebrow: z.string(),
      title: z.string().max(70),
      subtitle: z.string().max(200),
      ctaPrimary: z.object({ label: z.string(), href: z.string() }),
      ctaSecondary: z.object({ label: z.string(), href: z.string() }),
    }),

    about: z.object({
      title: z.string(),
      subtitle: z.string(),
      paragraphs: z.array(z.string()).min(1).max(4),
      features: z.array(z.object({
        icon: z.enum(['medal', 'clock', 'handshake']),
        title: z.string(),
        text: z.string().max(220),
      })).length(3),
    }),

    services: z.object({
      title: z.string(),
      subtitle: z.string(),
      items: z.array(z.object({
        icon: z.enum(['home', 'tools', 'dungeon', 'swimming-pool', 'border-all']),
        title: z.string(),
        description: z.string().max(280),
      })).length(6),
    }),

    projects: z.object({
      title: z.string(),
      subtitle: z.string(),
      instagram: z.object({ url: z.string().url(), title: z.string(), cta: z.string(), heading: z.string(), text: z.string() }),
      maps: z.object({ url: z.string().url(), embedSrc: z.string().url(), title: z.string(), cta: z.string(), heading: z.string(), text: z.string() }),
    }),

    contact: z.object({
      title: z.string(),
      subtitle: z.string(),
      info: z.object({
        address: z.string(),
        phone: z.string(),
        phoneHref: z.string().regex(/^\+39/),
        email: z.string().email(),
        hours: z.array(z.string()).length(2),
      }),
      form: z.object({
        title: z.string(),
        subjectPrefix: z.string(),
        services: z.array(z.string()).min(3),
        cta: z.string(),
        hint: z.string(),
      }),
    }),

    footer: z.object({
      about: z.string().max(220),
      socialInstagram: z.string().url(),
      socialGoogle: z.string().url(),
      copyright: z.string(),
    }),

    robots: z.string().default('index, follow, max-image-preview:large, max-snippet:-1'),
    themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),

    jsonLdBusiness: z.object({
      name: z.string(),
      image: z.string(),
      telephone: z.string(),
      email: z.string().email(),
      address: z.object({
        street: z.string(), postalCode: z.string(), city: z.string(),
        region: z.string(), country: z.string().length(2),
      }),
      geo: z.object({ lat: z.number(), lng: z.number() }),
      openingHours: z.array(z.string()),
      priceRange: z.string(),
      areaServed: z.array(z.string()),
      sameAs: z.array(z.string().url()),
    }),

    faq: z.array(z.object({
      question: z.string(),
      answer: z.string().max(400),
    })).min(3).max(8),
  }),
});

export const collections = { site };
```

**File `src/content/site/homepage.json`:** JSON con tutti i campi del frontmatter. Testi riscritti in italiano con keyword locali naturali.

> Nota implementativa: il piano originale prevedeva `homepage.md`; in fase di esecuzione è stato convertito a `.json` perché Astro richiede `type: 'data'` con file `.json`/`.yaml` (non `.md`).

## Head SEO e JSON-LD

`src/layouts/Layout.astro` riceve `seo: HomepageData` come prop. Genera `<head>` con:

1. Charset + viewport
2. `<title>{seo.title}</title>`
3. `<meta name="description" content={seo.description}>`
4. `<meta name="keywords">` (array → CSV)
5. `<meta name="robots">` (default: `index, follow, max-image-preview:large, max-snippet:-1`)
6. `<meta name="author">` + `<meta name="theme-color">`
7. Open Graph (type, locale, title, description, url, site_name, image 1200×630 + width/height/alt)
8. Twitter Card (summary_large_image + title/description/image)
9. `<link rel="canonical">`
10. `<link rel="icon">` (PNG)
11. Preconnect Google Fonts + cdnjs
12. Font Awesome + Google Fonts (Montserrat, Inter)
13. CSS global Astro-bundled
14. **JSON-LD block 1: `LocalBusiness`** (schema.org/GeneralContractor + additionalType RoofingContractor) — campi da `seo.jsonLdBusiness`
15. **JSON-LD block 2: `FAQPage`** — generato da `seo.faq`

## Componenti

Tutti in `src/components/`, stateless, leggono dati da props o dalla collection.

| Componente | Responsabilità | Props |
|---|---|---|
| `Header.astro` | `<header>` con logo + nav links + menu toggle | `links: {label,href}[]` |
| `Hero.astro` | `<section id="home">` con h1, eyebrow, subtitle, 2 CTA, background `hero-blueprint.png` | `data: HomepageData['hero']` |
| `About.astro` | `<section id="about">` con h2, paragraphs, 3 features | `data: HomepageData['about']` |
| `Services.astro` | `<section id="services">` con grid 6 card | `data: HomepageData['services']` |
| `Projects.astro` | `<section id="projects">` con Instagram + Maps boxes | `data: HomepageData['projects']` |
| `Contact.astro` | `<section id="contact">` con info + form mailto | `data: HomepageData['contact']` |
| `Footer.astro` | `<footer>` con about, link, contatti, social | `data: HomepageData['footer']` |
| `WhatsAppFab.astro` | `<a class="whatsapp-btn">` con link wa.me | `phone: string` |
| `BackToTop.astro` | `<button class="back-to-top">` con FA arrow | — |

**Helper:** `src/lib/icons.ts` mappa nomi logici → classi FontAwesome.

## CSS

**Strategia:** copia 1:1 di `docs/styles.css` di `main` in `src/styles/global.css`. Niente preprocessing. Niente refactoring CSS (rimane monolitico 1440 righe, è la scelta giusta per un sito che non cresce).

**Modifiche minime:**
- Path immagini di sfondo (se presenti) → assoluti `/assets/...`
- Nient'altro

**Import:** `import '../styles/global.css'` in `Layout.astro`. Astro bundla + minifica + content-hash.

## JavaScript

**Strategia:** conversione 1:1 di `docs/script.js` in `src/scripts/main.ts` con TypeScript strict.

**Cosa cambia:** solo type annotations (DOM types già disponibili, no `@types/` da aggiungere).

**Cosa NON cambia:** logica identica — menu toggle, scroll observer, reveal, smooth scroll, form mailto handler.

**Caricamento:** `<script src="/src/scripts/main.ts"></script>` in `Layout.astro`. Astro bundla, minifica, hash, defer implicito.

## Deploy

### Script `copy-dist-to-docs.mjs`

Node 20+ puro (zero deps):
1. Rimuove contenuto di `docs/` preservando `CNAME` e `index.html` non esistenti (è una cartella di output)
2. Legge `dist/` e copia ricorsivamente in `docs/`
3. Stampa riepilogo (numero file, dimensione totale)
4. Esce con codice 0

### Workflow utente

```bash
git checkout -b feature/astro-seo origin/main
npm install
npm run dev          # sviluppo locale
npm run deploy       # build + copy in docs/
git add docs/
git commit -m "build: deploy astro static site"
git push origin feature/astro-seo
# PR verso main, review, merge
```

### GitHub Pages config (verifica utente, una tantum)

- Settings → Pages → Source: "Deploy from a branch"
- Branch: `main` / `/docs`
- Custom domain: `canguedil.it`
- ✅ Enforce HTTPS

## Test e verifica

- **Build:** `npm run build` deve completare senza errori TypeScript o Zod
- **Dev preview:** `npm run dev` su http://localhost:4321, controllo visivo sezione per sezione vs versione online
- **Post-deploy smoke test:** `curl -sI https://canguedil.it` → 200; `curl -sI https://canguedil.it/assets/logo.png` → 200; `curl -s https://canguedil.it/sitemap-index.xml` → XML valido
- **SEO on-page:** Google Rich Results Test su URL live, verifica che `LocalBusiness` e `FAQPage` siano parsati senza errori
- **Performance:** Lighthouse SEO score ≥ 95, Performance ≥ 90
- **Responsive:** controllo manuale viewport 320, 375, 768, 1024, 1440

## SEO checklist operativa (azioni utente post-deploy)

### Ondata 1 — Immediata (15 min)

1. **Google Search Console** — aggiungere `https://canguedil.it` (record TXT), sottomettere `https://canguedil.it/sitemap-index.xml`
2. **Google Business Profile** — https://business.google.com/ — rivendicare/creare scheda Cangu Edil, indirizzo Via di Montecarlo 79 55015 Montecarlo LU, categorie: `Impresa edile` (primaria) + `Costruttore di case` + `Impresa di ristrutturazioni` (secondarie), orari Lun-Sab 06:30-19:30, foto cantiere, link a canguedil.it
3. **Bing Webmaster Tools** (opzionale)

### Ondata 2 — Primo mese (1 ora)

4. GBP Post regolari (1/settimana) con foto cantieri recenti e descrizioni keyword-rich
5. Citazioni locali NAP-consistent su PagineGialle, Europages, Kompass, Yelp Italia
6. Google Rich Results Test sull'URL live, validazione schema

### Ondata 3 — Quarterly (opzionale)

7. Backlink locali (fornitori, geometra, architetto)
8. Valutare contenuti futuri (articoli blog, pagine locali) — **non incluso** in questo spec

## Analytics (opzionale)

**Default scelto:** **Pirsch** (free fino a 100k pageview/mese, privacy-first, GDPR ok, snippet <1KB).

- Signup: https://pirsch.io/
- Snippet inline `<script>` in `Layout.astro` con site ID placeholder
- Niente cookie banner necessario (Pirsch non usa cookie)

**Fallback:** se utente rifiuta analytics, rimuovere integrazione. Nessun impatto su SEO.

## Rischi e mitigazioni

| Rischio | Probabilità | Impatto | Mitigazione |
|---|---|---|---|
| Regressione visiva vs online | Bassa | Alto | CSS copia 1:1, diff visivo locale pre-merge obbligatorio |
| `astro check` fallisce su Zod | Bassa | Medio (build rotto) | Validazione a build time, messaggio Zod esplicito |
| 404 su asset dopo copy | Bassa | Alto | Script preserva `public/`, test curl post-deploy |
| Google non ri-scansiona subito | Alta | Basso (SEO graduale) | Search Console "Ispeziona URL" per forzare |
| Branch sperimentali creano confusione | Media | Basso | Dopo merge decidere se rimuovere/rednominare |

## Branch di lavoro

- `feature/astro-seo` basato su `origin/main`
- Commit atomici per fase
- PR con descrizione benefici SEO
- Review dell'utente (o suo agente) prima del merge
- Merge finale → GitHub Pages si ri-deploya automaticamente (qualche minuto)
- **Cleanup branch sperimentali:** dopo merge di `feature/astro-seo` decidere se mantenere, rinominare o cancellare i 4 branch sperimentali (`redesign/threejs-3d`, `redesign/blueprint-animated`, `feature/sobrio-elegante-responsive`, `feature/ui-refresh`) per evitare confusione

## Decisioni pendenti da confermare utente

- **Analytics Pirsch:** proposto come default (free, GDPR ok, no cookie banner). Se utente preferisce zero analytics o altro servizio, modificare in fase di implementazione.

## Fuori scope (esplicito, anche se potrebbe servire)

- Pagine locali dedicate (Montecarlo, Lucca, Altopascio, ecc.)
- Pagine servizio dedicate (Ristrutturazioni, Piscine, Pietra)
- Blog / articoli
- CMS per editare contenuti
- Test E2E (Playwright, Cypress)
- CI/CD GitHub Actions
- Internazionalizzazione i18n
- PWA / offline
- Service worker / caching aggressive

## Metriche di successo (a 90 giorni)

- ✅ Google Search Console: 0 errori di copertura, sitemap processata
- ✅ Google Rich Results Test: `LocalBusiness` + `FAQPage` validi
- ✅ Lighthouse: SEO ≥ 95, Performance ≥ 90, Best Practices ≥ 95
- ✅ Google Business Profile: scheda verificata, almeno 5 foto
- 🎯 Ranking keyword locali (target secondario, non garantito a 90gg):
  - "impresa edile Montecarlo" → top 10
  - "ristrutturazioni Lucca" → top 20
  - "piscine Montecarlo" → top 10
  - "impresa edile Toscana" → top 30
