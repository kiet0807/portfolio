/**
 * The CV as a standalone HTML document, laid out for A4 paper: a dark header band with the
 * name and the contact details, then one column of numbered sections. Page 1 is the person
 * and the experience, page 2 the projects, the AI workflow, the skills and the education.
 * It is built from PORTFOLIO_DATA (src/data/portfolioData.ts), so the CV says what the
 * website says, but it does not share the website's layout: a CV is read on one or two
 * sheets, top to bottom, and it carries few numbers (no headline stats, no project metrics).
 *
 * Used by scripts/cv.mjs, which prints it to PDF.
 */

/** The site's fonts (see index.html): Be Vietnam Pro for text, Space Grotesk for headings. */
export const FONT_STYLESHEET =
  'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap';

/** Headings that exist only on the CV. */
const LABELS = {
  en: {
    summary: 'Summary',
    experience: 'Experience',
    projects: 'Selected projects',
    more: 'More work',
    ai: 'How I work with AI',
    skills: 'Skills',
    education: 'Education and recognition',
    exploring: 'Learning now',
    role: 'Role',
  },
  vi: {
    summary: 'Tóm tắt',
    experience: 'Kinh nghiệm',
    projects: 'Dự án tiêu biểu',
    more: 'Các dự án khác',
    ai: 'Cách tôi làm việc với AI',
    skills: 'Kỹ năng',
    education: 'Học vấn và ghi nhận',
    exploring: 'Đang tìm hiểu',
    role: 'Vai trò',
  },
};

const ICONS = {
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone:
    '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  github:
    '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  spark: '<path d="M12 3l2.1 6.4L20.5 11.5l-6.4 2.1L12 20l-2.1-6.4L3.5 11.5l6.4-2.1z"/>',
};
const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const bare = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

/** The first sentence of a text (a one-line summary for the smaller projects). */
const firstSentence = (text) => {
  const match = text.match(/^.+?[.!?…](?=\s|$)/u);
  return match ? match[0] : text;
};

/** The first `count` sentences: the CV keeps project cards short, the site has the rest. */
const leadSentences = (text, count) => {
  const sentences = text.match(/[^.!?…]+[.!?…]+(?=\s|$)/gu);
  return sentences ? sentences.slice(0, count).join('').trim() : text;
};

/**
 * Featured on the site, but one line under "More work" on the CV: page 2 has room for six
 * project cards, and a seventh would push the CV to a third sheet. The line is written for
 * the CV, because the first sentence on the site leaves out the sample lessons.
 */
const LINE_ONLY = {
  'teacher-site': {
    en: 'A website of their own for one teacher, with sample lessons that AI drafts from the textbooks.',
    vi: 'Trang web riêng cho từng giáo viên, có sẵn bài mẫu do AI soạn theo SGK.',
  },
};

const STYLES = /* css */ `
@page { size: A4; margin: 10mm 0 10mm; }
/* The header band runs to the top edge of the first sheet. */
@page :first { margin-top: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --ink: #0b1f3a; --muted: #4b5a70; --line: rgb(11 31 58 / 0.16);
  --primary: #2563eb; --link: #0369a1; --ai: #6d28d9; --gutter: 13mm;
}
/* Everything is sized in rem; cv.mjs lowers --cv-size until the CV fits on two sheets. */
html { font-size: var(--cv-size, 9pt); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: 'Be Vietnam Pro', Arial, sans-serif; color: var(--ink); line-height: 1.38; background: #fff; }
a { color: inherit; text-decoration: none; }
ul, ol { list-style: none; }
.icon { width: 1.05em; height: 1.05em; flex: none; }
.nb { white-space: nowrap; }
.mono { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; }
h1, h2, h3, .display { font-family: 'Space Grotesk', 'Be Vietnam Pro', Arial, sans-serif; }

/* ------------------------------- header band ------------------------------- */
.band {
  color: #e6edf5; padding: 7.5mm var(--gutter) 6.5mm;
  background:
    radial-gradient(60% 120% at 88% 0%, rgb(37 99 235 / 0.55), transparent 70%),
    radial-gradient(40% 90% at 0% 100%, rgb(34 211 238 / 0.2), transparent 70%),
    linear-gradient(to right, rgb(96 165 250 / 0.07) 1px, transparent 1px) 0 0 / 9mm 9mm,
    linear-gradient(to bottom, rgb(96 165 250 / 0.07) 1px, transparent 1px) 0 0 / 9mm 9mm,
    linear-gradient(150deg, #0b1f3a, #0a0f1a 75%);
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 7mm; align-items: center;
}
.avatar { width: 24mm; height: 24mm; border-radius: 5.5mm; border: 0.3mm solid rgb(165 243 252 / 0.5); object-fit: cover; display: block; }
.band h1 { font-size: 3.2rem; font-weight: 500; letter-spacing: -0.02em; line-height: 1.05; }
.band h1 em { font-style: normal; font-weight: 700; color: #67e8f9; }
.role { margin-top: 2mm; font-size: 1.3rem; font-weight: 500; display: flex; align-items: center; gap: 3mm; flex-wrap: wrap; }
.pill {
  display: inline-flex; align-items: center; gap: 1.2mm; padding: 0.7mm 2.6mm; border-radius: 99mm;
  font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 500;
  color: #c4b5fd; border: 0.25mm solid rgb(167 139 250 / 0.6); background: rgb(167 139 250 / 0.12);
}
.tagline { margin-top: 2.2mm; font-size: 0.98rem; color: #a3b1c2; max-width: 32em; }
.contact { font-size: 0.88rem; display: grid; row-gap: 1.6mm; }
/* Five or more lines (the private copy with a phone number) must not make the band taller. */
.contact.dense { row-gap: 0.9mm; }
.contact li { display: flex; align-items: center; gap: 2mm; white-space: nowrap; }
.contact .icon { color: #67e8f9; }

/* --------------------------------- sections -------------------------------- */
main { padding: 0 var(--gutter); }
section { margin-top: 3.8mm; }
/*
 * Nothing that carries text is positioned: positioned boxes are painted last, which would
 * put their text out of reading order for whatever extracts it from the PDF (applicant
 * tracking systems, copy and paste). The rule under a heading is two backgrounds instead.
 */
h2 {
  display: flex; align-items: baseline; gap: 2.5mm; margin-bottom: 2.6mm; padding-bottom: 1.6mm;
  font-size: 1.2rem; font-weight: 700; letter-spacing: -0.01em; break-after: avoid;
  background:
    linear-gradient(90deg, var(--primary), #22d3ee) left bottom / 15mm 0.7mm no-repeat,
    linear-gradient(var(--line), var(--line)) left bottom 0.2mm / 100% 0.25mm no-repeat;
}
h2 .mono { font-size: 0.72rem; font-weight: 400; color: var(--link); letter-spacing: 0.08em; }
h3 { font-size: 1.05rem; font-weight: 700; break-after: avoid; }
.label { font-size: 0.68rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }

.summary p + p { margin-top: 1.6mm; }

/* Experience: dates in a rail on the left, like a timeline. A role is never split between two sheets. */
.job { display: grid; grid-template-columns: 25mm minmax(0, 1fr); column-gap: 4mm; break-inside: avoid; }
.job + .job { margin-top: 3mm; }
/* Page 1 is the person and their experience, page 2 the rest. The print loop shrinks the text until this holds. */
.experience { break-after: page; }
.when { font-size: 0.78rem; color: var(--link); padding-top: 0.5mm; }
.company { font-weight: 500; }
.context { font-size: 0.86rem; color: var(--muted); margin-top: 0.4mm; }
.bullets { margin-top: 1mm; list-style: disc; padding-left: 3.6mm; }
.bullets li { padding-left: 0.4mm; }
.bullets li::marker { color: var(--link); }
.bullets li + li { margin-top: 0.3mm; }
.stack { margin-top: 1mm; font-size: 0.74rem; color: var(--muted); }

.projects { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3.4mm; }
.card { border: 0.25mm solid var(--line); border-radius: 3mm; padding: 2.8mm 3.4mm; break-inside: avoid; display: flex; flex-direction: column; }
.card .top { display: flex; justify-content: space-between; gap: 2mm; color: var(--link); }
.card h3 { margin-top: 0.8mm; }
.card .who { font-size: 0.82rem; color: var(--muted); }
.card .what { margin-top: 1.3mm; font-size: 0.86rem; }
.card .stack { border-top: 0.25mm solid var(--line); padding-top: 1.4mm; margin-top: auto; }
.card .what + .stack { margin-top: 2mm; }
.card .link { margin-top: 1mm; font-size: 0.74rem; color: var(--link); }

.more { margin-top: 3.2mm; break-inside: avoid; }
.more .label { margin-bottom: 1.2mm; }
.more ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 6mm; row-gap: 1mm; }
.more li { font-size: 0.82rem; color: var(--muted); }
.more b { color: var(--ink); font-weight: 600; }

.ai-panel { border: 0.25mm solid rgb(109 40 217 / 0.35); border-radius: 3mm; padding: 3mm 3.6mm; background: linear-gradient(120deg, rgb(109 40 217 / 0.07), rgb(37 99 235 / 0.04)); break-inside: avoid; }
.ai-panel h3 { font-size: 1.12rem; font-weight: 500; }
.ai-panel .lead { margin-top: 1mm; font-size: 0.86rem; color: var(--muted); }
.steps { margin-top: 2.2mm; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3mm; }
.steps .n { font-size: 0.7rem; color: var(--ai); margin-right: 1.2mm; }
.steps b { font-family: 'Space Grotesk', 'Be Vietnam Pro', Arial, sans-serif; }
.steps p { font-size: 0.8rem; color: var(--muted); line-height: 1.34; }
.toolkit { margin-top: 2.2mm; padding-top: 1.9mm; border-top: 0.25mm solid rgb(109 40 217 / 0.2); font-size: 0.82rem; }
.toolkit .label { color: var(--ai); margin-right: 1.5mm; }

.split { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); column-gap: 8mm; }
/* Skills: one row per group. */
.group { font-size: 0.92rem; display: grid; grid-template-columns: 27mm minmax(0, 1fr); column-gap: 2mm; break-inside: avoid; }
.group + .group { margin-top: 1.1mm; }
.group .label { padding-top: 0.45mm; }
.group span { white-space: nowrap; }
.creds li { display: grid; grid-template-columns: 18mm minmax(0, 1fr); column-gap: 2mm; break-inside: avoid; }
.creds li + li { margin-top: 1.4mm; }
.creds .when { padding-top: 0.3mm; }
.creds b { font-weight: 600; }
.creds span { display: block; font-size: 0.82rem; color: var(--muted); }
.explore { margin-top: 2.4mm; padding-top: 2mm; border-top: 0.25mm solid var(--line); break-inside: avoid; }
.explore span { white-space: nowrap; }
`;

/**
 * @param {object} options
 * @param {import('../src/data/portfolioData').PortfolioLocaleData} options.data   PORTFOLIO_DATA[lang]
 * @param {'en' | 'vi'} options.lang
 * @param {string} options.avatarUrl
 * @param {string | null} options.siteUrl   public address of the portfolio in this language
 * @param {string | null} options.phone     only the private copy (`npm run cv:private`) has one
 */
export function renderCv({ data, lang, avatarUrl, siteUrl, phone = null }) {
  const labels = LABELS[lang];
  const { hero, about, works, lab, contact } = data;
  // Hyphenated compounds ("e-commerce", "AI-first") stay on one line: a break after the
  // hyphen looks like a typo, and text extraction then glues the two halves together.
  const say = (value) => esc(value).replace(/[\p{L}\d]+(?:-[\p{L}\d]+)+/gu, '<span class="nb">$&</span>');
  let counter = 0;
  const heading = (title) => {
    counter += 1;
    return `<h2><span class="mono">${String(counter).padStart(2, '0')}</span>${esc(title)}</h2>`;
  };

  // The given name (the first word) is set in the accent colour.
  const [givenName, ...rest] = hero.name.split(/\s+/);
  const name = `<em>${esc(givenName)}</em>${rest.length > 0 ? ` ${esc(rest.join(' '))}` : ''}`;

  const socialIcon = (social) => {
    const key = social.label.toLowerCase();
    return key in ICONS ? key : 'globe';
  };
  const contacts = [
    `<li>${icon('mail')}<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>`,
    phone
      ? `<li>${icon('phone')}<a href="tel:${esc(phone.replace(/[^+\d]/g, ''))}">${esc(phone)}</a></li>`
      : '',
    ...(contact.socials ?? []).map(
      (social) => `<li>${icon(socialIcon(social))}<a href="${esc(social.href)}">${esc(social.handle)}</a></li>`,
    ),
    siteUrl ? `<li>${icon('globe')}<a href="${esc(siteUrl)}">${esc(bare(siteUrl))}</a></li>` : '',
    `<li>${icon('pin')}${say(hero.location)}</li>`,
  ].filter(Boolean);

  // The first paragraph of the About section: who he is and where he has worked. The next ones
  // repeat the experience and the AI workflow, which have their own blocks.
  const summary = about.paragraphs
    .slice(0, 1)
    .map((paragraph) => `<p>${say(paragraph)}</p>`)
    .join('');

  const jobs = about.experience
    .map(
      (job) => `
      <article class="job">
        <p class="when mono">${esc(job.period)}</p>
        <div>
          <h3>${say(job.role)} <span class="company">· ${esc(job.company)}</span></h3>
          <p class="context">${say(job.context)}</p>
          <ul class="bullets">${job.highlights.map((line) => `<li>${say(line)}</li>`).join('')}</ul>
          <p class="stack mono">${job.stack.map(esc).join(' · ')}</p>
        </div>
      </article>`,
    )
    .join('');

  const primaryLink = (project) =>
    (project.links ?? []).find((link) => link.kind === 'product') ??
    (project.links ?? []).find((link) => link.kind === 'demo') ??
    (project.links ?? []).find((link) => link.kind === 'github');
  const cards = works.featured
    .filter((project) => !(project.id in LINE_ONLY))
    .map((project) => {
      const link = primaryLink(project);
      const title = esc(project.name);
      return `
      <article class="card">
        <p class="top label mono"><span>${say(project.category)}</span><span>${esc(project.year)}</span></p>
        <h3>${link ? `<a href="${esc(link.href)}">${title}</a>` : title}</h3>
        <p class="who">${esc(labels.role)}: ${say(project.role)}</p>
        <p class="what">${say(leadSentences(project.description, 1))}</p>
        ${link ? `<p class="link mono"><a href="${esc(link.href)}">${esc(bare(link.href))}</a></p>` : ''}
        <p class="stack mono">${project.stack.map(esc).join(' · ')}</p>
      </article>`;
    })
    .join('');

  const moreLine = ({ name, year, href }, text) =>
    `<li><b>${href ? `<a href="${esc(href)}">${esc(name)}</a>` : esc(name)}</b> (${esc(year)}): ${say(text)}</li>`;
  // On the CV, "more work" lists only public side products: company work is already in the
  // experience bullets above.
  const archive = [
    ...works.featured
      .filter((project) => project.id in LINE_ONLY)
      .map((project) =>
        moreLine({ ...project, href: primaryLink(project)?.href }, LINE_ONLY[project.id][lang]),
      ),
    ...works.archive
      .filter((item) => item.href && !/^(gbst|pavn|onflow|diamond)/.test(item.id))
      .map((item) => moreLine(item, firstSentence(item.description))),
  ].join('');

  const ai = about.aiWorkflow;
  const aiPanel = `
    <div class="ai-panel">
      <h3>${say(ai.heading)}</h3>
      <p class="lead">${say(ai.intro)}</p>
      <ol class="steps">${(ai.steps ?? [])
        .map(
          (step) =>
            `<li><span class="n mono">${esc(step.index)}</span><b>${say(step.title)}</b></li>`,
        )
        .join('')}</ol>
      ${
        (ai.toolkit ?? []).length > 0
          ? `<p class="toolkit"><span class="label mono">${esc(ai.toolkitLabel)}</span>${ai.toolkit.map(esc).join(' · ')}</p>`
          : ''
      }
    </div>`;

  // Skill names only: how long each has been used is on the website, not on the CV.
  const skillGroups = lab.categories
    .map(
      (group) =>
        `<div class="group"><p class="label mono">${say(group.label)}</p><p>${group.items
          .map((skill, i, all) => `<span>${esc(skill.name)}${i < all.length - 1 ? ',' : ''}</span>`)
          .join(' ')}</p></div>`,
    )
    .join('');

  const exploring =
    (lab.exploring ?? []).length > 0
      ? `<div class="explore"><p class="label mono">${esc(labels.exploring)}</p><p>${lab.exploring
          .map((item, i, all) => `<span>${esc(item)}${i < all.length - 1 ? ',' : ''}</span>`)
          .join(' ')}</p></div>`
      : '';

  const credentials = about.credentials
    .map(
      (item) =>
        `<li><p class="when mono">${esc(item.period)}</p><p><b>${say(item.title)}</b><span>${say(item.organization)}</span></p></li>`,
    )
    .join('');

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${esc(hero.name)} · ${esc(hero.title)} · CV</title>
<meta name="author" content="${esc(hero.name)}">
<link rel="stylesheet" href="${FONT_STYLESHEET}">
<style>
${STYLES}
</style>
</head>
<body>
<header class="band">
  <img class="avatar" src="${esc(avatarUrl)}" alt="">
  <div>
    <h1>${name}</h1>
    <p class="role display">${say(hero.title)}${hero.badge ? `<span class="pill mono">${icon('spark')}${say(hero.badge)}</span>` : ''}</p>
    <p class="tagline">${say(hero.tagline)}</p>
  </div>
  <ul class="contact${contacts.length > 4 ? ' dense' : ''}">${contacts.join('')}</ul>
</header>
<main>
  <section class="summary">${heading(labels.summary)}${summary}</section>
  <section class="experience">${heading(labels.experience)}${jobs}</section>
  <section>${heading(labels.projects)}<div class="projects">${cards}</div>${archive ? `<div class="more"><p class="label mono">${esc(labels.more)}</p><ul>${archive}</ul></div>` : ''}</section>
  <section>${heading(labels.ai)}${aiPanel}</section>
  <div class="split">
    <section>${heading(labels.skills)}${skillGroups}</section>
    <section>${heading(labels.education)}<ul class="creds">${credentials}</ul>${exploring}</section>
  </div>
</main>
</body>
</html>`;
}
