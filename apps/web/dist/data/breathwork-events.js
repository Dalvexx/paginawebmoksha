import {nextClassDate} from '../weekly-booking.js';
import {weeklyClasses} from './weekly.js';

const fridaySchedule=weeklyClasses.find(item=>item.id==='respiracion')||{weekday:5,startTimes:['18:30'],prices:[40000]};
const fridayDate=()=>nextClassDate(fridaySchedule,0);

const shared={
  tenantId:'org-moksha',
  organizationId:'org-moksha',
  experienceId:'exp-breathwork',
  techniqueId:'breathwork',
  secondaryTechniqueIds:[],
  mainProfileId:'profile-tomas',
  additionalProfileIds:[],
  timezone:'America/Bogota',
  modality:'presencial',
  status:'programado',
  priceType:'fixed',
  demo:false,
  published:true
};

export const breathworkEvents=[
  {
    ...shared,
    id:'event-breathwork-nivel-1',slug:'breathwork-nivel-1',title:'Personal Breathwork · Nivel 1',
    get startsAt(){return fridayDate()+'T18:30:00-05:00';},
    get endsAt(){return fridayDate()+'T21:30:00-05:00';},
    format:'sesion',location:'Sede Moksha · Villavicencio',priceCOP:fridaySchedule.prices[0],
    summary:'Sesión semanal de respiración guiada. Todos los viernes de 6:30 a 9:30 p. m. en nuestra sede.'
  },
  {
    ...shared,
    id:'event-breathwork-nivel-2',slug:'breathwork-nivel-2',title:'Personal Breathwork · Nivel 2',
    startsAt:'2026-11-22T16:30:00-05:00',endsAt:'2026-11-22T20:30:00-05:00',
    format:'sesion',location:'Villavicencio',priceCOP:89000,
    summary:'Experiencia de profundización en Personal Breathwork con cuatro horas de práctica y acompañamiento.'
  },
  {
    ...shared,
    id:'event-breathwork-nivel-3',slug:'breathwork-nivel-3',title:'Personal Breathwork · Nivel 3',
    startsAt:'2026-11-29T15:00:00-05:00',endsAt:'2026-11-29T22:00:00-05:00',
    format:'taller',location:'Villavicencio',priceCOP:197000,
    summary:'Taller completo de liberación somática, trabajo con emociones reprimidas e integración.'
  }
];
