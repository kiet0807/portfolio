/**
 * Writes server/knowledge.js: the website's content as plain text, one string per language.
 * That text is everything the chat bot ("Ask Kai", api/chat.js -> server/chat.js) is allowed to
 * talk about, so it is built from the same data the page renders:
 *   - src/data/portfolioData.ts   PORTFOLIO_DATA.en / .vi
 *   - src/content/articles.ts     ARTICLES (for the article titles, dates and addresses)
 *
 *   npm run knowledge        (also runs first in `npm run build`)
 *
 * It reads nothing from private/ and never includes a phone number.
 * server/knowledge.js is committed: the chat function is deployed with it.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { SITE_URL, fromRoot, loadModules } from './lib.mjs';

const TIME_ZONE = 'Asia/Ho_Chi_Minh';

/** Everything on the page, as plain text in one language. Headings are for the model, not for people. */
function knowledgeFor(data, articles, lang) {
  const { hero, about, works, lab, contact } = data;
  const ai = about.aiWorkflow;
  const absolute = (href) => (href.startsWith('/') ? `${SITE_URL}${href}` : href);
  const articleUrl = (slug) => `${SITE_URL}/${lang}/writing/${slug}`;
  const sentence = (text) => (/[.!?…]$/.test(text) ? text : `${text}.`);

  const availability = [hero.availability, ...(contact.availabilityDetails ?? []).map((row) => `${row.label}: ${row.value}`)];

  return [
    `Name: ${hero.name}`,
    `Title: ${hero.title}${hero.badge ? ` (${hero.badge})` : ''}`,
    `Location: ${hero.location} (time zone ${TIME_ZONE})`,
    `In one sentence: ${hero.tagline}`,
    `Focus: ${(hero.focusPhrases ?? []).join(', ')}`,
    `Availability: ${availability.map(sentence).join(' ')}`,
    `Email: ${contact.email}`,
    `Profiles: ${(contact.socials ?? []).map((social) => `${social.label} ${social.href}`).join(', ')}`,
    `Website: ${SITE_URL}/${lang}`,
    'CV: a PDF can be downloaded at the top of this website and from its Contact section.',
    '',
    'ABOUT',
    ...about.paragraphs,
    '',
    'HOW THEY WORK',
    ...(about.principles ?? []).map((item) => `- ${item.title}: ${item.description}`),
    '',
    'HOW THEY WORK WITH AI',
    `${ai.heading}. ${ai.intro}`,
    ...(ai.steps ?? []).map((step, i) => `${i + 1}. ${step.title}: ${step.description}`),
    ...(ai.metrics ?? []).map((metric) => `- ${metric.value} ${metric.label}`),
    ...((ai.toolkit ?? []).length > 0 ? [`- ${ai.toolkitLabel}: ${ai.toolkit.join(', ')}`] : []),
    ...((ai.guardrails ?? []).length > 0 ? [`- ${ai.guardrailsLabel}: ${ai.guardrails.join('; ')}`] : []),
    '',
    ...((hero.stats ?? []).length > 0
      ? [
          'HEADLINE NUMBERS',
          ...hero.stats.map((stat) => `- ${stat.value} ${stat.label} (${stat.context})`),
          '',
        ]
      : []),
    'SKILLS, WITH YEARS OF USE WHERE KNOWN',
    ...lab.categories.map(
      (group) =>
        `- ${group.label}: ${group.items.map((skill) => (skill.years ? `${skill.name} (${skill.years})` : skill.name)).join(', ')}`,
    ),
    (lab.exploring ?? []).length > 0 ? `- Learning now: ${lab.exploring.join(', ')}` : '',
    '',
    'EXPERIENCE, NEWEST FIRST',
    ...about.experience.flatMap((job) => [
      `${job.period}: ${job.role} at ${job.company}. ${job.context}`,
      ...job.highlights.map((line) => `- ${line}`),
      ...(job.impact ? [`- ${job.impact}`] : []),
      `- Stack: ${job.stack.join(', ')}`,
    ]),
    '',
    ...((lab.testimonials ?? []).length > 0
      ? [
          'FEEDBACK FROM COLLEAGUES (SUMMARIZED, NOT VERBATIM QUOTES)',
          ...lab.testimonials.map((item) => `- ${item.author}, ${item.context}: ${item.quote}`),
          '',
        ]
      : []),
    'EDUCATION AND RECOGNITION',
    ...about.credentials.map((item) => `- ${item.period}: ${item.title}, ${item.organization}`),
    '',
    'FEATURED PROJECTS',
    ...works.featured.flatMap((project) => [
      `${project.name} (${project.year}, ${project.category}). Role: ${project.role}. ${project.description}`,
      ...((project.metrics ?? []).length > 0
        ? [`- ${project.metrics.map((metric) => `${metric.value} ${metric.label}`).join('; ')}`]
        : []),
      `- Tech: ${project.stack.join(', ')}`,
      ...(project.visibilityNote ? [`- ${project.visibilityNote}`] : []),
      ...(project.links ?? []).map((link) => `- ${link.label}: ${absolute(link.href)}`),
    ]),
    '',
    ...(articles.length > 0
      ? [
          'ARTICLES WRITTEN BY THEM, ON THIS WEBSITE',
          ...articles.map(
            (article) =>
              `- ${article.date}: "${article.title[lang]}", ${articleUrl(article.slug)}. ${article.summary[lang]}`,
          ),
          '',
        ]
      : []),
    'OTHER WORK',
    ...works.archive.map(
      (item) =>
        `- ${item.name} (${item.year}): ${item.description} Tech: ${item.stack.join(', ')}.${item.href ? ` ${item.href}` : ''}`,
    ),
  ]
    .filter((line, i, all) => !(line === '' && all[i - 1] === ''))
    .join('\n');
}

const [{ PORTFOLIO_DATA }, { ARTICLES }] = await loadModules('/src/data/portfolioData.ts', '/src/content/articles.ts');

// The owner's name is set in full (with the accents) on the Vietnamese page.
const fullName = PORTFOLIO_DATA.vi.hero.name;
const owner = {
  name: fullName,
  givenName: fullName.split(/\s+/)[0],
  email: PORTFOLIO_DATA.en.contact.email,
};

const source = [
  '// Generated by scripts/generate-knowledge.mjs from src/data/portfolioData.ts. Do not edit by hand.',
  '// Commit this file: the chat function (api/chat.js) is deployed with it.',
  `export const OWNER = ${JSON.stringify(owner, null, 2)};`,
  '',
  `export const KNOWLEDGE = ${JSON.stringify(
    {
      en: knowledgeFor(PORTFOLIO_DATA.en, ARTICLES, 'en'),
      vi: knowledgeFor(PORTFOLIO_DATA.vi, ARTICLES, 'vi'),
    },
    null,
    2,
  )};`,
  '',
].join('\n');

await mkdir(fromRoot('server'), { recursive: true });
await writeFile(fromRoot('server/knowledge.js'), source);
console.log(`server/knowledge.js written (${(source.length / 1024).toFixed(1)} KB).`);
