// Builds docs/ (the web page) from README.md. Run after every README change: node scripts/build-page.mjs
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const SITE = 'https://ckgiri.github.io/awesome-dpdp/';
const REPO = 'https://github.com/ckgiri/awesome-dpdp';
const readme = readFileSync(new URL('README.md', root), 'utf8').replace(/\r\n/g, '\n');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, '').replace(/ /g, '-');
const LABELS = ['vendor', 'law firm', 'consultancy', 'draft Rules', 'PDF'];
const inline = (s) =>
  esc(s)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, url) => `<a href="${/^(https:|#)/.test(url) ? url : `${REPO}/blob/main/${url}`}">${text}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*\(([^)]+)\)\*/g, (_, list) =>
      list.split(', ').map((l) => {
        if (!LABELS.includes(l)) throw new Error(`Unknown label: ${l}`);
        return `<span class="tag">${l}</span>`;
      }).join(' '));
const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*/g, '');

const cells = (line) => line.slice(1, -1).split('|').map((c) => c.trim());
function blocks(text, links) {
  return text.trim().split(/\n{2,}/).map((block) => {
    const lines = block.split('\n');
    const h = /^### (.+)$/.exec(lines[0]);
    if (h) return `<h3 id="${slug(h[1])}">${inline(h[1])}</h3>`;
    if (lines.every((l) => l.startsWith('- '))) {
      return `<ul${links ? ' class="links"' : ''}>\n${lines.map((l) => {
        const seller = /\*\([^)]*(vendor|law firm|consultancy)/.test(l) ? ' data-seller' : '';
        return `<li${links ? seller : ''}>${inline(l.slice(2)).replace('</a> - ', '</a> <span class="note">').replace(/(<span class="note">.*)$/, '$1</span>')}</li>`;
      }).join('\n')}\n</ul>`;
    }
    if (lines[0].startsWith('|')) {
      const [head, , ...rows] = lines.map(cells);
      return `<div class="scroll"><table><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>\n${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`;
    }
    if (/^([-#|>`]|\d+\. )/.test(block)) throw new Error(`Unsupported Markdown: ${lines[0]}`);
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('\n');
}

const [top, ...rest] = readme.split(/^## /m);
const sections = rest
  .map((s) => ({ name: s.slice(0, s.indexOf('\n')), body: s.slice(s.indexOf('\n') + 1) }))
  .filter((s) => s.name !== 'Contents');
const names = sections.map((s) => s.name);
const firstList = names.indexOf('Official texts');
const lastList = names.indexOf('Who to follow');
if (firstList < 0 || lastList < 0) throw new Error('The sections "Official texts" and "Who to follow" are needed.');
const isList = (i) => i >= firstList && i <= lastList;

const checked = /\*\*Where things stand, (.+?)\*\*/.exec(top)[1];
const isoDate = new Date(`${checked} UTC`).toISOString().slice(0, 10);
const status = top.slice(top.indexOf('**Where things stand'), top.indexOf('**Labels:**')).split('\n').slice(1).join('\n');
const labels = top.slice(top.indexOf('**Labels:**'));

const faq = sections.find((s) => s.name === 'FAQ').body.trim().split(/^### /m).filter(Boolean).map((q) => ({
  q: q.slice(0, q.indexOf('\n')).trim(),
  a: q.slice(q.indexOf('\n')).trim(),
}));

const main = sections.map((s, i) => {
  const body = s.name === 'FAQ'
    ? faq.map(({ q, a }) => `<details id="${slug(q)}"><summary><h3>${inline(q)}</h3></summary>\n${blocks(a)}\n</details>`).join('\n')
    : blocks(s.body, isList(i));
  return `<section id="${slug(s.name)}"${isList(i) ? ' class="list"' : ''}>\n<h2>${inline(s.name)}</h2>\n${i === firstList ? `<details class="key"><summary>What the labels mean</summary>${blocks(labels)}</details>\n` : ''}${body}\n</section>`;
}).join('\n\n');
const count = sections.filter((_, i) => isList(i)).reduce((n, s) => n + (s.body.match(/^- /gm) || []).length, 0);

const title = "DPDP Act 2023: overview, FAQ and resources | Awesome DPDP";
const description = `India's DPDP Act 2023 and DPDP Rules 2025 explained: dates, duties, penalties and FAQ, with ${count} links to official texts, guides, court cases, courses and tools.`;
const author = { '@type': 'Person', name: 'CK Giri', url: 'https://ckgiri.com', sameAs: ['https://github.com/ckgiri'] };
const data = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'CollectionPage', name: title, description, url: SITE, inLanguage: 'en', dateModified: isoDate, author, license: 'https://creativecommons.org/publicdomain/zero/1.0/', about: { '@type': 'Legislation', name: 'Digital Personal Data Protection Act, 2023', alternateName: ['DPDP Act', 'DPDPA'], legislationJurisdiction: 'IN' } },
    { '@type': 'FAQPage', url: `${SITE}#faq`, mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) },
  ],
};

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="google-site-verification" content="Hgap0RunCbWdjA7SpwtE4XqvS23tQIcc4yBiX4QWVUs">
<link rel="canonical" href="${SITE}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Awesome DPDP">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}social-preview.png">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta property="og:image:alt" content="Awesome DPDP: laws, guides, court cases, courses and tools">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#5b2333">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="style.css">
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<header>
<div class="wrap top">
<div>
<h1>Awesome <b>DPDP</b></h1>
<p class="lead">India's Digital Personal Data Protection Act, 2023 and Rules, 2025, explained in plain English, with ${count} links to laws, guides, court cases, courses and tools.</p>
<p class="actions"><a class="button" href="#what-is-the-dpdp-act">Read the overview</a> <a href="#faq">FAQ</a> <a href="${REPO}">GitHub</a></p>
</div>
<div class="count"><strong id="days">May 2027</strong><span id="days-text">Most duties for businesses start</span></div>
</div>
</header>
<div class="wrap cols">
<nav aria-label="Contents"><details open id="toc"><summary>Contents</summary><ul>
${names.map((n) => `<li><a href="#${slug(n)}">${esc(n)}</a></li>`).join('\n')}
</ul></details></nav>
<main id="content">
<form class="search" role="search" hidden>
<label for="q">Search the ${count} links</label>
<input id="q" type="search" placeholder="For example: children, GDPR, startup" autocomplete="off">
<label class="check"><input id="free" type="checkbox"> Hide links from vendors, law firms and consultancies</label>
<p id="found" role="status"></p>
</form>
<section id="status" class="status">
<h2>Where things stand, ${esc(checked)}</h2>
${blocks(status)}
</section>

${main}
</main>
</div>
<footer><div class="wrap"><p>Made by <a href="https://ckgiri.com">CK Giri</a>. <a href="https://ckgiri.github.io/">More free tools and guides</a>. Know a good link? <a href="${REPO}/issues">Suggest it on GitHub</a>.</p></div></footer>
<script src="app.js"></script>
</body>
</html>
`;

const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
const broken = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((id) => !ids.has(id));
if (broken.length) throw new Error(`Broken links on the page: ${broken.join(', ')}`);

writeFileSync(new URL('docs/index.html', root), html);
writeFileSync(new URL('docs/sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE}</loc><lastmod>${isoDate}</lastmod></url>\n</urlset>\n`);
copyFileSync(new URL('assets/social-preview.png', root), new URL('docs/social-preview.png', root));
console.log(`docs/index.html: ${count} links, ${faq.length} questions, description ${description.length} characters`);
