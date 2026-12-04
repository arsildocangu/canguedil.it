import { defineCollection, reference, z } from 'astro:content';

const link = z.object({ label: z.string(), href: z.string() });
const icon = z.enum(['roof', 'renovation', 'house', 'pool', 'stone', 'floor', 'guarantee', 'calendar', 'person', 'clipboard', 'other']);
const faqItem = z.object({ question: z.string(), answer: z.string().max(400) });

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
      office: z.object({ city: z.string(), postalCode: z.string(), province: z.string(), lat: z.number(), lng: z.number() }),
      legalSeat: z.string(),
      area: z.string(),
      phone: z.string(),
      phoneHref: z.string().regex(/^\+39\d+$/),
      whatsappNumber: z.string().regex(/^39\d+$/),
      email: z.string().email(),
      hours: z.array(z.string()).min(1),
      openingHours: z.array(z.string()),
      googleMapsUrl: z.string().url(),
      instagramUrl: z.string().url(),
      rating: z.object({ value: z.string(), count: z.number().int() })
    }),

    nav: z.array(link),

    hero: z.object({
      label: z.string(),
      title: z.string().max(70),
      text: z.string().max(220),
      primary: link,
      facts: z.array(z.object({ value: z.string(), label: z.string() })).max(3)
    }),

    services: z.object({
      label: z.string(),
      title: z.string(),
      lead: z.string(),
      more: z.string(),
      items: z.array(z.object({ icon, title: z.string(), text: z.string().max(200), page: reference('servizi') })).length(6)
    }),

    // Shared texts of the service pages (/tetti-e-facciate/ …); each page's own text is in src/content/servizi/
    servicePage: z.object({
      crumbs: z.object({ home: z.string(), services: z.string() }),
      includesLabel: z.string(),
      quote: z.object({
        label: z.string(),
        title: z.string(),
        features: z.array(z.object({ icon, title: z.string(), text: z.string().max(200) })).length(3)
      }),
      faqLabel: z.string(),
      others: z.object({ label: z.string(), title: z.string() })
    }),

    steps: z.object({
      label: z.string(),
      title: z.string(),
      lead: z.string(),
      points: z.array(z.string()).max(4),
      work: z.array(z.object({ icon, label: z.string() })).min(3),
      when: z.array(z.string()).min(2)
    }),

    reviews: z.object({
      label: z.string(),
      text: z.string(),
      cta: z.string(),
      panelTitle: z.string(),
      panelText: z.string(),
      panelCta: z.string()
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
      items: z.array(faqItem).min(3).max(8)
    }),

    contact: z.object({ label: z.string(), title: z.string(), lead: z.string() }),

    footer: z.object({ about: z.string().max(220) })
  })
});

// One file per service page: the file name is the address (tetti-e-facciate.json → /tetti-e-facciate/)
const servizi = defineCollection({
  type: 'data',
  schema: z.object({
    title: z.string().max(60),
    description: z.string().min(120).max(160),
    serviceType: z.string(),
    // which choice of the "sopralluogo in 3 passi" starts selected
    work: icon,
    label: z.string(),
    h1: z.string().max(70),
    intro: z.string().max(240),
    includesTitle: z.string(),
    includes: z.array(z.string()).min(4).max(8),
    faqTitle: z.string(),
    faq: z.array(faqItem).min(3).max(4)
  })
});

export const collections = { site, servizi };
