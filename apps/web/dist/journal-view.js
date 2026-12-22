import {renderDocument, documentText, escapeHtml as esc} from './editorial-document.js';
import {journalTopics, journalArticle, journalTopic, journalListing} from './journal-data.js';
import {sources} from './data/content.js';

const topicName = slug => journalTopic(slug)?.name || slug;
const articleUrl = article => '/blog/' + article.slug;
const dateFormat = new Intl.DateTimeFormat('es-CO', {dateStyle:'long', timeZone:'America/Bogota'});
const symbols = {
  menu: '<path d="M2 5.5h20M2 12h20M2 18.5h15"/>',
  search: '<circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6"/>',
  arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  share: '<path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>',
  link: '<path d="m9 15 6-6m-4-3 2-2a5 5 0 0 1 7 7l-2 2m-5 5-2 2a5 5 0 0 1-7-7l2-2"/>',
  star: '<path fill="currentColor" stroke="none" d="M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0Z"/>'
};
const icon = name => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`;
const readingTime = article => `<span class="j-time">${icon('clock')}${Number(article.readingMinutes) || 1} min de lectura</span>`;
const scienceBadge = '<span class="j-science-badge">Ciencia del bienestar</span>';
const wordmark = `<a class="j-wordmark" href="/blog" aria-label="MOKSHA / JOURNAL"><img src="/assets/moksha-imagotipov2.lossless.webp" alt="Moksha" width="1565" height="326"><span>Journal</span></a>`;

function visual(article, priority = false) {
  if (!article.image) return `<div class="j-art" aria-hidden="true">${icon('star')}</div>`;
  return `<img src="${esc(article.image)}" alt="${esc(article.imageAlt)}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}

function topics(active) {
  const items = journalListing();
  const links = journalTopics.filter(topic => items.some(a => a.topic === topic.slug))
    .map(topic => ['/blog/temas/' + topic.slug, topic.name]);
  if (items.some(a => a.science)) links.push(['/blog/ciencia','Ciencia']);
  return [['/blog','Portada'], ...links].map(([href,label]) =>
    `<a href="${href}"${href === active ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('');
}

function shell(body, active = '') {
  const links = topics(active);
  return `<div class="j-shell">
    <header class="j-header">
      <div class="j-width j-masthead">
        <details class="j-menu">
          <summary aria-label="Menú del Journal">${icon('menu')}<span>Menú</span></summary>
          <nav aria-label="Menú del Journal">${links}<a href="/">Volver a Moksha ↗</a></nav>
        </details>
        ${wordmark}
        <details class="j-search">
          <summary aria-label="Buscar artículos"><span>Buscar</span>${icon('search')}</summary>
          <form action="/blog#lecturas" role="search">
            <input type="search" name="query" aria-label="Buscar artículos" placeholder="Buscar en el Journal…" required>
            <button aria-label="Buscar">${icon('arrow')}</button>
          </form>
        </details>
      </div>
      ${active ? `<nav class="j-topics" id="temas" aria-label="Temas del Journal">${links}</nav>` : ''}</header>
    <div class="j-width">${body}</div>
    <footer class="j-footer"><div class="j-width">${wordmark}
      <nav aria-label="Enlaces de Moksha"><a href="/">Moksha Universal ↗</a><a href="/metodologia">Metodología</a><a href="/privacidad">Privacidad</a></nav>
    </div></footer>
  </div>`;
}

function card(article, level = 3, hidden = false) {
  return `<article ${hidden ? 'hidden' : ''} class="j-card" data-format="${esc(article.format)}" data-keywords="${esc([article.author.name, topicName(article.topic), ...(Array.isArray(article.tags) ? article.tags : [])].join(' '))}">
    <a href="${articleUrl(article)}">
      <div class="j-picture">${visual(article)}</div>
      <div class="j-label">${article.science ? scienceBadge : esc(topicName(article.topic))}</div>
      <h${level}>${esc(article.title)}</h${level}>
      ${article.summary ? `<p>${esc(article.summary)}</p>` : ''}
      <div class="j-meta">${esc(article.format)} <span>·</span> ${readingTime(article)}</div>
    </a>
  </article>`;
}

function feature(article) {
  return `<section class="j-top-grid" aria-label="En portada">
    <a href="${articleUrl(article)}" class="j-picture" tabindex="-1" aria-hidden="true">${visual(article,true)}</a>
    <div class="j-lead">
      <div class="j-label">${esc(topicName(article.topic))}</div>
      <h1><a href="${articleUrl(article)}">${esc(article.title)}</a></h1>
      ${article.summary ? `<p>${esc(article.summary)}</p>` : ''}
      <div class="j-actions">
        <a class="j-button" href="${articleUrl(article)}">Leer artículo ${icon('arrow')}</a>
        ${readingTime(article)}
      </div>
    </div>
  </section>`;
}

function journalHome(items) {
  const [lead] = items;
  const formats = [...new Set(items.map(a => a.format))];
  return shell(`${feature(lead)}
    <section class="j-archive" id="lecturas" ${items.length === 1 ? 'hidden' : ''}>
      <div class="j-section-head">
        <h2>${icon('star')}<span data-journal-heading>Últimas lecturas</span></h2>
        <form data-journal-filters role="search">
          <label>${icon('search')}<input type="search" aria-label="Filtrar lecturas" name="query" placeholder="Buscar lecturas"></label>
          <select aria-label="Filtrar por formato" name="format"><option value="">Todos los formatos</option>
            ${formats.map(f => `<option>${esc(f)}</option>`).join('')}
          </select>
        </form>
      </div>
      <p role="status" data-journal-count></p>
      <div class="j-grid" data-journal-results>${items.map((a,i) => card(a,3,i === 0)).join('')}</div>
    </section>
    ${lead.demo ? `<aside class="j-sample"><span>Borradores para revisión</span>
      <a href="${articleUrl(lead)}">Empieza aquí</a>
      <a id="perspectivas" href="/blog/ciencia">Para profundizar</a>
      <span>Suscripción próximamente</span></aside>` : ''}`, '/blog');
}

function journalArchive(items, title, description, path) {
  return shell(`<section class="j-archive">
    <div class="j-heading"><h1>${esc(title)}</h1><p>${esc(description)}</p></div>
    ${items.length ? `<div class="j-grid">${items.map(a => card(a,2)).join('')}</div>` : '<p>Aún no hay lecturas publicadas en esta sección.</p>'}
    <a class="j-back" href="/blog">← Volver al Journal</a>
  </section>`, path);
}

function outline(article) {
  if (!article.document) return article.sections.map(([title], i) => ({title, id:'seccion-' + (i+1)}));
  const headings = [];
  function visit(node) {
    if (node.type === 'heading') headings.push({
      title:(node.content || []).map(child => child.text || ' ').join('').trim(), id:'seccion-' + (headings.length + 1), level:node.attrs.level
    });
    node.content?.forEach(visit);
  }
  visit(article.document);
  return headings.filter(h => h.title && h.level === 2);
}

function indexLinks(sections) {
  if (!sections.length) return '';
  return `<details class="j-index" open><summary>En este artículo</summary>
    <nav aria-label="Índice del artículo">
    ${sections.map(s => `<a href="#${s.id}">${esc(s.title)}</a>`).join('')}
  </nav></details>`;
}

function recommendations(article) {
  const others = journalListing().filter(a => a.slug !== article.slug);
  const related = others.sort((a,b) => Number(b.topic === article.topic) - Number(a.topic === article.topic)).slice(0,3);
  return `<aside class="j-related">
    ${related.length ? `<h2>Sigue leyendo</h2>${related.map(a => `<a href="${articleUrl(a)}">
      <div class="j-picture">${visual(a)}</div>
      <div><span>${esc(topicName(a.topic))}</span><h3>${esc(a.title)}</h3></div></a>`).join('')}` : ''}
    <a class="j-back" href="/blog">Ver el Journal ${icon('arrow')}</a>
  </aside>`;
}

export function journalArticlePage(article) {
  const headings = outline(article);
  const references = [...(article.sourceIds || []).map(id => sources[id]).filter(Boolean), ...(article.sources || [])];
  const date = article.publishedAt && new Date(article.publishedAt);
  const author = article.author.name || 'Moksha';
  const body = article.document ? renderDocument(article.document) : article.sections.map(([title,text],i) =>
    `<h2 id="seccion-${i+1}">${esc(title)}</h2><p>${esc(text)}</p>`).join('');
  return shell(`<div class="j-progress" aria-hidden="true"></div>
    <article class="j-article">
      <div class="j-heading">
        <div class="j-label"><a href="/blog/temas/${esc(article.topic)}">${esc(topicName(article.topic))}</a>
          ${article.science ? `<a href="/blog/ciencia">${scienceBadge}</a>` : ''}</div>
        <h1>${esc(article.title)}</h1>
        ${article.summary ? `<p>${esc(article.summary)}</p>` : ''}
        <div class="j-byline">
          <span>Por <strong>${esc(author)}</strong></span>
          ${date && Number.isFinite(+date) && !article.demo ? `<time datetime="${date.toISOString()}">${dateFormat.format(date)}</time>` : ''}${readingTime(article)}
        </div>
      </div>
      <div class="j-reading-layout">
        <aside class="j-sidebar">
          ${indexLinks(headings)}
          <div class="j-share">
            <button type="button" data-journal-share>${icon('share')}Compartir</button>
            <button type="button" data-journal-copy aria-label="Copiar enlace" title="Copiar enlace">${icon('link')}</button>
            <span role="status" data-journal-copy-status></span>
          </div>
        </aside>
        <div class="j-reading">
          ${article.image ? `<figure class="j-cover"><div class="j-picture">${visual(article,true)}</div>
            ${article.imageCaption ? `<figcaption>${esc(article.imageCaption)}</figcaption>` : ''}</figure>` : ''}${body}
          ${references.length ? `<section class="j-sources"><h2>Fuentes consultadas</h2><ul>
            ${references.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></li>`).join('')}
          </ul></section>` : ''}${article.nextStep?.href ? `<a class="j-button" href="${esc(article.nextStep.href)}">${esc(article.nextStep.label)} ${icon('arrow')}</a>` : ''}
          ${article.demo ? '<p class="j-note">Borrador para revisión · Fecha de publicación pendiente</p>' : ''}
        </div>
        ${recommendations(article)}
      </div>
    </article>`);
}

export function journalPage(path) {
  const items = journalListing();
  const published = !items[0].demo;
  if (path === '/blog') return {
    title:'Blog de meditación y bienestar emocional | Moksha Journal',
    description:'Guías y reflexiones de Moksha sobre meditación, respiración consciente, bienestar emocional, filosofía y naturaleza.',
    html:journalHome(items), status:200, indexable:published, cover:items[0].image
  };
  const topic = journalTopic(path.match(/^\/blog\/temas\/([^/]+)$/)?.[1]);
  const science = path === '/blog/ciencia';
  if (topic || science) {
    const articles = items.filter(a => science ? a.science : a.topic === topic.slug);
    const title = science ? 'Ciencia del bienestar' : topic.name;
    const description = science ? 'Una lectura cuidadosa de estudios, preguntas y límites de lo que sabemos.' : topic.description;
    return {title:title+' | Moksha Journal', description, html:journalArchive(articles,title,description,path),
      status:200, indexable:published && articles.length > 0, cover:articles[0]?.image};
  }
  const article = journalArticle(path.match(/^\/blog\/([^/]+)$/)?.[1]);
  if (!article) return null;
  return {
    title:String(article.seoTitle || '').trim() || article.title + ' | Moksha Journal',
    description:String(article.seoDescription || '').trim() || article.summary || documentText(article.document).trim().slice(0,160),
    html:journalArticlePage(article), status:200, indexable:!article.demo, article, cover:article.image
  };
}

export function journalHead(path, page) {
  if (!page.indexable) return '';
  const base = 'https://mokshauniversal.com';
  const url = base + path.replace(/\/$/, '');
  const image = page.cover ? base + page.cover : undefined;
  const article = page.article;
  const schema = article ? {
    '@context':'https://schema.org', '@type':'BlogPosting', mainEntityOfPage:url, url,
    headline:article.title, description:page.description, image, inLanguage:'es-CO',
    articleSection:topicName(article.topic), datePublished:article.publishedAt || undefined,
    author:{'@type':article.author.kind === 'person' ? 'Person' : 'Organization',name:article.author.name || 'Moksha'},
    publisher:{'@type':'Organization',name:'Moksha Universal',url:base}
  } : null;
  return `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">
    <meta property="og:locale" content="es_CO">
    ${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : ''}
    ${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>` : ''}`;
}
