import {catalogVersions} from './music-versions-data.js';

export const knownVersions={
  ...catalogVersions,
  'colibri-dorado':{
    source:'Spotify',
    url:'https://open.spotify.com/intl-es/track/0UqgUzVSanj8LAiin2lD1r',
    title:'Colibri Dorado',
    performers:'Puentes, Danit, Jonas Winter, Nick Barbachano, Misha Mullov-Abbado, Mao Tatanka, Reuben Darling Khan, Omer Gonen-Haela y Arnaldo Herrera',
    release:'Amerikua · 2021',
    cover:'/assets/music/colibri-dorado-spotify.jpg'
  }
};

export function creditFor(song,version=song.version||knownVersions[song.slug]){
  if(song.artist&&song.artist!=='Autor por identificar')return {name:song.artist,source:'Artista del archivo',href:'/musica-medicina/artistas/'+song.artistSlug,external:false,full:song.artist};
  const performers=(song.credits||[]).filter(c=>c.role==='performer');if(performers.length)return {name:performers.length>2?performers.slice(0,2).map(c=>c.name).join(', ')+' y colaboradores':performers.map(c=>c.name).join(', '),source:'Interpretación',href:'/musica-medicina/artistas/'+performers[0].slug,external:false,full:performers.map(c=>c.name).join(', ')};
  if(version?.performers){const names=version.performers.split(/,\s*|\s+y\s+/).filter(Boolean);const name=names.length>2?names.slice(0,2).join(', ')+' y colaboradores':version.performers;return {name,source:version.source==='YouTube'?'Versión en YouTube':'Versión en Spotify',href:version.url,external:true,full:version.performers};}
  return {name:'Autor por identificar',source:'Autoría pendiente',href:'/musica-medicina/artistas/autor-por-identificar',external:false,full:'Autor por identificar'};
}
