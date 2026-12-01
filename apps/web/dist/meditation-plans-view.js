import {formatCOP,whatsappHref} from './weekly-booking.js';
import {practicePlansView} from './practice-plans-view.js';
import {weeklyStartingPrice} from './data/weekly.js';

const plans=[
  {
    label:'Sesión',name:'Sesión individual',price:weeklyStartingPrice,pricePrefix:'Desde',period:'sesión',action:'Reservar',chooseClass:true,
    iconImage:'/assets/experiencias/meditacion-plan-sesion-icono.lossless.webp',
    benefits:['1 sesión presencial','Acceso a clases guiadas','Reserva flexible','Ideal para probar Moksha']
  },
  {
    label:'Más vendido',name:'Membresía Moksha',price:197000,period:'mes',action:'Unirme',featured:true,
    iconImage:'/assets/experiencias/meditacion-plan-estrella-icono.lossless.webp',
    benefits:['Sesiones ilimitadas','Acceso mensual completo','Ideal para practicantes frecuentes','La mejor opción para profundizar']
  },
  {
    label:'Mantenimiento',name:'Paquete de 4',price:135000,period:'4 sesiones',action:'Elegir plan',
    iconImage:'/assets/experiencias/meditacion-plan-paquete-icono.lossless.webp',
    benefits:['4 sesiones al mes','Mejor precio por sesión','Ideal para crear hábito','Práctica constante']
  }
];

const planBenefits=[
  ['Planes flexibles','Elige el ritmo que se adapte a ti'],
  ['Bienestar real','Reduce el estrés y mejora tu enfoque'],
  ['Acompañamiento humano','En un espacio seguro y consciente']
];

function planAction(plan){
  if(plan.chooseClass){
    return `<button class="meditation-plan__action" type="button" data-mb-plans-back aria-label="Reservar: elegir una clase">${plan.action}</button>`;
  }
  const href=whatsappHref(`Hola, equipo Moksha. Me interesa el plan de meditación presencial «${plan.name}» (${formatCOP(plan.price)} / ${plan.period}). ¿Cómo puedo reservar?`);
  return `<a class="meditation-plan__action" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${plan.action}: ${plan.name}, por WhatsApp">${plan.action}</a>`;
}

export function meditationPlansView(){
  return practicePlansView({
    id:'planes-meditacion',
    kicker:'Planes de práctica',
    title:'Elige tu forma de practicar',
    description:'Escoge el ritmo que mejor acompañe tu práctica de meditación.',
    plans,
    benefits:planBenefits,
    renderAction:planAction,
    back:'<button class="meditation-booking-back meditation-plans__back" type="button" data-mb-plans-back><span class="meditation-booking-back__arrow" aria-hidden="true">←</span> Volver a las clases</button>'
  });
}
