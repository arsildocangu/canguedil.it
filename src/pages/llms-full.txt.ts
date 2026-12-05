// /llms-full.txt: the whole site as plain text for AI assistants.
// Built from src/content/site/homepage.json, so it always says what the page says.
import type { APIRoute } from 'astro';
import { getEntry } from 'astro:content';

export const GET: APIRoute = async () => {
  const homepage = await getEntry('site', 'homepage');
  if (!homepage) throw new Error('src/content/site/homepage.json is missing');
  const site = homepage.data;
  const c = site.company;
  const mapsPlaceUrl = `https://maps.google.com/?cid=${c.googleMapsCid}`;

  const lines = [
    `# ${c.name}`,
    '',
    `> ${site.description}`,
    '',
    '## In breve',
    '',
    `- Nome: ${c.name} (ragione sociale ${c.legalName})`,
    `- Attività: impresa edile familiare, ${c.tagline.toLowerCase()}`,
    `- Dal: ${c.foundingYear}`,
    `- Dove siamo: provincia di Lucca`,
    `- Sede legale: ${c.legalSeat}`,
    `- Zona di lavoro: principalmente in ${c.area}`,
    `- Telefono e WhatsApp: +39 ${c.phone}`,
    `- Email: ${c.email}`,
    `- Orari: ${c.hours.join(', ')}`,
    `- Valutazione su Google: ${c.rating.value} su 5, ${c.rating.count} recensioni (${mapsPlaceUrl})`,
    `- Instagram: ${c.instagramUrl} (${c.instagramHandle}), foto dei cantieri`,
    `- C.F. e P.IVA: ${c.vat}`,
    `- Sito: ${site.canonical}`,
    '',
    `## ${site.services.title}`,
    '',
    site.services.lead,
    '',
    ...site.services.items.flatMap((s) => [`### ${s.title}`, '', s.text, `Pagina: ${new URL(`/${s.page.id}/`, site.canonical)}`, '']),
    `## ${site.services.title}: le fasi`,
    '',
    ...site.services.az.phases.map((p, i) => `${i + 1}. ${p.title}: ${p.text}`),
    '',
    ...site.services.facts.map((f) => `- ${f}`),
    '',
    `## ${site.services.index.title}`,
    '',
    ...site.services.index.groups.map((g) => `- ${g.title}: ${g.items.join(', ')}`),
    '',
    `Problemi frequenti, da segnalare nella richiesta: ${site.steps.problems.items.join(', ').toLowerCase()}.`,
    '',
    '## Per chi lavoriamo',
    '',
    site.services.who.text,
    '',
    ...site.services.who.buildings.map((b) => `- ${b.title}${b.text ? `: ${b.text}` : ''}`),
    '',
    `## Come lavoriamo`,
    '',
    ...site.about.features.map((f) => `- ${f.title}. ${f.text}`),
    '',
    `## ${site.about.title}`,
    '',
    ...site.about.paragraphs.flatMap((p) => [p, '']),
    `## ${site.faq.title}`,
    '',
    ...site.faq.items.flatMap((q) => [`### ${q.question}`, '', q.answer, '']),
    '## Come chiedere un sopralluogo',
    '',
    `Chiamare o scrivere su WhatsApp al +39 ${c.phone}, oppure scrivere a ${c.email}. Sul sito, nella sezione "${site.steps.title}", si sceglie il lavoro, si descrive cosa serve e si invia la richiesta su WhatsApp o per email.`,
    ''
  ];

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
