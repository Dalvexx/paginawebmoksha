import {readHero} from '../hero-api.mjs';
const heroSettings=await readHero();
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {render,shell} from '../dist/render.js';
import {addImageHints} from '../dist/image-hints.js';
import {allRoutes} from '../dist/pages.js';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
for(const route of allRoutes){const folder=path.join(root,route);await mkdir(folder,{recursive:true});await writeFile(path.join(folder,'index.html'),addImageHints(shell(route,render(route,heroSettings),heroSettings)));}
await writeFile(path.join(root,'musica-medicina/index.html'),'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=/acordes-musica-medicina"><title>Cancionero Moksha</title></head><body><a href="/acordes-musica-medicina">Abrir el cancionero</a></body></html>');
await writeFile(path.join(root,'musica-medicina/acordes/corazon-que-vuelve/index.html'),'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=/musica-medicina"><title>Cancionero Moksha</title></head><body><a href="/musica-medicina">Abrir el cancionero</a></body></html>');
await writeFile(path.join(root,'musica-medicina/acordes/fuerza-y-voluntad-2/index.html'),'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=/musica-medicina/acordes/fuerza-y-voluntad"><title>Fuerza y voluntad · Moksha</title></head><body><a href="/musica-medicina/acordes/fuerza-y-voluntad">Abrir la canción</a></body></html>');
await writeFile(path.join(root,'404.html'),addImageHints(shell('/404',render('/404'))));
await writeFile(path.join(root,'robots.txt'),'User-agent: *\nAllow: /\n');
const indexable=allRoutes.filter(route=>/\<meta name="robots" content="index,follow"\>/.test(shell(route,render(route,heroSettings),heroSettings)));
await writeFile(path.join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map(route=>`  <url><loc>https://mokshauniversal.com${route}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${allRoutes.length} páginas generadas. API local disponible solamente mediante server.mjs.`);
