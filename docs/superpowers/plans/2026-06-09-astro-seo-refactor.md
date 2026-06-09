# Astro SEO Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertire il sito statico canguedil.it da HTML/CSS/JS vanilla a Astro statico, con SEO locale (LocalBusiness + FAQPage JSON-LD, sitemap, meta/OG/Twitter, robots) deployato su GitHub Pages sotto `docs/`.

**Architecture:** Astro 4.x statico con Content Collection tipizzata Zod per i contenuti SEO di una sola homepage. Nove componenti riutilizzabili. CSS copiato 1:1 da `origin/main`. JS convertito 1:1 a TypeScript. Pipeline di deploy: `astro build` → `dist/` → `scripts/copy-dist-to-docs.mjs` → `docs/` → `git push`.

**Tech Stack:** Astro 4.x, TypeScript strict, Zod (via `astro:content`), `@astrojs/sitemap`, Font Awesome 6 (CDN), Google Fonts (CDN), Pirsch analytics (opzionale).

**Source spec:** `docs/superpowers/specs/2026-06-09-astro-seo-refactor-design.md`

**Testing note:** Questo refactor è per lo più porting 1:1 (HTML/CSS/JS) di una single-page. Non c'è logica di business da unit-testare. I "test" sono verifiche di build, diff visivo, smoke test HTTP, e Lighthouse/Google Rich Results Test. I passi di "verifica" sostituiscono i TDD step dove appropriato.

---

## Task 0: Preparazione branch e pulizia preflight

**Files:**
- Read: `docs/index.html`, `docs/styles.css`, `docs/script.js` su `origin/main` per conferma contenuti
- Verify: `docs/CNAME` contiene `canguedil.it`

- [ ] **Step 1: Checkout branch di lavoro da `origin/main`**

```bash
git fetch origin
git checkout -b feature/astro-seo origin/main
```

Expected: branch `feature/astro-seo` creato, working tree pulito. Verificare con `git status`.

- [ ] **Step 2: Verificare contenuto di `docs/CNAME`**

```bash
cat docs/CNAME
```

Expected: `canguedil.it` (stringa singola, no newline finale strano).

- [ ] **Step 3: Verificare presenza asset**

```bash
ls -la docs/assets/
```

Expected output:
```
hero-blueprint.png
instagram-preview.png
logo.png
```

Se uno manca, fermarsi e segnalare all'utente.

- [ ] **Step 4: Verificare Node version**

```bash
node --version
```

Expected: `v20.x` o superiore (Astro 4 richiede ≥18.17, preferiamo 20+ per il deploy script).

- [ ] **Step 5: Confermare conteggio file `main` (snapshot baseline)**

```bash
wc -l docs/index.html docs/styles.css docs/script.js
```

Expected: `~430` index.html, `~1440` styles.css, `~203` script.js. Annotare i numeri esatti per diff successivo.

- [ ] **Step 6: Commit check (non dovrebbe esserci nulla da committare)**

```bash
git status
```

Expected: "nothing to commit, working tree clean".

---

## Task 1: Setup progetto Astro (package.json, configs)

**Files:**
- Create: `package.json`
- Create: `astro.config.mjs`
- Create: `tsconfig.json`
- Modify: `.gitignore`

- [ ] **Step 1: Aggiungere `node_modules/`, `dist/`, `.astro/` a `.gitignore`**

Aprire `.gitignore` (esistente) e accodare:

```
node_modules/
dist/
.astro/
.env
.env.local
.env.production
```

Non rimuovere voci esistenti (`!node_modules/` non esiste, OK).

- [ ] **Step 2: Creare `package.json`**

Creare `package.json` con questo contenuto esatto:

```json
{
  "name": "cangu-edil-site",
  "type": "module",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "astro dev",
    "start": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "astro": "astro",
    "deploy": "npm run build && node scripts/copy-dist-to-docs.mjs"
  },
  "dependencies": {
    "astro": "^4.16.18",
    "@astrojs/sitemap": "^3.2.1",
    "@astrojs/check": "^0.9.4",
    "typescript": "^5.6.3"
  }
}
```

Note:
- `astro check` valida TypeScript + Zod content collections
- `@astrojs/check` peer di astro check
- Pin major.minor, caret per patch

- [ ] **Step 3: Creare `astro.config.mjs`**

```js
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://canguedil.it',
  output: 'static',
  build: {
    format: 'directory'
  },
  compressHTML: true,
  integrations: [sitemap()],
  prefetch: {
    prefetchAll: false
  }
});
```

Note:
- `site` è obbligatorio per sitemap e canonical assoluti
- `format: 'directory'` genera `/index.html` (default Astro 4)
- `compressHTML: true` rimuove spazi inutili
- NO `prefetch` aggressivo (YAGNI per single-page)

- [ ] **Step 4: Creare `tsconfig.json`**

```json
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": {
    "noUncheckedIndexedAccess": true,
    "allowJs": true
  },
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist", "node_modules", "docs"]
}
```

Note:
- `astro/tsconfigs/strict` è la base raccomandata
- `noUncheckedIndexedAccess` per type safety su array access
- Esclude `docs/` perché è output build, non source
- `allowJs` per tolleranza se qualche file JS rimane

- [ ] **Step 5: Installare dipendenze**

```bash
npm install
```

Expected: completamento senza errori. Verificare con `ls node_modules/astro/package.json` (deve esistere).

- [ ] **Step 6: Verificare setup**

```bash
npx astro --version
```

Expected: `astro/4.x.x` stampato.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json astro.config.mjs tsconfig.json .gitignore
git commit -m "chore: scaffold Astro 4 project with strict TS and sitemap"
```

---

## Task 2: Content Collection Zod schema

**Files:**
- Create: `src/content/config.ts`
- Create: `src/content/site/homepage.json` (JSON, non `.md` — Astro richiede JSON/YAML per `type: 'data'`)

- [ ] **Step 1: Creare `src/content/config.ts` con schema Zod**

```ts
import { defineCollection, z } from 'astro:content';

const site = defineCollection({
  type: 'data',
  schema: z.object({
    // SEO core
    title: z.string().max(60),
    description: z.string().min(120).max(160),
    keywords: z.array(z.string()).min(3).max(15),
    canonical: z.string().url(),
    ogImage: z.string(),
    locale: z.literal('it_IT'),

    // Hero
    hero: z.object({
      eyebrow: z.string(),
      title: z.string().max(70),
      subtitle: z.string().max(200),
      ctaPrimary: z.object({ label: z.string(), href: z.string() }),
      ctaSecondary: z.object({ label: z.string(), href: z.string() })
    }),

    // About
    about: z.object({
      title: z.string(),
      subtitle: z.string(),
      paragraphs: z.array(z.string()).min(1).max(4),
      features: z.array(z.object({
        icon: z.enum(['medal', 'clock', 'handshake']),
        title: z.string(),
        text: z.string().max(220)
      })).length(3)
    }),

    // Services
    services: z.object({
      title: z.string(),
      subtitle: z.string(),
      items: z.array(z.object({
        icon: z.enum(['home', 'tools', 'dungeon', 'swimming-pool', 'border-all']),
        title: z.string(),
        description: z.string().max(280)
      })).length(6)
    }),

    // Projects
    projects: z.object({
      title: z.string(),
      subtitle: z.string(),
      instagram: z.object({
        url: z.string().url(),
        title: z.string(),
        cta: z.string(),
        heading: z.string(),
        text: z.string()
      }),
      maps: z.object({
        url: z.string().url(),
        embedSrc: z.string().url(),
        title: z.string(),
        cta: z.string(),
        heading: z.string(),
        text: z.string()
      })
    }),

    // Contact
    contact: z.object({
      title: z.string(),
      subtitle: z.string(),
      info: z.object({
        address: z.string(),
        phone: z.string(),
        phoneHref: z.string().regex(/^\+39/),
        email: z.string().email(),
        hours: z.array(z.string()).length(2)
      }),
      form: z.object({
        title: z.string(),
        subjectPrefix: z.string(),
        services: z.array(z.string()).min(3),
        cta: z.string(),
        hint: z.string()
      })
    }),

    // Footer
    footer: z.object({
      about: z.string().max(220),
      socialInstagram: z.string().url(),
      socialGoogle: z.string().url(),
      copyright: z.string()
    }),

    // SEO avanzato
    robots: z.string().default('index, follow, max-image-preview:large, max-snippet:-1'),
    themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),

    // LocalBusiness JSON-LD
    jsonLdBusiness: z.object({
      name: z.string(),
      image: z.string(),
      telephone: z.string(),
      email: z.string().email(),
      address: z.object({
        street: z.string(),
        postalCode: z.string(),
        city: z.string(),
        region: z.string(),
        country: z.string().length(2)
      }),
      geo: z.object({ lat: z.number(), lng: z.number() }),
      openingHours: z.array(z.string()),
      priceRange: z.string(),
      areaServed: z.array(z.string()),
      sameAs: z.array(z.string().url())
    }),

    // FAQ JSON-LD
    faq: z.array(z.object({
      question: z.string(),
      answer: z.string().max(400)
    })).min(3).max(8)
  })
});

export const collections = { site };
```

Note:
- Schema validato a build time via `astro check`
- `z.literal('it_IT')` previene typo sulla lingua
- `z.string().url()` su tutti gli URL per validazione
- `length(3)` su features, `length(6)` su services per matchare il design

- [ ] **Step 2: Creare `src/content/site/homepage.json` con frontmatter completo**

Contenuto del file (frontmatter YAML `---` ... `---` seguito da body vuoto):

```markdown
---
title: "Cangu Edil - Impresa edile a Montecarlo (LU), dal 2001"
description: "Cangu Edil: impresa edile a Montecarlo (Lucca) specializzata in ristrutturazioni, nuove costruzioni, piscine e lavori in pietra in Toscana. Preventivo gratuito, dal 2001."
keywords:
  - impresa edile Montecarlo
  - impresa edile Lucca
  - ristrutturazioni Lucca
  - ristrutturazioni Montecarlo
  - nuove costruzioni Toscana
  - piscine Montecarlo
  - piscine Lucca
  - lavori in pietra Toscana
  - costruzioni residenziali Lucca
  - edilizia Montecarlo
  - impresa edile Toscana
  - ristrutturazione appartamento
  - costruzione piscina interrata
  - impresa ristrutturazioni
canonical: "https://canguedil.it"
ogImage: "/assets/og-cover.png"
locale: "it_IT"

hero:
  eyebrow: "Dal 2001"
  title: "Costruiamo il tuo futuro"
  subtitle: "Impresa edile a Montecarlo (Lucca): ristrutturazioni, nuove costruzioni, piscine e lavori in pietra in tutta la Toscana. Materiali di prima scelta, professionisti qualificati."
  ctaPrimary:
    label: "I nostri servizi"
    href: "#services"
  ctaSecondary:
    label: "Contattaci"
    href: "#contact"

about:
  title: "Chi siamo"
  subtitle: "Dal 2001 realizziamo i tuoi progetti con competenza e professionalità in Toscana"
  paragraphs:
    - "Dal 2001, **Cangu Edil** si distingue nel settore edilizio toscano per la qualità delle sue realizzazioni e per l'affidabilità dimostrata in oltre vent'anni di attività. La nostra impresa familiare, con sede a Montecarlo in provincia di Lucca, è specializzata in costruzioni residenziali, ristrutturazioni complete, realizzazione di piscine e lavorazioni in pietra naturale."
    - "Utilizziamo solo materiali certificati di prima scelta e ci avvaliamo di professionisti qualificati per garantire risultati eccellenti e duraturi. Ogni progetto viene seguito con cura, dal sopralluogo alla consegna chiavi in mano. La soddisfazione del cliente è da sempre la nostra priorità: la maggior parte dei nostri lavori deriva dal passaparola positivo di chi ci ha scelto."
  features:
    - icon: "medal"
      title: "Qualità garantita"
      text: "Materiali certificati e tecniche all'avanguardia per risultati che durano nel tempo, nel rispetto delle normative edilizie vigenti."
    - icon: "clock"
      title: "Rispetto dei tempi"
      text: "Ci impegniamo a rispettare scrupolosamente i tempi concordati: cronoprogramma dettagliato, comunicazione costante, zero sorprese."
    - icon: "handshake"
      title: "Assistenza completa"
      text: "Ti guidiamo in ogni fase: progettazione, pratiche edilizie, scelta materiali, direzione lavori e consegna finale. Un unico referente."

services:
  title: "I nostri servizi"
  subtitle: "Soluzioni edili complete per ogni tua esigenza, dalla ristrutturazione alla nuova costruzione"
  items:
    - icon: "home"
      title: "Costruzioni residenziali"
      description: "Realizziamo abitazioni moderne e funzionali a Montecarlo, Lucca e in Toscana, curate in ogni dettaglio. Dalla villetta unifamiliare al piccolo condominio: standard qualitativi elevati e personalizzazione completa."
    - icon: "tools"
      title: "Ristrutturazioni complete"
      description: "Trasformiamo appartamenti, ville e locali datati in ambienti moderni e confortevoli. Interveniamo su murature, pavimenti, impianti, infissi e finiture. Ristrutturazioni chiavi in mano in provincia di Lucca."
    - icon: "dungeon"
      title: "Costruzioni in pietra"
      description: "Specializzati in costruzioni e rivestimenti in pietra naturale in Toscana: muretti a secco, facciate, pavimentazioni e dettagli architettonici. Tradizione artigiana unita a tecniche moderne."
    - icon: "swimming-pool"
      title: "Piscine interrate e fuori terra"
      description: "Progettiamo e costruiamo piscine di ogni dimensione a Montecarlo, Lucca, Pistoia e in tutta la Toscana. Scavo, struttura, impermeabilizzazione, rivestimento e impianto di filtrazione completo."
    - icon: "home"
      title: "Tetti e coperture"
      description: "Realizzazione, ripristino e manutenzione di tetti e coperture con materiali di alta qualità. Isolamento termico ottimale e impermeabilizzazione perfetta per proteggere la tua casa negli anni."
    - icon: "border-all"
      title: "Pavimentazioni interne ed esterne"
      description: "Fornitura e posa di pavimenti interni ed esterni in gres porcellanato, marmo, pietra naturale, parquet e resine. Ogni esigenza estetica e funzionale, per interni ed esterni."

projects:
  title: "Le nostre realizzazioni"
  subtitle: "Scopri i nostri cantieri in Toscana e le recensioni dei clienti che ci hanno scelto"
  instagram:
    url: "https://www.instagram.com/canguedil?igsh=MXU5cTh0N3NuNHFiZg=="
    title: "Galleria progetti"
    cta: "Segui su Instagram"
    heading: "Ispirazione quotidiana"
    text: "Segui i nostri cantieri in tempo reale a Montecarlo, Lucca e dintorni: foto prima e dopo, dettagli costruttivi, lavori in pietra e piscine ultimate."
  maps:
    url: "https://maps.app.goo.gl/1oNbQgrF24UNGzFN8"
    embedSrc: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2879.3092939644927!2d10.661735776495372!3d43.83737073501659!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12d5891390492817%3A0x281987514332204!2sCangu%20Edil!5e0!3m2!1sit!2sit!4v1732531570000!5m2!1sit!2sit"
    title: "Dicono di noi"
    cta: "Leggi le recensioni su Google"
    heading: "La voce dei clienti"
    text: "Leggi le recensioni verificate a 5 stelle su Google Maps: oltre vent'anni di lavori in Toscana raccontati da chi ci ha scelto."

contact:
  title: "Contattaci"
  subtitle: "Parliamo del tuo prossimo progetto edilizio in Toscana"
  info:
    address: "Via di Montecarlo 79, 55015 Montecarlo (LU)"
    phone: "+39 338 751 8041"
    phoneHref: "+393387518041"
    email: "canguedil@gmail.com"
    hours:
      - "Lun-Sab: 06:30-19:30"
      - "Domenica: Chiuso"
  form:
    title: "Richiedi preventivo"
    subjectPrefix: "Richiesta preventivo:"
    services:
      - "Ristrutturazione"
      - "Nuova costruzione"
      - "Piscina"
      - "Tetto/Copertura"
      - "Pavimentazione"
      - "Costruzione in pietra"
      - "Altro"
    cta: "Apri email e invia"
    hint: "Cliccando si aprirà la tua app email con i dati compilati"

footer:
  about: "Costruiamo il tuo futuro con passione e professionalità. Dal 2001 realizziamo abitazioni e spazi commerciali curati in ogni dettaglio a Montecarlo, Lucca e in Toscana."
  socialInstagram: "https://www.instagram.com/canguedil?igsh=MXU5cTh0N3NuNHFiZg=="
  socialGoogle: "https://maps.app.goo.gl/1oNbQgrF24UNGzFN8"
  copyright: "© 2025 Cangu Edil - Tutti i diritti riservati."

robots: "index, follow, max-image-preview:large, max-snippet:-1"
themeColor: "#C0A062"

jsonLdBusiness:
  name: "Cangu Edil"
  image: "https://canguedil.it/assets/logo.png"
  telephone: "+39 338 751 8041"
  email: "canguedil@gmail.com"
  address:
    street: "Via di Montecarlo 79"
    postalCode: "55015"
    city: "Montecarlo"
    region: "LU"
    country: "IT"
  geo:
    lat: 43.83737073501659
    lng: 10.661735776495372
  openingHours:
    - "Mo-Sa 06:30-19:30"
  priceRange: "€€"
  areaServed:
    - "Montecarlo"
    - "Lucca"
    - "Altopascio"
    - "Pescia"
    - "Capannori"
    - "Porcari"
    - "Pistoia"
    - "Montecatini Terme"
    - "Pisa"
    - "Firenze"
  sameAs:
    - "https://www.instagram.com/canguedil?igsh=MXU5cTh0N3NuNHFiZg=="
    - "https://maps.app.goo.gl/1oNbQgrF24UNGzFN8"

faq:
  - question: "Quanto costa una ristrutturazione a Montecarlo o Lucca?"
    answer: "Il costo di una ristrutturazione dipende da superficie, stato dell'immobile, qualità dei materiali e tipologia di intervento. Realizziamo sopralluoghi gratuiti e preventivi dettagliati e trasparenti. Contattaci per una consulenza senza impegno: studieremo la soluzione migliore per il tuo budget."
  - question: "Lavorate anche fuori dalla provincia di Lucca?"
    answer: "Sì, operiamo in tutta la Toscana. Le aree principali sono Montecarlo, Lucca, Altopascio, Pescia, Capannori, Porcari, Pistoia, Montecatini Terme, Pisa e Firenze, ma valutiamo anche interventi in altre zone su richiesta."
  - question: "Realizzate piscine interrate chiavi in mano?"
    answer: "Sì, ci occupiamo di tutte le fasi: progettazione, scavo, struttura, impermeabilizzazione, rivestimento, impianto di filtrazione, collaudo e consegna. Realizziamo piscine interrate di ogni forma e dimensione, con materiali di alta qualità e garanzia decennale sulla struttura."
  - question: "Rilasciate certificazioni e garanzie sui lavori?"
    answer: "Certamente. Tutti i nostri lavori sono coperti da garanzia decennale sulla struttura e da garanzia biennale sulle finiture, come previsto dalla normativa italiana. Rilasciamo dichiarazioni di conformità sugli impianti, certificazioni energetiche (APE) e tutta la documentazione necessaria."
  - question: "Da quanto tempo operate nel settore edile?"
    answer: "Cangu Edil opera dal 2001: oltre vent'anni di esperienza continuativa nel settore edile in Toscana, con centinaia di progetti realizzati tra ristrutturazioni, nuove costruzioni, piscine e lavori in pietra. La nostra storia parla attraverso le recensioni dei clienti su Google."
  - question: "Fate anche piccoli interventi di manutenzione?"
    answer: "Sì, eseguiamo anche piccoli lavori di manutenzione ordinaria e straordinaria: tinteggiature, riparazioni di intonaco, sostituzione pavimenti, impermeabilizzazioni, manutenzione tetti. Contattaci per qualsiasi esigenza: troveremo la soluzione più adatta."
---
```

- [ ] **Step 3: Verificare che lo schema validi il file (build check)**

```bash
npx astro sync
```

Expected: nessun errore. Se Zod segnala problemi (es. `description` troppo lunga, icona non valida), correggere il file `homepage.json` e rilanciare.

- [ ] **Step 4: Commit**

```bash
git add src/content/config.ts src/content/site/homepage.json
git commit -m "feat(content): add site collection with Zod schema and SEO homepage data"
```

---

## Task 3: CSS globale e helper icone

**Files:**
- Create: `src/styles/global.css` (copia 1:1 di `docs/styles.css` di main)
- Create: `src/lib/icons.ts`

- [ ] **Step 1: Copiare CSS da `main`**

```bash
git show origin/main:docs/styles.css > src/styles/global.css
```

Verify: `wc -l src/styles/global.css` deve dare `1440`.

- [ ] **Step 2: Verificare assenza path immagine relativi problematici**

```bash
grep -nE 'url\([^/].*\.(png|jpg|svg|webp)' src/styles/global.css || echo "Nessun path relativo problematico"
```

Expected: `Nessun path relativo problematico`. Se esce qualcosa (es. `url(./assets/...)`), correggere a path assoluto `/assets/...`.

- [ ] **Step 3: Creare `src/lib/icons.ts` con mapping icone FA**

```ts
export const featureIconMap: Record<string, string> = {
  medal: 'fas fa-medal',
  clock: 'fas fa-clock',
  handshake: 'fas fa-handshake'
};

export const serviceIconMap: Record<string, string> = {
  home: 'fas fa-home',
  tools: 'fas fa-tools',
  dungeon: 'fas fa-dungeon',
  'swimming-pool': 'fas fa-swimming-pool',
  'border-all': 'fas fa-border-all'
};

export function resolveIcon(name: string, map: Record<string, string>): string {
  return map[name] ?? 'fas fa-question-circle';
}
```

Note: mantiene una single source of truth per le classi FA, type-safe.

- [ ] **Step 4: Verificare TypeScript**

```bash
npx tsc --noEmit
```

Expected: nessun errore.

- [ ] **Step 5: Commit**

```bash
git add src/styles/global.css src/lib/icons.ts
git commit -m "feat: copy global CSS from main and add icon mapping helper"
```

---

## Task 4: Layout.astro con head SEO + JSON-LD

**Files:**
- Create: `src/layouts/Layout.astro`

- [ ] **Step 1: Creare `src/layouts/Layout.astro`**

Contenuto completo del file:

```astro
---
import type { CollectionEntry } from 'astro:content';
import '../styles/global.css';

interface Props {
  seo: CollectionEntry<'site'>['data'];
}

const { seo } = Astro.props;

// Costruisci JSON-LD LocalBusiness
const localBusinessLd = {
  '@context': 'https://schema.org',
  '@type': 'GeneralContractor',
  additionalType: 'https://schema.org/RoofingContractor',
  name: seo.jsonLdBusiness.name,
  image: seo.jsonLdBusiness.image,
  telephone: seo.jsonLdBusiness.telephone,
  email: seo.jsonLdBusiness.email,
  url: seo.canonical,
  foundingDate: '2001',
  priceRange: seo.jsonLdBusiness.priceRange,
  address: {
    '@type': 'PostalAddress',
    streetAddress: seo.jsonLdBusiness.address.street,
    postalCode: seo.jsonLdBusiness.address.postalCode,
    addressLocality: seo.jsonLdBusiness.address.city,
    addressRegion: seo.jsonLdBusiness.address.region,
    addressCountry: seo.jsonLdBusiness.address.country
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: seo.jsonLdBusiness.geo.lat,
    longitude: seo.jsonLdBusiness.geo.lng
  },
  openingHoursSpecification: seo.jsonLdBusiness.openingHours.map(h => {
    const [days, times] = h.split(' ');
    const [opens, closes] = times.split('-');
    return {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: days.split('-').map(d => {
        const map: Record<string, string> = {
          Mo: 'Monday', Tu: 'Tuesday', We: 'Wednesday', Th: 'Thursday',
          Fr: 'Friday', Sa: 'Saturday', Su: 'Sunday'
        };
        return map[d] ?? d;
      }),
      opens,
      closes
    };
  }),
  areaServed: seo.jsonLdBusiness.areaServed.map(c => ({
    '@type': 'City',
    name: c
  })),
  sameAs: seo.jsonLdBusiness.sameAs
};

// Costruisci JSON-LD FAQPage
const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: seo.faq.map(item => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer
    }
  }))
};

const ogImageUrl = new URL(seo.ogImage, seo.canonical).toString();
---

<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes" />
  <title>{seo.title}</title>
  <meta name="description" content={seo.description} />
  <meta name="keywords" content={seo.keywords.join(', ')} />
  <meta name="robots" content={seo.robots} />
  <meta name="author" content="Cangu Edil" />
  <meta name="theme-color" content={seo.themeColor} />

  <meta property="og:type" content="website" />
  <meta property="og:locale" content={seo.locale} />
  <meta property="og:title" content={seo.title} />
  <meta property="og:description" content={seo.description} />
  <meta property="og:url" content={seo.canonical} />
  <meta property="og:site_name" content="Cangu Edil" />
  <meta property="og:image" content={ogImageUrl} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Cangu Edil - Impresa edile Montecarlo (LU)" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={seo.title} />
  <meta name="twitter:description" content={seo.description} />
  <meta name="twitter:image" content={ogImageUrl} />

  <link rel="canonical" href={seo.canonical} />
  <link rel="icon" type="image/png" href="/assets/logo.png" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preconnect" href="https://cdnjs.cloudflare.com" />

  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
  <link rel="preconnect" href="https://fonts.googleapis.com/icon?family=Material+Icons" />
  <link
    href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&family=Inter:wght@300;400;500;600&display=swap"
    rel="stylesheet"
  />

  <script type="application/ld+json" set:html={JSON.stringify(localBusinessLd)} />
  <script type="application/ld+json" set:html={JSON.stringify(faqLd)} />
</head>
<body>
  <slot />
  <script>
    import '../scripts/main.ts';
  </script>
</body>
</html>
```

Note:
- `set:html` di Astro è il modo safe per iniettare JSON-LD (bypassa escaping)
- `new URL(seo.ogImage, seo.canonical).toString()` costruisce URL assoluto
- Script main.ts importato come ES module (Astro lo bundla)

- [ ] **Step 2: Verificare build**

```bash
npx astro check
```

Expected: zero errori. Se Zod lamenta un campo, controlla `homepage.json` (vedi Task 2 Step 2).

- [ ] **Step 3: Verificare output JSON-LD in dev**

```bash
npx astro dev &
sleep 5
curl -s http://localhost:4321 | grep -c 'application/ld+json'
kill %1
```

Expected: `2` (un blocco per LocalBusiness, uno per FAQPage).

- [ ] **Step 4: Commit**

```bash
git add src/layouts/Layout.astro
git commit -m "feat(layout): add Layout with full SEO head, OG, Twitter, LocalBusiness + FAQPage JSON-LD"
```

---

## Task 5: Header.astro, Footer.astro, WhatsAppFab, BackToTop

**Files:**
- Create: `src/components/Header.astro`
- Create: `src/components/Footer.astro`
- Create: `src/components/WhatsAppFab.astro`
- Create: `src/components/BackToTop.astro`

- [ ] **Step 1: Creare `src/components/Header.astro`**

```astro
---
interface Link {
  label: string;
  href: string;
}

interface Props {
  links: Link[];
}

const { links } = Astro.props;
---

<header class="header">
  <div class="container">
    <nav class="navbar">
      <div class="logo">
        <img src="/assets/logo.png" alt="Cangu Edil Logo" class="logo-png" width="50" height="50" />
      </div>
      <ul class="nav-links" id="primary-navigation">
        {links.map(link => (
          <li><a href={link.href}>{link.label}</a></li>
        ))}
      </ul>
      <button
        class="menu-toggle"
        type="button"
        aria-label="Apri menu di navigazione"
        aria-controls="primary-navigation"
        aria-expanded="false"
      >
        <span class="line-1"></span>
        <span class="line-2"></span>
      </button>
    </nav>
  </div>
</header>
```

- [ ] **Step 2: Creare `src/components/Footer.astro`**

```astro
---
import type { CollectionEntry } from 'astro:content';

interface Props {
  data: CollectionEntry<'site'>['data']['footer'];
  links: { label: string; href: string }[];
}

const { data, links } = Astro.props;
const year = new Date().getFullYear();
const copyrightText = data.copyright.replace('2025', String(year));
---

<footer class="footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-info">
        <div class="footer-logo">
          <img src="/assets/logo.png" alt="Cangu Edil Logo" class="logo-png" width="50" height="50" />
        </div>
        <p class="footer-about">{data.about}</p>
        <div class="footer-social">
          <a href={data.socialInstagram} aria-label="Instagram" target="_blank" rel="noopener noreferrer">
            <i class="fab fa-instagram"></i>
          </a>
          <a href={data.socialGoogle} aria-label="Google Maps" target="_blank" rel="noopener noreferrer">
            <i class="fab fa-google"></i>
          </a>
        </div>
      </div>

      <div class="footer-nav">
        <h4 class="footer-title">Link rapidi</h4>
        <ul class="footer-links">
          {links.map(link => (
            <li><a href={link.href}>{link.label}</a></li>
          ))}
        </ul>
      </div>

      <div class="footer-contact">
        <h4 class="footer-title">Contatti</h4>
        <div class="contact-info-item">
          <i class="fas fa-map-marker-alt info-icon"></i>
          <p class="info-text">Via di Montecarlo 79, 55015 Montecarlo (LU)</p>
        </div>
        <div class="contact-info-item">
          <i class="fas fa-phone info-icon"></i>
          <p class="info-text">+39 338 751 8041</p>
        </div>
        <div class="contact-info-item">
          <i class="fas fa-envelope info-icon"></i>
          <p class="info-text">canguedil@gmail.com</p>
        </div>
      </div>
    </div>

    <div class="copyright">
      <p>{copyrightText}</p>
    </div>
  </div>
</footer>
```

- [ ] **Step 3: Creare `src/components/WhatsAppFab.astro`**

```astro
---
interface Props {
  phone: string;
}

const { phone } = Astro.props;
const cleanPhone = phone.replace(/[^\d+]/g, '');
---

<a
  href={`https://wa.me/${cleanPhone}`}
  target="_blank"
  rel="noopener noreferrer"
  class="whatsapp-btn"
  title="Chatta con noi su WhatsApp"
  aria-label="Contattaci su WhatsApp"
>
  <i class="fab fa-whatsapp"></i>
</a>
```

- [ ] **Step 4: Creare `src/components/BackToTop.astro`**

```astro
<button class="back-to-top" type="button" aria-label="Torna in alto">
  <i class="fas fa-arrow-up"></i>
</button>
```

- [ ] **Step 5: Verificare build (TypeScript check su props)**

```bash
npx astro check
```

Expected: zero errori. (I componenti non sono ancora importati, ma TypeScript li analizza.)

- [ ] **Step 6: Commit**

```bash
git add src/components/Header.astro src/components/Footer.astro src/components/WhatsAppFab.astro src/components/BackToTop.astro
git commit -m "feat(components): add Header, Footer, WhatsAppFab, BackToTop"
```

---

## Task 6: Hero.astro

**Files:**
- Create: `src/components/Hero.astro`

- [ ] **Step 1: Creare `src/components/Hero.astro`**

```astro
---
import type { CollectionEntry } from 'astro:content';

interface Props {
  data: CollectionEntry<'site'>['data']['hero'];
}

const { data } = Astro.props;
---

<section id="home" class="hero">
  <div class="container relative-z">
    <div class="hero-content">
      <div class="hero-title-container">
        <h1 class="hero-title">
          <span class="hero-text-small">{data.eyebrow}</span><br />
          <span class="hero-text-large">{data.title}</span><br />
          <span class="hero-text-medium">il tuo futuro</span>
        </h1>
      </div>
      <p class="hero-subtitle">{data.subtitle}</p>
      <div class="hero-buttons">
        <a href={data.ctaPrimary.href} class="btn btn-accent">{data.ctaPrimary.label}</a>
        <a href={data.ctaSecondary.href} class="btn btn-primary">{data.ctaSecondary.label}</a>
      </div>
    </div>
  </div>
  <div class="scroll-indicator">
    <div class="scroll-arrow"></div>
    <div class="scroll-arrow"></div>
  </div>
</section>
```

Note: niente canvas/3D (versione `main` non li ha). Background gestito da CSS con `hero-blueprint.png`.

- [ ] **Step 2: Verificare build**

```bash
npx astro check
```

Expected: zero errori.

- [ ] **Step 3: Commit**

```bash
git add src/components/Hero.astro
git commit -m "feat(components): add Hero with eyebrow, title, subtitle, CTAs"
```

---

## Task 7: About.astro

**Files:**
- Create: `src/components/About.astro`

- [ ] **Step 1: Creare `src/components/About.astro`**

```astro
---
import type { CollectionEntry } from 'astro:content';
import { featureIconMap, resolveIcon } from '../lib/icons';

interface Props {
  data: CollectionEntry<'site'>['data']['about'];
}

const { data } = Astro.props;
---

<section id="about" class="about section">
  <div class="container">
    <h2 class="section-title text-center reveal">{data.title}</h2>
    <p class="section-subtitle text-center">{data.subtitle}</p>

    <div class="about-container">
      <div class="about-content reveal">
        {data.paragraphs.map(p => (
          <p class="about-text" set:html={p.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')} />
        ))}

        <div class="about-features">
          {data.features.map(f => (
            <div class="feature-item">
              <div class="feature-icon">
                <i class={resolveIcon(f.icon, featureIconMap)}></i>
              </div>
              <div class="feature-content">
                <h4>{f.title}</h4>
                <p>{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
</section>
```

Note: `set:html` su `p` per supportare il bold Markdown-like `**Cangu Edil**` dai paragraphs (preservato dal vecchio HTML inline).

- [ ] **Step 2: Verificare build**

```bash
npx astro check
```

Expected: zero errori.

- [ ] **Step 3: Commit**

```bash
git add src/components/About.astro
git commit -m "feat(components): add About with paragraphs and 3 features"
```

---

## Task 8: Services.astro

**Files:**
- Create: `src/components/Services.astro`

- [ ] **Step 1: Creare `src/components/Services.astro`**

```astro
---
import type { CollectionEntry } from 'astro:content';
import { serviceIconMap, resolveIcon } from '../lib/icons';

interface Props {
  data: CollectionEntry<'site'>['data']['services'];
}

const { data } = Astro.props;
const delays = ['delay-100', 'delay-200', 'delay-300'];
---

<section id="services" class="services section">
  <div class="container">
    <h2 class="section-title text-center reveal">{data.title}</h2>
    <p class="section-subtitle text-center">{data.subtitle}</p>

    <div class="services-grid">
      {data.items.map((item, i) => (
        <div class={`service-card reveal ${i > 0 ? delays[(i - 1) % 3] : ''}`}>
          <div class="service-icon">
            <i class={resolveIcon(item.icon, serviceIconMap)}></i>
          </div>
          <h3 class="service-title">{item.title}</h3>
          <p class="service-desc">{item.description}</p>
        </div>
      ))}
    </div>
  </div>
</section>
```

Note: pattern delay per staggered animation come in `main`. Indici 0=nessun delay, 1-3=delay-100/200/300 ciclici.

- [ ] **Step 2: Verificare build**

```bash
npx astro check
```

Expected: zero errori.

- [ ] **Step 3: Commit**

```bash
git add src/components/Services.astro
git commit -m "feat(components): add Services grid with 6 cards and staggered reveal"
```

---

## Task 9: Projects.astro

**Files:**
- Create: `src/components/Projects.astro`

- [ ] **Step 1: Creare `src/components/Projects.astro`**

```astro
---
import type { CollectionEntry } from 'astro:content';

interface Props {
  data: CollectionEntry<'site'>['data']['projects'];
}

const { data } = Astro.props;
---

<section id="projects" class="projects section">
  <div class="container">
    <h2 class="section-title text-center reveal">{data.title}</h2>
    <p class="section-subtitle text-center">{data.subtitle}</p>

    <div class="social-showcase">
      <a
        href={data.instagram.url}
        target="_blank"
        rel="noopener noreferrer"
        class="clickable-box instagram-container reveal"
        aria-label="Vai alla galleria Instagram di Cangu Edil"
      >
        <div class="showcase-title instagram-title">
          <i class="fab fa-instagram"></i>
          <h3>{data.instagram.title}</h3>
        </div>
        <div class="preview-placeholder preview-instagram">
          <img
            src="/assets/instagram-preview.png"
            alt="Anteprima profilo Instagram Cangu Edil"
            class="preview-image"
            loading="lazy"
            decoding="async"
            width="640"
            height="640"
          />
          <div class="preview-logo-badge">
            <img
              src="/assets/logo.png"
              alt="Cangu Edil"
              class="preview-logo"
              loading="lazy"
              decoding="async"
              width="50"
              height="50"
            />
          </div>
        </div>
        <div class="social-text-content">
          <h4>{data.instagram.heading}</h4>
          <p>{data.instagram.text}</p>
        </div>
        <span class="social-btn instagram-btn">
          <i class="fab fa-instagram"></i> {data.instagram.cta}
        </span>
      </a>

      <a
        href={data.maps.url}
        target="_blank"
        rel="noopener noreferrer"
        class="clickable-box maps-container reveal"
        aria-label="Leggi le recensioni Google di Cangu Edil"
      >
        <div class="showcase-title maps-title">
          <i class="fab fa-google"></i>
          <h3>{data.maps.title}</h3>
        </div>
        <div class="preview-placeholder preview-maps">
          <iframe
            width="100%"
            height="100%"
            frameborder="0"
            scrolling="no"
            marginheight="0"
            marginwidth="0"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            title="Mappa sede Cangu Edil"
            src={data.maps.embedSrc}
          ></iframe>
        </div>
        <div class="social-text-content">
          <h4>{data.maps.heading}</h4>
          <p>{data.maps.text}</p>
        </div>
        <span class="social-btn maps-btn">
          <i class="fas fa-external-link-alt"></i> {data.maps.cta}
        </span>
      </a>
    </div>
  </div>
</section>
```

- [ ] **Step 2: Verificare build**

```bash
npx astro check
```

Expected: zero errori.

- [ ] **Step 3: Commit**

```bash
git add src/components/Projects.astro
git commit -m "feat(components): add Projects with Instagram and Google Maps showcases"
```

---

## Task 10: Contact.astro (con form mailto)

**Files:**
- Create: `src/components/Contact.astro`

- [ ] **Step 1: Creare `src/components/Contact.astro`**

```astro
---
import type { CollectionEntry } from 'astro:content';

interface Props {
  data: CollectionEntry<'site'>['data']['contact'];
}

const { data } = Astro.props;
const phoneHref = `tel:${data.info.phoneHref}`;
const emailHref = `mailto:${data.info.email}`;
---

<section id="contact" class="contact section">
  <div class="container">
    <h2 class="section-title text-center reveal">{data.title}</h2>
    <p class="section-subtitle text-center">{data.subtitle}</p>

    <div class="contact-wrapper">
      <div class="contact-grid">
        <div class="contact-info reveal">
          <h3 class="contact-info-title">Contatti diretti</h3>
          <p class="contact-text">
            Siamo a tua disposizione per un consulto gratuito o per fornirti maggiori informazioni
            sui nostri servizi. Contattaci o vieni a trovarci presso la nostra sede a Montecarlo.
          </p>

          <div class="contact-details">
            <div class="contact-item">
              <div class="contact-icon"><i class="fas fa-map-marker-alt"></i></div>
              <div class="contact-item-content">
                <h4>Sede</h4>
                <p>{data.info.address}</p>
              </div>
            </div>

            <a href={phoneHref} class="contact-item clickable">
              <div class="contact-icon"><i class="fas fa-phone"></i></div>
              <div class="contact-item-content">
                <h4>Telefono</h4>
                <p>{data.info.phone}</p>
              </div>
            </a>

            <a href={emailHref} class="contact-item clickable">
              <div class="contact-icon"><i class="fas fa-envelope"></i></div>
              <div class="contact-item-content">
                <h4>Email</h4>
                <p>{data.info.email}</p>
              </div>
            </a>

            <div class="contact-item">
              <div class="contact-icon"><i class="fas fa-clock"></i></div>
              <div class="contact-item-content">
                <h4>Orari</h4>
                <p>{data.info.hours[0]}<br />{data.info.hours[1]}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="contact-form-container reveal delay-100">
          <h3 class="contact-info-title">{data.form.title}</h3>
          <form class="contact-form" id="contact-form">
            <div class="form-group">
              <input type="text" name="nome" id="form-nome" class="form-input" placeholder="Il tuo nome *" required />
            </div>
            <div class="form-group">
              <input type="email" name="email" id="form-email" class="form-input" placeholder="La tua email *" required />
            </div>
            <div class="form-group">
              <input type="tel" name="telefono" id="form-telefono" class="form-input" placeholder="Telefono *" required />
            </div>
            <div class="form-group">
              <select name="tipo_intervento" id="form-tipo" class="form-input" required>
                <option value="" disabled selected>Tipo di intervento *</option>
                {data.form.services.map(s => (
                  <option value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div class="form-group">
              <textarea name="messaggio" id="form-messaggio" class="form-input" rows="4" placeholder="Descrivi brevemente il tuo progetto..." required></textarea>
            </div>
            <button type="submit" class="btn btn-accent btn-block" id="submit-btn">
              <i class="fas fa-envelope"></i> {data.form.cta}
            </button>
            <p class="form-hint">{data.form.hint}</p>
          </form>
        </div>
      </div>
    </div>
  </div>
</section>
```

- [ ] **Step 2: Verificare build**

```bash
npx astro check
```

Expected: zero errori.

- [ ] **Step 3: Commit**

```bash
git add src/components/Contact.astro
git commit -m "feat(components): add Contact with info and mailto form"
```

---

## Task 11: main.ts (TypeScript conversion)

**Files:**
- Create: `src/scripts/main.ts`

- [ ] **Step 1: Convertire `docs/script.js` di `main` a TypeScript**

```bash
git show origin/main:docs/script.js > src/scripts/main.ts
```

- [ ] **Step 2: Aggiungere type annotations minime**

Aprire `src/scripts/main.ts` e applicare le seguenti modifiche (top-of-file type imports + const assertions):

All'inizio del file, dopo i commenti, aggiungere:

```ts
const header: HTMLElement | null = document.querySelector('.header');
const menuToggle: HTMLButtonElement | null = document.querySelector('.menu-toggle');
const navLinks: HTMLElement | null = document.querySelector('.nav-links');
const backToTopBtn: HTMLButtonElement | null = document.querySelector('.back-to-top');
```

Sostituire le 4 righe originali che fanno la stessa cosa senza type annotation.

Alla riga che fa `anchor.addEventListener('click', (event) =>`, modificare la callback a:
```ts
anchor.addEventListener('click', (event: Event) => {
```

Alla riga `document.addEventListener('click', (event) =>`, modificare a:
```ts
document.addEventListener('click', (event: MouseEvent) => {
```

Alla riga `window.addEventListener('keydown', (event) =>`, modificare a:
```ts
window.addEventListener('keydown', (event: KeyboardEvent) => {
```

Alla riga `window.addEventListener('resize', () =>`, nessuna modifica (no parametri).

Alla riga `contactForm.addEventListener('submit', (e) =>`, modificare a:
```ts
contactForm.addEventListener('submit', (e: SubmitEvent) => {
```

Dichiarare `contactForm` con tipo:
```ts
const contactForm: HTMLFormElement | null = document.getElementById('contact-form') as HTMLFormElement | null;
```

Note: modifiche minimali, massima compatibilità con la logica esistente.

- [ ] **Step 3: Verificare TypeScript strict**

```bash
npx tsc --noEmit
```

Expected: zero errori. Se TypeScript segnala problemi, fixare immediatamente (es. `entry.target` già tipizzato da IntersectionObserver, no action needed).

- [ ] **Step 4: Verificare build Astro**

```bash
npx astro check
```

Expected: zero errori.

- [ ] **Step 5: Commit**

```bash
git add src/scripts/main.ts
git commit -m "refactor(scripts): convert main.js to TypeScript with strict types"
```

---

## Task 12: index.astro (orchestrazione pagine)

**Files:**
- Create: `src/pages/index.astro`

- [ ] **Step 1: Creare `src/pages/index.astro`**

```astro
---
import { getCollection } from 'astro:content';
import Layout from '../layouts/Layout.astro';
import Header from '../components/Header.astro';
import Hero from '../components/Hero.astro';
import About from '../components/About.astro';
import Services from '../components/Services.astro';
import Projects from '../components/Projects.astro';
import Contact from '../components/Contact.astro';
import Footer from '../components/Footer.astro';
import WhatsAppFab from '../components/WhatsAppFab.astro';
import BackToTop from '../components/BackToTop.astro';

const entries = await getCollection('site');
const homepage = entries[0];
if (!homepage) {
  throw new Error('homepage.json non trovata in src/content/site/');
}
const seo = homepage.data;

const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'Chi siamo', href: '#about' },
  { label: 'Servizi', href: '#services' },
  { label: 'Galleria', href: '#projects' },
  { label: 'Contatti', href: '#contact' }
];
---

<Layout seo={seo}>
  <Header links={navLinks} />
  <main>
    <Hero data={seo.hero} />
    <About data={seo.about} />
    <Services data={seo.services} />
    <Projects data={seo.projects} />
    <Contact data={seo.contact} />
  </main>
  <Footer data={seo.footer} links={navLinks} />
  <BackToTop />
  <WhatsAppFab phone={seo.contact.info.phone} />
</Layout>
```

Note:
- `getCollection('site')` ritorna array (anche se c'è una sola entry, single source of truth per future pagine)
- `entries[0]` con null-check esplicito
- `noUncheckedIndexedAccess` rende `entries[0]` `CollectionEntry | undefined`, il check è obbligatorio

- [ ] **Step 2: Verificare build completo**

```bash
npm run build
```

Expected: `dist/index.html` creato + `dist/sitemap-index.xml`. Nessun errore. Se Zod fallisce, tornare al Task 2.

- [ ] **Step 3: Verificare output HTML (spot check)**

```bash
grep -c '<script type="application/ld+json"' dist/index.html
grep -c 'Cangu Edil' dist/index.html
grep -c 'LocalBusiness\|GeneralContractor' dist/index.html
```

Expected: `2` (due blocchi JSON-LD), `>=10` (occorrenze del brand), `>=1` (LocalBusiness).

- [ ] **Step 4: Verificare sitemap**

```bash
cat dist/sitemap-index.xml
cat dist/sitemap-0.xml 2>/dev/null || ls dist/
```

Expected: sitemap che include `https://canguedil.it/`.

- [ ] **Step 5: Commit**

```bash
git add src/pages/index.astro
git commit -m "feat(pages): add index.astro orchestrating Layout + all components"
```

---

## Task 13: Asset statici e robots.txt

**Files:**
- Modify: `public/` (creare assets spostandoli da `docs/`)
- Create: `public/robots.txt`
- Create: `public/assets/og-cover.png` (placeholder)

- [ ] **Step 1: Creare directory `public/assets/`**

```bash
mkdir -p public/assets
```

- [ ] **Step 2: Copiare asset da `docs/assets/` a `public/assets/`**

```bash
cp docs/assets/logo.png public/assets/logo.png
cp docs/assets/hero-blueprint.png public/assets/hero-blueprint.png
cp docs/assets/instagram-preview.png public/assets/instagram-preview.png
ls -la public/assets/
```

Expected: 3 file PNG.

- [ ] **Step 3: Generare `public/robots.txt`**

```txt
User-agent: *
Allow: /
Sitemap: https://canguedil.it/sitemap-index.xml
```

- [ ] **Step 4: Generare Open Graph cover `public/assets/og-cover.png` (1200×630)**

Scaricare/creare un'immagine OG placeholder. Procedura semplice con ImageMagick (se installato):

```bash
convert -size 1200x630 \
  -background "#1B2631" \
  -fill "#C0A062" \
  -gravity center \
  -font "Montserrat-Bold" -pointsize 96 \
  label:"Cangu Edil" \
  -font "Montserrat" -pointsize 36 \
  -fill "#F8F9FA" \
  label:"\nImpresa edile a Montecarlo (LU) - Dal 2001" \
  public/assets/og-cover.png
```

Se ImageMagick non è installato (`which convert` fallisce):
- Opzione A: usare `sips` su macOS:
  ```bash
  sips -z 630 1200 docs/assets/hero-blueprint.png --out public/assets/og-cover.png
  ```
  (placeholder grafico, non ideale ma funziona)
- Opzione B: scaricare un placeholder da https://via.placeholder.com/1200x630/1B2631/C0A062?text=Cangu+Edil con curl:
  ```bash
  curl -L -o public/assets/og-cover.png "https://placehold.co/1200x630/1B2631/C0A062/png?text=Cangu+Edil+-+Impresa+Edile+Montecarlo&font=montserrat"
  ```
- Opzione C: usare il logo esistente come fallback:
  ```bash
  cp docs/assets/hero-blueprint.png public/assets/og-cover.png
  ```

Annotare quale opzione è stata scelta. L'utente può sostituire il file in seguito con una grafica curata.

- [ ] **Step 5: Verificare `public/`**

```bash
ls -la public/ public/assets/
```

Expected: `public/robots.txt`, `public/assets/{logo,hero-blueprint,instagram-preview,og-cover}.png`.

- [ ] **Step 6: Verificare build (asset copiati in dist)**

```bash
npm run build
ls dist/assets/
```

Expected: `dist/assets/` contiene i 4 PNG.

- [ ] **Step 7: Commit**

```bash
git add public/
git commit -m "feat(public): add static assets, robots.txt, and og-cover placeholder"
```

---

## Task 14: Deploy script `copy-dist-to-docs.mjs`

**Files:**
- Create: `scripts/copy-dist-to-docs.mjs`

- [ ] **Step 1: Creare `scripts/copy-dist-to-docs.mjs`**

```js
#!/usr/bin/env node
// Copy Astro dist/ output into docs/ for GitHub Pages deployment.
// Preserves docs/CNAME (GitHub Pages custom domain).

import { promises as fs } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'dist');
const DEST = join(ROOT, 'docs');

const PRESERVE = new Set(['CNAME', '.git']);

async function copyDir(srcDir, destDir) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function main() {
  // Verify dist exists
  try {
    await fs.access(SRC);
  } catch {
    console.error(`[copy-dist-to-docs] ERRORE: ${SRC} non esiste. Esegui prima "npm run build".`);
    process.exit(1);
  }

  // Clean docs/ (preserve CNAME, .git)
  try {
    const existing = await fs.readdir(DEST);
    for (const name of existing) {
      if (PRESERVE.has(name)) continue;
      const p = join(DEST, name);
      await fs.rm(p, { recursive: true, force: true });
    }
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    await fs.mkdir(DEST, { recursive: true });
  }

  // Copy dist/ → docs/
  await copyDir(SRC, DEST);

  // Summary
  async function countFiles(dir) {
    let count = 0;
    let total = 0;
    async function walk(d) {
      const entries = await fs.readdir(d, { withFileTypes: true });
      for (const e of entries) {
        const p = join(d, e.name);
        if (e.isDirectory()) await walk(p);
        else {
          count++;
          const stat = await fs.stat(p);
          total += stat.size;
        }
      }
    }
    await walk(dir);
    return { count, total };
  }

  const { count, total } = await countFiles(DEST);
  const kb = (total / 1024).toFixed(1);
  console.log(`[copy-dist-to-docs] OK: ${count} file copiati in docs/ (${kb} KB totali)`);
}

main().catch(err => {
  console.error('[copy-dist-to-docs] ERRORE:', err);
  process.exit(1);
});
```

- [ ] **Step 2: Testare il deploy script**

```bash
npm run build
node scripts/copy-dist-to-docs.mjs
ls docs/
```

Expected: output `OK: N file copiati...`, `docs/` contiene `index.html`, `assets/`, `_astro/`, `sitemap-index.xml`, `CNAME` (preservato).

- [ ] **Step 3: Verificare che `CNAME` sia preservato**

```bash
cat docs/CNAME
```

Expected: `canguedil.it`.

- [ ] **Step 4: Verificare git status (docs/ è ora modificato)**

```bash
git status docs/ | head -20
```

Expected: molti `new file` e `modified` (la nuova build ha sovrascritto il vecchio `docs/`).

- [ ] **Step 5: Smoke test locale del sito built**

```bash
npx astro preview &
sleep 3
curl -sI http://localhost:4321/ | head -3
curl -sI http://localhost:4321/assets/logo.png | head -3
kill %1
```

Expected: entrambe le risposte `HTTP/1.1 200 OK`.

- [ ] **Step 6: Commit**

```bash
git add scripts/copy-dist-to-docs.mjs
git commit -m "feat(deploy): add Node script to copy dist/ to docs/ preserving CNAME"
```

---

## Task 15: README aggiornato

**Files:**
- Modify: `docs/README.md` (o creare nuovo `README.md` in root)

- [ ] **Step 1: Creare `README.md` in root con istruzioni**

```markdown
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
└── pages/index.astro          # orchestrazione homepage
public/
├── assets/                    # immagini statiche
└── robots.txt
docs/                          # OUTPUT build (tracciato da git)
```

## Note operative

- I contenuti SEO vivono in `src/content/site/homepage.json` (modifica → rebuild → push).
- Il CSS è in `src/styles/global.css` ed è una copia 1:1 del CSS originale.
- I test sono manuali (diff visivo, curl, Lighthouse).
- I branch sperimentali vecchi (`redesign/*`, `feature/ui-refresh`, `feature/sobrio-elegante-responsive`) sono da cancellare dopo merge di `feature/astro-seo`.
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with dev, build, and deploy instructions"
```

---

## Task 16: Verifica end-to-end pre-merge

- [ ] **Step 1: Build pulita da zero**

```bash
rm -rf dist docs/_astro docs/index.html docs/assets 2>/dev/null
npm run build
node scripts/copy-dist-to-docs.mjs
```

Expected: zero errori, `docs/` popolato.

- [ ] **Step 2: Verificare conteggio file `docs/`**

```bash
find docs -type f | wc -l
find docs -name "*.html" -o -name "*.xml" -o -name "*.txt" | xargs ls -la
```

Expected: file HTML + sitemap + robots + asset + CNAME.

- [ ] **Step 3: Verificare meta tag SEO nell'output finale**

```bash
grep -E '(<title>|description|application/ld\+json|canonical|og:title|twitter:card)' docs/index.html | head -20
```

Expected: tutti presenti, con contenuti SEO corretti (es. "Cangu Edil - Impresa edile a Montecarlo (LU), dal 2001").

- [ ] **Step 4: Validare JSON-LD sintatticamente**

```bash
grep -oP '(?<=<script type="application/ld\+json">).*?(?=</script>)' docs/index.html | while read -r block; do
  echo "$block" | python3 -m json.tool > /dev/null && echo "JSON-LD OK" || echo "JSON-LD INVALID"
done
```

Expected: due righe `JSON-LD OK`.

- [ ] **Step 5: Verificare sitemap**

```bash
cat docs/sitemap-index.xml
cat docs/sitemap-0.xml
```

Expected: `sitemap-index.xml` punta a `sitemap-0.xml` che contiene `https://canguedil.it/`.

- [ ] **Step 6: Verificare robots.txt**

```bash
cat docs/robots.txt
```

Expected: `User-agent: *`, `Allow: /`, `Sitemap: https://canguedil.it/sitemap-index.xml`.

- [ ] **Step 7: Verificare CNAME preservato**

```bash
cat docs/CNAME
```

Expected: `canguedil.it`.

- [ ] **Step 8: Lighthouse / preview (opzionale, se Chrome installato)**

```bash
npx astro preview &
sleep 3
npx lighthouse http://localhost:4321 --only-categories=performance,seo,best-practices --output=json --output-path=./lighthouse-report.json --chrome-flags="--headless --no-sandbox" --quiet
kill %1
node -e "const r=require('./lighthouse-report.json'); console.log('SEO:', r.categories.seo.score*100); console.log('Perf:', r.categories.performance.score*100); console.log('BP:', r.categories['best-practices'].score*100);"
```

Expected: SEO ≥ 95, Performance ≥ 90, Best Practices ≥ 95.

Se Lighthouse non installabile, skippare questo step e annotare "Lighthouse da eseguire manualmente dopo deploy".

- [ ] **Step 9: Diff visivo manuale (utente/recensore)**

Aprire `http://localhost:4321` (via `npm run dev`) e confrontare sezione per sezione con `https://canguedil.it` (versione live). Tutto deve essere identico o migliorato.

- [ ] **Step 10: Commit finale con build artifacts**

```bash
git add docs/
git commit -m "build: first Astro production build for canguedil.it"
```

- [ ] **Step 11: Push branch e apri PR**

```bash
git push origin feature/astro-seo
gh pr create --base main --title "feat: refactor canguedil.it to Astro with SEO schema" --body "Vedi docs/superpowers/specs/2026-06-09-astro-seo-refactor-design.md per design completo."
```

(O creare PR manualmente via GitHub UI se `gh` non autenticato.)

---

## Task 17: Post-merge checklist operativa (utente)

Dopo merge di `feature/astro-seo` in `main` e deploy automatico GitHub Pages:

- [ ] **Step 1: Verificare sito live**

```bash
curl -sI https://canguedil.it
curl -sI https://canguedil.it/assets/logo.png
curl -s https://canguedil.it/sitemap-index.xml
```

Expected: tutti 200 OK.

- [ ] **Step 2: Google Search Console**

- Andare su https://search.google.com/search-console/
- Aggiungere `https://canguedil.it` (se non già fatto) — metodo "Domain" con record TXT
- Sottomettere sitemap: `https://canguedil.it/sitemap-index.xml`
- "Ispeziona URL" sulla homepage per forzare re-crawl

- [ ] **Step 3: Google Rich Results Test**

- Andare su https://search.google.com/test/rich-results
- Inserire `https://canguedil.it`
- Verificare che `LocalBusiness` e `FAQPage` siano rilevati senza errori

- [ ] **Step 4: Google Business Profile**

- Andare su https://business.google.com/
- Rivendicare o creare scheda "Cangu Edil"
- Indirizzo: `Via di Montecarlo 79, 55015 Montecarlo (LU)`
- Categorie: `Impresa edile` (primaria), `Costruttore di case`, `Impresa di ristrutturazioni` (secondarie)
- Orari: `Lun-Sab 06:30-19:30`, Domenica chiuso
- Telefono: `+39 338 751 8041`
- Sito: `https://canguedil.it`
- Caricare 5-10 foto cantiere

- [ ] **Step 5: Citazioni NAP locali**

Iscriversi con dati IDENTICI a quelli del sito su:
- PagineGialle.it
- Europages.it
- Kompass.com
- Yelp.it

NAP = Nome, Address, Phone. Coerenza è cruciale per SEO locale.

- [ ] **Step 6: Verificare Lighthouse live (opzionale)**

Aprire `https://canguedil.it` in Chrome DevTools → Lighthouse → run audit. Target:
- SEO ≥ 95
- Performance ≥ 90
- Best Practices ≥ 95

- [ ] **Step 7: Monitorare Search Console**

Dopo 1-2 settimane, controllare in Search Console → "Prestazioni" → query su cui appare il sito. Se vedi keyword target ("impresa edile Montecarlo", "ristrutturazioni Lucca") con impressioni basse, valuta di aggiungere contenuti.

---

## Task 18: Cleanup post-deploy (opzionale)

- [ ] **Step 1: Verificare che `main` punti a `origin/main` aggiornato**

```bash
git checkout main
git pull origin main
```

- [ ] **Step 2: Cancellare branch sperimentali (dopo conferma utente)**

```bash
git branch -d redesign/threejs-3d redesign/blueprint-animated feature/sobrio-elegante-responsive feature/ui-refresh 2>/dev/null
git push origin --delete redesign/threejs-3d redesign/blueprint-animated feature/sobrio-elegante-responsive feature/ui-refresh
```

(Chiedere conferma esplicita all'utente prima di cancellare branch remoti.)

- [ ] **Step 3: Conferma finale all'utente**

Tutto fatto. Sito su `https://canguedil.it` aggiornato, SEO schema attivo, GBP e Search Console in mano all'utente.

---

## Self-Review Checklist (per l'agente che esegue)

Dopo ogni task, prima del commit:

- [ ] `npx astro check` passa senza errori
- [ ] `npm run build` produce `dist/` senza errori
- [ ] Il file modificato è dentro `src/` (eccetto `docs/` che è output)
- [ ] Nessun `console.log` o `debugger` lasciato
- [ ] Nessun `// TODO` o placeholder
- [ ] Commit message semantico (`feat:`, `chore:`, `refactor:`)
- [ ] `docs/CNAME` non è stato toccato (è preservato dallo script di copy)
- [ ] Nessun segreto o credenziale committata

Dopo Task 16 (verifica end-to-end):

- [ ] Tutti gli 11 step di verifica passano
- [ ] `docs/` contiene HTML + sitemap + robots + asset + CNAME
- [ ] JSON-LD sintatticamente valido
- [ ] Lighthouse scores (se eseguito) sopra target

---

## Note finali

- **Pirsch analytics:** se l'utente conferma, aggiungere snippet in `Layout.astro` (Task 4) e creare un task aggiuntivo. Di default NON incluso.
- **og-cover.png:** se la generazione fallisce o il risultato è insoddisfacente, l'utente può sostituire il file in `public/assets/og-cover.png` con una grafica curata e ribuildare. Non blocca il deploy.
- **FAQ aggiuntive:** se in futuro servono più di 6 FAQ, modificare `.max(8)` in `src/content/config.ts` a un numero più alto.
