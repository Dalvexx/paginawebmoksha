import {writers,writer,catalog,tagKey,tags} from './revista-meta.js';
import {renderDocument, documentText, escapeHtml as esc} from './editorial-document.js';
import {journalTopics, journalArticle, journalTopic, journalListing} from './journal-data.js';
import {sources} from './data/content.js';

const topicName = slug => journalTopic(slug)?.name || slug;
const articleUrl = article => '/revista/' + article.slug;
const dateFormat = new Intl.DateTimeFormat('es-CO', {dateStyle:'long', timeZone:'America/Bogota'});
const symbols = {
  menu: '<path d="M2 5.5h20M2 12h20M2 18.5h15"/>',
  search: '<circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6"/>',
  arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  share: '<path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>',
  link: '<path d="m9 15 6-6m-4-3 2-2a5 5 0 0 1 7 7l-2 2m-5 5-2 2a5 5 0 0 1-7-7l2-2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20M4 6h16M4 18h16"/>',
  down: '<path d="M12 3v18m-7-7 7 7 7-7"/>',
  portada: '<path d="M3 5c3-1 6-.6 9 1.4C15 4.4 18 4 21 5v14c-3-1-6-.6-9 1.4C9 18.4 6 18 3 19zM12 6.4v14"/>',
  meditacion: '<path d="M12 20c-5-5-5-11 0-17 5 6 5 12 0 17ZM8 10Q5 8 2 8q0 12 10 12 10 0 10-12-3 0-6 2"/>',
  'respiracion-y-cuerpo': '<path d="M2 9h10a3 3 0 1 0-3-3M4 13h15a3 3 0 1 0-3-3M2 17h9a2.5 2.5 0 1 1-2.5 2.5"/>',
  'bienestar-emocional': '<path d="M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6z"/>',
  'filosofia-y-autoconocimiento': '<circle cx="12" cy="12" r="10"/><path d="M16 8l-2.5 5.5L8 16l2.5-5.5z"/>',
  'naturaleza-y-vida-cotidiana': '<path d="M4 21 16 9M7 18C-1 6 13 6 21 3c0 10-2 19-14 15Z"/>',
  ciencia: '<ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-45 12 12)"/><circle cx="12" cy="12" r=".8"/>'
};
const icon = name => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`;
const readingTime = article => `<span class="j-time">${icon('clock')}${Number(article.readingMinutes) || 1} min de lectura</span>`;
const scienceBadge = '<span class="j-science-badge">Ciencia</span>';
const wordmark = (logo = 'moksha-imagotipov2') => `<a class="j-wordmark" href="/revista" aria-label="REVISTA MOKSHA"><span>Revista</span><img src="/assets/${logo}.lossless.webp" alt="Moksha" width="1565" height="326"></a>`;

function visual(article, priority = false) {
  if (!article.image) return '<div class="j-art" aria-hidden="true"></div>';
  return `<img src="${esc(article.image)}" alt="${esc(article.imageAlt || '')}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}

// El énfasis se adapta al título del editor sin guardar formato en sus metadatos.
function headline(title) {
  const words = title.trim().split(/\s+/);
  if (words.length < 3) return esc(title);
  const sentence = words.findLastIndex(word => /^[¿¡]/.test(word));
  const split = sentence > 0 ? sentence : -Math.min(4, Math.round(words.length / 3));
  const tail = words.splice(split);
  return `${esc(words.join(' '))} <em>${esc(tail.join(' '))}</em>`;
}

function scene(article, priority) {
  return `<div class="j-scene">${visual(article, priority)}<div class="j-light" aria-hidden="true"></div></div>`;
}

function topics(active) {
  const items = journalListing();
  const links = journalTopics.filter(topic => items.some(a => a.topic === topic.slug))
    .map(topic => ['/revista/temas/' + topic.slug, topic.name]);
  if (items.some(a => a.science)) links.push(['/revista/ciencia','Ciencia']);
  return [['/revista','Portada'], ...links].map(([href,label]) =>
    `<a href="${href}"${href === active ? ' aria-current="page"' : ''}>${icon(href === '/revista' ? 'portada' : href.split('/').pop())}${esc(label)}</a>`).join('');
}

function shell(body, active = '', cover = '') {
  const links = topics(active);
  return `<div class="j-shell">
    <header class="j-header">
      <div class="j-width j-masthead">
        <details class="j-menu">
          <summary aria-label="Menú de la Revista Moksha">${icon('menu')}<span>Menú</span></summary>
          <nav aria-label="Menú de la Revista Moksha">${links}<div class="j-menu-home"><a class="j-button" href="/">${icon('globe')}<span>Ir a Moksha Universal</span>${icon('arrow')}</a><span class="j-menu-caption">Sitio web principal</span></div></nav>
        </details>
        ${wordmark('moksha-blanco')}
        <details class="j-search">
          <summary aria-label="Buscar artículos"><span>Buscar</span>${icon('search')}</summary>
          <form action="/revista#lecturas" role="search">
            <input type="search" name="query" aria-label="Buscar artículos" placeholder="Buscar en la Revista Moksha…" required>
            <button aria-label="Buscar">${icon('arrow')}</button>
          </form>
        </details>
      </div>
    </header>${cover}${active ? `<nav class="j-topics" id="temas" aria-label="Temas de la Revista Moksha">${links}</nav>` : ''}
    ${active ? `<div class="j-width">${body}</div>` : body}
    <footer class="j-footer"><div class="j-width">${wordmark()}
      <nav aria-label="Enlaces de Moksha"><a href="/">Moksha Universal ↗</a><a href="/metodologia">Metodología</a><a href="/privacidad">Privacidad</a></nav>
    </div></footer>
  </div>`;
}

function card(article, level = 3, hidden = false, wide = false) {
  return `<article ${hidden ? 'hidden' : ''} class="j-card${wide ? ' j-wide' : ''}" data-autor="${writer(article)?.id||'moksha'}" data-tags="${esc(JSON.stringify(tags(article).map(tagKey)))}" data-format="${esc(article.format)}" data-keywords="${esc([article.author.name, topicName(article.topic), ...(Array.isArray(article.tags) ? article.tags : [])].join(' '))}">
    <a href="${articleUrl(article)}">
      <div class="j-picture">${visual(article)}<span class="j-open">${icon('arrow')}</span></div>
      <div class="j-card-copy">
        <div class="j-label">${article.science ? scienceBadge : esc(topicName(article.topic))}</div>
        <h${level}>${esc(article.title)}</h${level}>
        ${article.summary ? `<p>${esc(article.summary)}</p>` : ''}
        <div class="j-meta">${esc(article.format)} <span>·</span> ${readingTime(article)}</div>
      </div>
    </a>
  </article>`;
}

function feature(items) {
  const slides = items.slice(0,3);
  return `<section class="j-stage" aria-label="En portada">
    <div class="j-slides" aria-live="polite">
      ${slides.map((article,i) => {
        const level = i ? 'h2' : 'h1';
        return `<div class="j-slide" ${i ? 'inert aria-hidden="true"' : ''}>
          ${scene(article,!i)}
          <div class="j-width j-lead">
            <div class="j-label">${esc(topicName(article.topic))}</div>
            <${level}><a href="${articleUrl(article)}">${headline(article.title)}</a></${level}>
            ${article.summary ? `<p>${esc(article.summary)}</p>` : ''}
            <div class="j-actions">
              <a class="j-button" href="${articleUrl(article)}">Leer artículo ${icon('arrow')}</a>
              ${readingTime(article)}
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
    ${items.length > 1 ? `<div class="j-width j-stage-foot">
      <a href="#lecturas">${icon('down')} Explorar lecturas</a>
      <div class="j-switch" hidden>
        <span class="j-meter" aria-hidden="true">${slides.map((_,i)=>`<i class="${i ? '' : 'current'}"></i>`).join('')}</span>
        <button type="button" aria-label="Artículo anterior">${icon('arrow')}</button>
        <button type="button" aria-label="Artículo siguiente">${icon('arrow')}</button>
      </div>
    </div>` : ''}
  </section>`;
}

function journalHome(items) {
  const [lead] = items;
  const formats = [...new Set(items.map(a => a.format))];
  return shell(`
    <section class="j-archive" id="lecturas" ${items.length === 1 ? 'hidden' : ''}>
      <div class="j-section-head">
        <h2><span data-journal-heading>Últimas lecturas</span></h2>
        <form data-journal-filters role="search">
          <label>${icon('search')}<input type="search" aria-label="Filtrar lecturas" name="query" placeholder="Buscar lecturas"></label>
          <select name="autor" aria-label="Filtrar por autor"><option value="">Todos los autores</option><option value="moksha">Solo Moksha</option>${writers.map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select>
          <select name="etiqueta" aria-label="Filtrar por etiqueta"><option value="">Todas las etiquetas</option>${catalog(items).map(({name,count})=>`<option value="${esc(tagKey(name))}">${esc(name)} (${count})</option>`).join('')}</select>
          <select aria-label="Filtrar por formato" name="format"><option value="">Todos los formatos</option>
            ${formats.map(f => `<option>${esc(f)}</option>`).join('')}
          </select>
        </form>
      </div>
      <p role="status" data-journal-count></p>
      <div class="j-grid" data-journal-results>${items.map((a,i) => card(a,3,i === 0,i === 4 || items.length === 2)).join('')}</div>
    </section>
    ${lead.demo ? `<aside class="j-sample"><span>Borradores para revisión</span>
      <a href="${articleUrl(lead)}">Empieza aquí</a>
      <a id="perspectivas" href="/revista/ciencia">Para profundizar</a>
      <span>Suscripción próximamente</span></aside>` : ''}`, '/revista', feature(items));
}

function journalArchive(items, title, description, path) {
  return shell(`<section class="j-archive">
    ${items.length ? `<div class="j-grid">${items.map(a => card(a,2,false,items.length === 1)).join('')}</div>` : '<p>Aún no hay lecturas publicadas en esta sección.</p>'}
    <a class="j-back" href="/revista">← Volver a la Revista Moksha</a>
  </section>`, path, `<div class="j-stage j-topic-hero">
    ${scene(items[0] || {},true)}
    <div class="j-width j-lead"><div class="j-label"><a href="/revista">Revista Moksha</a></div>
      <h1>${esc(title)}</h1><p>${esc(description)}</p>
    </div>
  </div>`);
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
  return `<aside class="j-width j-related">
    <div class="j-section-head">${related.length ? '<h2>Sigue leyendo</h2>' : ''}
      <a class="j-back" href="/revista">Ver la Revista Moksha ${icon('arrow')}</a>
    </div>
    ${related.length ? `<div class="j-grid">${related.map(a => card(a)).join('')}</div>` : ''}
  </aside>`;
}

export function journalArticlePage(article) {
  const headings = outline(article);
  const references = [...(article.sourceIds || []).map(id => sources[id]).filter(Boolean), ...(article.sources || [])];
  const date = article.publishedAt && new Date(article.publishedAt);
  const by=writer(article);
  const body = article.document ? renderDocument(article.document) : article.sections.map(([title,text],i) =>
    `<h2 id="seccion-${i+1}">${esc(title)}</h2><p>${esc(text)}</p>`).join('');
  return shell(`<div class="j-progress" aria-hidden="true"></div>
    <article class="j-article">
      <div class="j-stage j-story">
        ${scene(article,true)}
        <div class="j-width j-lead">
          <div class="j-label"><a href="/revista/temas/${esc(article.topic)}">${esc(topicName(article.topic))}</a>
            ${article.science ? `<a href="/revista/ciencia">${scienceBadge}</a>` : ''}</div>
          <h1>${headline(article.title)}</h1>
          ${article.summary ? `<p>${esc(article.summary)}</p>` : ''}
          <div class="j-byline">
            <span>Por <strong>Moksha</strong>${by?` · Escrito por <a href="${by.url}">${esc(by.name)}</a> · <a href="/revista?autor=${by.id}#lecturas">Ver artículos</a>`:''}</span>
            ${tags(article).map(t=>`<a href="/revista?etiqueta=${encodeURIComponent(tagKey(t))}#lecturas">#${esc(t)}</a>`).join('')}
            ${date && Number.isFinite(+date) && !article.demo ? `<time datetime="${date.toISOString()}">${dateFormat.format(date)}</time>` : ''}${readingTime(article)}
          </div>
        </div>
      </div>${article.image && article.imageCaption ? `<p class="j-width j-caption">${esc(article.imageCaption)}</p>` : ''}
      <div class="j-width j-reading-layout">
        <aside class="j-sidebar">
          ${indexLinks(headings)}
          <div class="j-share">
            <button type="button" data-journal-share>${icon('share')}Compartir</button>
            <button type="button" data-journal-copy aria-label="Copiar enlace" title="Copiar enlace">${icon('link')}</button>
            <span role="status" data-journal-copy-status></span>
          </div>
        </aside>
        <div class="j-reading">
          ${body}
          ${references.length ? `<section class="j-sources"><h2>Fuentes consultadas</h2><ul>
            ${references.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></li>`).join('')}
          </ul></section>` : ''}${article.nextStep?.href ? `<a class="j-button" href="${esc(article.nextStep.href)}">${esc(article.nextStep.label)} ${icon('arrow')}</a>` : ''}
          ${article.demo ? '<p class="j-note">Borrador para revisión · Fecha de publicación pendiente</p>' : ''}
        </div>
      </div>
    </article>
    ${recommendations(article)}`);
}

export function journalPage(path) {
  const items = journalListing();
  const published = !items[0].demo;
  if (path === '/revista') return {
    title:'Revista Moksha | Ciencia, filosofía y desarrollo humano',
    description:'Explora artículos sobre psicología, neurociencia, filosofía, meditación, respiración, autoconocimiento y bienestar integral. Conocimiento para transformar tu vida.',
    html:journalHome(items), status:200, indexable:published, cover:items[0].image
  };
  const topic = journalTopic(path.match(/^\/revista\/temas\/([^/]+)$/)?.[1]);
  const science = path === '/revista/ciencia';
  if (topic || science) {
    const articles = items.filter(a => science ? a.science : a.topic === topic.slug);
    const title = science ? 'Ciencia' : topic.name;
    const description = science ? 'Una lectura cuidadosa de estudios, preguntas y límites de lo que sabemos.' : topic.description;
    return {title:title+' | Revista Moksha', description, html:journalArchive(articles,title,description,path),
      status:200, indexable:published && articles.length > 0, cover:articles[0]?.image};
  }
  const article = journalArticle(path.match(/^\/revista\/([^/]+)$/)?.[1]);
  if (!article) return null;
  return {
    title:String(article.seoTitle || '').trim() || article.title + ' | Revista Moksha',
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
    author:writer(article)?{'@type':'Person',name:writer(article).name,url:'https://mokshauniversal.com'+writer(article).url}:{'@type':'Organization',name:'Moksha'},
    publisher:{'@type':'Organization',name:'Moksha Universal',url:base}
  } : null;
  return `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">
    <meta property="og:locale" content="es_CO">
    ${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : ''}
    ${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>` : ''}`;
}
