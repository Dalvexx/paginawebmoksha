import {config} from './config.js';
// Public integration settings. Never add API keys or private data here.
export const meditaConfig={
 brandColor:'#00c7fb',
 youtube:config.youtube, spotify:'', paypal:'https://www.paypal.com/donate/?hosted_button_id=8LXMNZCGRXVF8', instagram:'', launchDate:null,
 privacyVersion:'medita-2026-12-07-v1',
 images:{favicon:'/assets/medita/medita-icon-original-v5.png',symbol:'/assets/medita/logo-medita-con-moksha.png',logo:'/assets/medita/logo-medita-con-moksha.png',hero:'/assets/medita/portal-montanas-1536.webp',support:'/assets/medita/bosque-esperanza.webp',closing:'/assets/medita/oceano-amanecer.webp',founder:'/assets/medita/tomas-guarin-cuencos.png',community:'/assets/medita/comunidad-moksha.webp'},
 // Only populate session URLs with verified, published recordings; these are proposed themes.
 sessions:[
 {title:'Encuentra calma en momentos de ansiedad.',description:'Una invitación a pausar, respirar y volver a ti.',category:'Calma y bienestar emocional',image:'calma',url:''},
 {title:'Suelta el día y descansa profundamente.',description:'Deja atrás el ritmo del día y abre espacio al descanso.',category:'Sueño y relajación',image:'descanso',url:''},
 {title:'Regresa al momento presente.',description:'Reconecta con tu respiración y con aquello que sucede ahora.',category:'Atención plena',image:'presencia',url:''}
 ],
 // Existing public Moksha testimonials are kept in their original reusable source.
 testimonialIds:['instagram-DZ55pUuGbNk-01','instagram-DZ55pUuGbNk-02','instagram-DZ55pUuGbNk-03'],
 references:[{title:'Meditación y estrés psicológico',author:'Goyal et al. · JAMA Internal Medicine, 2014',url:'https://pubmed.ncbi.nlm.nih.gov/24395196/',text:'Una revisión sistemática sobre programas de meditación y sus resultados en poblaciones clínicas. Los hallazgos varían según la práctica y el resultado estudiado.'},{title:'Lo que sabemos sobre meditación y mindfulness',author:'National Center for Complementary and Integrative Health',url:'https://www.nccih.nih.gov/health/tips/8-things-to-know-about-meditation-and-mindfulness',text:'Una introducción a la evidencia disponible, sus límites y las precauciones que conviene conocer.'}]
};
