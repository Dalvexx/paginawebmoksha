const shared={
  tenantId:'org-moksha',organizationId:'org-moksha',experienceId:'exp-hielo',techniqueId:'hielo',
  secondaryTechniqueIds:['respiracion','meditacion'],mainProfileId:'profile-tomas',additionalProfileIds:[],
  timezone:'America/Bogota',modality:'presencial',format:'taller',status:'programado',
  priceType:'pending',priceCOP:null,capacity:null,spotsLeft:null,demo:false,published:true
};

export const iceEvents=[
  {...shared,id:'event-hielo-noviembre-2026',slug:'inmersion-en-hielo-noviembre-2026',title:'Inmersión en hielo · Respiración y frío',startsAt:'2026-11-21T08:00:00-05:00',endsAt:'2026-11-21T14:00:00-05:00',location:'Villavicencio · lugar por confirmar',summary:'Taller de seis horas con respiración, exposición gradual al frío, meditación e integración.'},
  {...shared,id:'event-hielo-diciembre-2026',slug:'inmersion-en-hielo-diciembre-2026',title:'Inmersión en hielo · Presencia y transformación',startsAt:'2026-12-12T08:00:00-05:00',endsAt:'2026-12-12T14:00:00-05:00',location:'Villavicencio · lugar por confirmar',summary:'Una jornada guiada de respiración, frío, mentalidad, naturaleza e integración.'}
];
