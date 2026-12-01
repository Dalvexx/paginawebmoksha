export function musicHeader(base){
  return base
    .replace(/<nav class="nav" aria-label="Principal">[\s\S]*?<\/nav>/,
      '<form class="music-header-search" action="/acordes-musica-medicina" method="get" role="search"><label class="sr-only" for="music-search">Buscar canciones o artistas</label><input id="music-search" type="search" name="q" placeholder="¿Qué quieres tocar?" autocomplete="off"><button type="submit" aria-label="Buscar">⌕</button></form>')
    .replace(/<div class="nav-right">[\s\S]*?<\/div>/,
      '<div class="nav-right"><a class="music-back-home moksha-pill" href="/">Volver a Moksha ↗</a></div>');
}
