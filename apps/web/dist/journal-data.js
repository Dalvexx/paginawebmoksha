import {articles as existing} from './data/demo.js';

export const journalTopics=[
  {slug:'meditacion',name:'Meditación',description:'Atención y práctica para volver al momento.'},
  {slug:'respiracion-y-cuerpo',name:'Respiración y cuerpo',description:'Escuchar las señales del cuerpo y practicar con cuidado.'},
  {slug:'bienestar-emocional',name:'Bienestar emocional',description:'Preguntas y recursos para la vida cotidiana.'},
  {slug:'filosofia-y-autoconocimiento',name:'Filosofía y autoconocimiento',description:'Ideas que amplían la forma de mirarnos.'},
  {slug:'naturaleza-y-vida-cotidiana',name:'Naturaleza y vida cotidiana',description:'El entorno como espacio de atención y encuentro.'}
];

const drafts=[
  {
    slug:'musica-medicina-escuchar-antes-de-cantar',title:'Escuchar antes de cantar: contexto, autoría y encuentro',summary:'Una primera mirada a las canciones que acompañan nuestros encuentros y a la responsabilidad de compartirlas.',topic:'naturaleza-y-vida-cotidiana',format:'Ensayo',image:'/assets/empresas/sonoterapia.webp',imageAlt:'Instrumentos sonoros en un encuentro de Moksha',nextStep:{label:'Explorar el cancionero',href:'/acordes-musica-medicina'},sections:[
      ['Una canción tiene una historia','Cuando una canción llega a un círculo de personas, trae también una voz, una memoria y un contexto. Escucharla antes de tocarla ayuda a reconocer de dónde viene y cómo circula.'],
      ['Aprender con respeto','Un acorde puede enseñar la forma de acompañar una melodía, pero no reemplaza la conversación sobre su autoría o tradición. En el cancionero de Moksha señalamos los datos que aún debemos confirmar.'],
      ['El encuentro continúa','Cantar juntos puede abrir un espacio de atención y pertenencia. La experiencia depende de las personas, el lugar y la manera en que nos acompañamos; ninguna canción garantiza por sí sola una transformación.']
    ]
  },
  {
    slug:'respirar-cuando-todo-se-acelera',title:'Respirar cuando todo se acelera',summary:'Una pausa breve para reconocer el ritmo del cuerpo antes de responder.',topic:'respiracion-y-cuerpo',format:'Guía',image:'/assets/experiencias/tecnicas-respiracion-real.jpg',imageAlt:'Participantes de Moksha en una práctica de respiración',nextStep:{label:'Explorar Breathwork',href:'/experiencias/breathwork'},sections:[
      ['Primero, notar','Cuando el día se acelera, una pregunta sencilla puede abrir espacio: ¿cómo estoy respirando ahora? No necesitas corregir nada de inmediato. Observar es un comienzo.'],
      ['Buscar apoyo en el cuerpo','Puedes sentir el apoyo de los pies o de la silla y dejar que la respiración encuentre un ritmo cómodo. Si una práctica te produce malestar, detente y busca orientación adecuada.'],
      ['Llevarlo a lo cotidiano','La práctica cobra sentido cuando puedes volver a ella en un momento real de tu día, sin exigir que una sola pausa resuelva todo lo que estás viviendo.']
    ]
  },
  {
    slug:'la-naturaleza-como-lugar-de-atencion',title:'La naturaleza como lugar de atención',summary:'Salir al encuentro del paisaje también puede ser una forma de escuchar.',topic:'naturaleza-y-vida-cotidiana',format:'Ensayo',image:'/assets/about/conoce-moksha-bosque-1200.webp',imageAlt:'Luz del sol entre las ramas del bosque',nextStep:{label:'Conocer nuestra metodología',href:'/metodologia'},sections:[
      ['Un cambio de ritmo','En un espacio natural, los sonidos, la luz y la temperatura nos recuerdan que no todo ocurre al ritmo de una pantalla. La atención puede comenzar por detalles muy pequeños.'],
      ['Estar, sin convertirlo en tarea','No hay una manera correcta de sentir el paisaje. A veces aparece calma; otras veces, cansancio o preguntas. La invitación es notar la experiencia sin imponerle un resultado.'],
      ['Regresar con algo sencillo','Quizá lo que vuelve contigo es una imagen, una conversación o el deseo de hacer una pausa más a menudo.']
    ]
  },
  {
    slug:'preguntas-que-nos-ayudan-a-conocernos',title:'Las preguntas que nos ayudan a conocernos',summary:'Una reflexión sobre observar lo que vivimos antes de buscar respuestas definitivas.',topic:'filosofia-y-autoconocimiento',format:'Ensayo',image:'/assets/experiencias/meditacion-grupo-luz-calida.jpg',imageAlt:'Manos en reposo durante una práctica de meditación',nextStep:{label:'Seguir leyendo la Revista Moksha',href:'/revista'},sections:[
      ['La pregunta antes de la respuesta','A veces queremos una explicación inmediata para lo que sentimos. Una pregunta bien formulada puede ser más útil que una conclusión apresurada.'],
      ['Mirar el contexto','Lo que hacemos tiene relación con nuestra historia, nuestros vínculos y las condiciones del momento. Conocernos también exige mirar alrededor.'],
      ['Una práctica de curiosidad','Preguntarnos qué necesitamos hoy puede abrir una conversación más honesta con nosotros mismos y con otras personas.']
    ]
  },
  {
    slug:'leer-la-evidencia-con-cuidado',title:'Leer la evidencia sin convertirla en promesa',summary:'Cómo acercarnos a estudios sobre bienestar con curiosidad y sentido crítico.',topic:'bienestar-emocional',format:'Lectura de evidencia',science:true,image:null,imageAlt:'Ilustración abstracta de círculos y conexiones',nextStep:{label:'Explorar Ciencia del bienestar',href:'/revista/ciencia'},sections:[
      ['Una pregunta concreta','Antes de repetir un resultado, conviene preguntar a quiénes se estudió, qué se comparó y durante cuánto tiempo. Un estudio no describe necesariamente la experiencia de todas las personas.'],
      ['Distinguir posibilidad de garantía','Que una práctica pueda ayudar en cierto contexto no significa que produzca el mismo resultado para cualquier persona. El lenguaje que usamos debe conservar esa diferencia.'],
      ['La experiencia y sus límites','La experiencia de Moksha aporta observaciones y preguntas propias. Cuando hablamos de salud, las situamos junto a fuentes verificables y evitamos presentarlas como pruebas clínicas.']
    ],sourceIds:['mindbody']
  }
];

const existingMeta={
  'comprender-no-siempre-es-cambiar':{topic:'bienestar-emocional',format:'Ensayo',image:'/assets/experiencias/meditacion-visualizacion-grupo.jpg',imageAlt:'Participantes con las manos sobre el pecho durante una meditación',nextStep:{label:'Explorar meditación',href:'/experiencias/meditacion-presencial'}},
  'meditar-sin-dejar-la-mente-en-blanco':{topic:'meditacion',format:'Guía',image:'/assets/journal/meditacion-amanecer.webp',imageAlt:'Mujer meditando al amanecer frente a las montañas',nextStep:{label:'Conocer meditación presencial',href:'/experiencias/meditacion-presencial'}},
  'escuchar-tambien-es-participar':{topic:'bienestar-emocional',format:'Nota de campo',image:'/assets/metodologia/encuentro.webp',imageAlt:'Participantes reunidos en círculo en una experiencia de Moksha',nextStep:{label:'Explorar la comunidad',href:'/comunidad'}}
};

export const journalArticles=[...existing.map(article=>({...article,...existingMeta[article.slug]})),...drafts.map((article,index)=>({id:`journal-draft-${index+1}`,demo:true,status:'draft',publishedAt:null,updatedAt:null,sourceIds:[],...article}))].map(article=>({author:{name:'Moksha · equipo editorial',kind:'collective'},readingMinutes:Math.max(2,Math.ceil(article.sections.flat().join(' ').split(/\s+/).length/180)),...article}));
export const journalArticle=slug=>journalArticles.find(article=>article.slug===slug);
export const journalTopic=slug=>journalTopics.find(topic=>topic.slug===slug);

const sampleArticles=journalArticles.map(article=>structuredClone(article));
export function journalListing() {
  const live = journalArticles.filter(article => !article.demo);
  if (live.length) return live.sort((a,b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));
  const featured = journalArticle('meditar-sin-dejar-la-mente-en-blanco');
  return [featured, ...journalArticles.filter(article => article !== featured)];
}

function publishedTopic(article) {
  return journalTopic(article.topic)?.slug ||
    sampleArticles.find(sample => sample.slug === article.slug)?.topic || 'bienestar-emocional';
}

export function journalPaths(rows) {
  if (!rows.length) return [];
  const paths = ['/revista'];
  for (const row of rows) {
    const article = row.payload || row;
    paths.push('/revista/' + row.slug);
    paths.push('/revista/temas/' + publishedTopic(article));
    if (article.science) paths.push('/revista/ciencia');
  }
  return paths;
}

export function setJournalPublished(items){
  const rows=sampleArticles.map(article=>structuredClone(article));
  for(const item of items){
    const payload=item.payload||item;
    if(!payload.slug||!payload.title)continue;
    const index=rows.findIndex(article=>article.slug===payload.slug);
    const previous=index>=0?rows[index]:{};
    const topic=publishedTopic(payload);
    const article = {
      ...payload, topic, demo:false, status:'published',
      publishedAt:item.published_at || payload.publishedAt,
      author:typeof payload.author === 'string' ? {name:payload.author} : payload.author || {name:'Moksha'},
      sections:Array.isArray(payload.sections) ? payload.sections : [],
      readingMinutes:Number(payload.readingMinutes) || 1,
      format:payload.format || previous.format || 'Artículo',
      nextStep:payload.nextStep || {label:'Seguir leyendo en la Revista Moksha',href:'/revista'}
    };
    if(index>=0)rows[index]=article;else rows.unshift(article);
  }
  journalArticles.splice(0,journalArticles.length,...rows);
}
