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
      tagline: z.string().max(70),
      subtitle: z.string().max(200),
      ctaPrimary: z.object({ label: z.string(), href: z.string() }),
      ctaSecondary: z.object({ label: z.string(), href: z.string() })
    }),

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

    services: z.object({
      title: z.string(),
      subtitle: z.string(),
      items: z.array(z.object({
        icon: z.enum(['home', 'tools', 'dungeon', 'swimming-pool', 'border-all', 'roof', 'hammer', 'hard-hat']),
        title: z.string(),
        description: z.string().max(280)
      })).length(6)
    }),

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

    footer: z.object({
      about: z.string().max(220),
      socialInstagram: z.string().url(),
      socialGoogle: z.string().url(),
      copyright: z.string()
    }),

    robots: z.string().default('index, follow, max-image-preview:large, max-snippet:-1'),
    themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),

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

    faq: z.array(z.object({
      question: z.string(),
      answer: z.string().max(400)
    })).min(3).max(8)
  })
});

export const collections = { site };
