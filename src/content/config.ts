import { defineCollection, reference, z } from 'astro:content';

const link = z.object({ label: z.string(), href: z.string() });
const icon = z.enum(['roof', 'renovation', 'house', 'pool', 'stone', 'floor', 'guarantee', 'calendar', 'person', 'other']);

const site = defineCollection({
  type: 'data',
  schema: z.object({
    title: z.string().max(60),
    description: z.string().min(120).max(160),
    canonical: z.string().url(),
    ogImage: z.string(),
    locale: z.literal('it_IT'),
    themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),

    company: z.object({
      name: z.string(),
      legalName: z.string(),
      tagline: z.string(),
      vat: z.string().regex(/^\d{11}$/),
      foundingYear: z.number().int(),
      // Where the company is based: town only (the Capannori premises are a storehouse, not open to the public)
      office: z.object({ city: z.string(), postalCode: z.string(), province: z.string() }),
      legalSeat: z.string(),
      area: z.string(),
      phone: z.string(),
      phoneHref: z.string().regex(/^\+39\d+$/),
      whatsappNumber: z.string().regex(/^39\d+$/),
      email: z.string().email(),
      hours: z.array(z.string()).min(1),
      openingHours: z.array(z.string()),
      googleMapsUrl: z.string().url(),
      // Google Maps place id (cid) of the business profile: gives a stable link for the data read by Google
      googleMapsCid: z.string().regex(/^\d+$/),
      instagramUrl: z.string().url(),
      instagramHandle: z.string().regex(/^@\w[\w.]*$/),
      rating: z.object({ value: z.string(), count: z.number().int() })
    }),

    nav: z.array(link),

    hero: z.object({
      label: z.string().optional(),
      title: z.string().max(70),
      text: z.string().max(220),
      primary: link,
      // Link text to the Google reviews, under the button
      reviews: z.string()
    }),

    services: z.object({
      label: z.string(),
      title: z.string(),
      lead: z.string(),
      // page: the card's own page (src/content/servizi/<page>.json, at /<page>/)
      items: z.array(z.object({ icon, page: reference('servizi'), title: z.string(), text: z.string().max(200) })).length(6),
      // "Altro lavoro": the seventh choice on the house, for everything else
      // "cta": how the button under the house names it ("Chiedi un sopralluogo per un altro lavoro")
      other: z.object({ title: z.string(), text: z.string().max(160), cta: z.string() }),
      // The one button under the house
      // The one button under the house
      ask: z.object({ cta: z.string() }),
      // The house: its six build phases ("dalla A alla Z") and the hint shown before a job is chosen
      az: z.object({
        alt: z.string(),
        phases: z.array(z.object({ title: z.string(), text: z.string().max(180) })).length(6)
      }),
      pick: z.object({ hint: z.string() }),
      // How we work, under the house
      facts: z.array(z.string().max(120)).min(1).max(4),
      // Every job, under the same six headings as the cards around the house, in the same order
      index: z.object({
        title: z.string(),
        groups: z.array(z.object({ title: z.string(), items: z.array(z.string()).min(2) })).length(6)
      }),
      // Who we work for, with small drawings of the buildings (same order: condominio, negozio e uffici, edificio industriale)
      who: z.object({
        text: z.string(),
        buildings: z.array(z.object({ title: z.string(), text: z.string().optional() })).length(3)
      })
    }),

    steps: z.object({
      label: z.string(),
      title: z.string(),
      lead: z.string(),
      points: z.array(z.string()).max(4),
      // The request: one message, with the job (chosen on the house or here), place, timing and name
      form: z.object({
        work: z.string(),
        workNone: z.string(),
        message: z.string(),
        messageHint: z.string(),
        place: z.string(),
        placeExample: z.string(),
        when: z.string(),
        name: z.string(),
        // shown under the name when the visitor sends without it
        nameMissing: z.string()
      }),
      when: z.array(z.string()).min(2),
      // In the form, between the job and the description: problems in people's own words; one tap writes it in
      // items with no job chosen; byJob: the suggestions for each job of the select (key = the job's title)
      problems: z.object({ title: z.string(), items: z.array(z.string()).min(2).max(8), byJob: z.record(z.string(), z.array(z.string()).min(2).max(8)) })
    }),

    // Two cards, no numbers: Google (reviews and job photos) and Instagram
    reviews: z.object({
      label: z.string(),
      google: z.object({ title: z.string(), text: z.string().max(200), cta: z.string() }),
      instagram: z.object({ title: z.string(), text: z.string().max(200), cta: z.string() })
    }),

    about: z.object({
      label: z.string(),
      title: z.string(),
      paragraphs: z.array(z.string()).min(1).max(3),
      features: z.array(z.object({ icon, title: z.string(), text: z.string().max(200) })).length(3)
    }),

    faq: z.object({
      label: z.string(),
      title: z.string(),
      items: z.array(z.object({ question: z.string(), answer: z.string().max(400) })).min(3).max(8)
    }),

    contact: z.object({ label: z.string(), title: z.string(), lead: z.string() }),

    // Shared texts of the service pages
    servicePage: z.object({
      crumbs: z.object({ home: z.string(), services: z.string() }),
      includesLabel: z.string(),
      faqLabel: z.string()
    }),

    footer: z.object({ about: z.string().max(220) })
  })
});

// One file per service page: the file name is the address (tetti-e-facciate.json → /tetti-e-facciate/).
// The job in the form starts chosen: the card that points to the page gives it.
const faqItem = z.object({ question: z.string(), answer: z.string().max(400) });
const servizi = defineCollection({
  type: 'data',
  schema: z.object({
    title: z.string().max(60),
    description: z.string().min(120).max(160),
    serviceType: z.string(),
    h1: z.string().max(70),
    intro: z.string().max(160),
    includesTitle: z.string(),
    includes: z.array(z.string()).min(4).max(8),
    faqTitle: z.string(),
    faq: z.array(faqItem).length(3)
  })
});

export const collections = { site, servizi };
