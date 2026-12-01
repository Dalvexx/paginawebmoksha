const svg=content=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;

const icons={
  lotus:svg('<path d="M12 20c-4.7-3.2-6-7.8 0-15 6 7.2 4.7 11.8 0 15Z"/><path d="M12 20C5.6 20.3 2.4 16.8 2 10c4.5 1 7.4 3.9 10 10Zm0 0c6.4.3 9.6-3.2 10-10-4.5 1-7.4 3.9-10 10Z"/><path d="M3 21h18"/>'),
  brain:svg('<path d="M12 7.5a3 3 0 0 0-5.5-1.7A3.4 3.4 0 0 0 4.6 11 3.6 3.6 0 0 0 6 17.6 3.2 3.2 0 0 0 12 19V7.5Zm0 0a3 3 0 0 1 5.5-1.7 3.4 3.4 0 0 1 1.9 5.2 3.6 3.6 0 0 1-1.4 6.6 3.2 3.2 0 0 1-6 1.4V7.5Z"/><path d="M8 8.5c1.8.3 2.3 1.5 2.2 3.1M7.5 15c1.5-.8 2.7-.5 3.5.7m5-7.2c-1.8.3-2.3 1.5-2.2 3.1m2.7 3.4c-1.5-.8-2.7-.5-3.5.7"/>'),
  leaf:svg('<path d="M20 4c-8.6-.2-14.7 1.7-14.7 9.1A6.8 6.8 0 0 0 12 20c7.3 0 9.1-7.3 8-16Z"/><path d="M4 21c2-5 5.3-8.4 12-12"/><path d="M3.5 9c-1.2 4.1.3 7.1 3.4 8.4"/>'),
  heart:svg('<path d="M20.8 8.5c0 4.1-4.9 8.3-8.8 11-3.9-2.7-8.8-6.9-8.8-11a4.7 4.7 0 0 1 8.8-2.1 4.7 4.7 0 0 1 8.8 2.1Z"/>'),
  sound:svg('<path d="M4 9v6m4-9v12m4-16v20m4-16v12m4-9v6"/>'),
  breath:svg('<path d="M3 7h9a2.5 2.5 0 1 0-2.5-2.5M3 12h16a2.5 2.5 0 1 1-2.5 2.5M3 17h8a2.5 2.5 0 1 1-2.5 2.5"/>'),
  sun:svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  focus:svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>'),
  whatsapp:svg('<path d="M20.2 11.8a8.2 8.2 0 0 1-12 7.3L3 20.5l1.4-5.1a8.2 8.2 0 1 1 15.8-3.6Z"/><path d="M8.2 8.4c-.4.6-.6 1.2-.4 2 .6 2.4 2.7 4.5 5.2 5.1.8.2 1.6 0 2.2-.6l.7-.8-2.3-1.1-.9 1c-1.2-.5-2.1-1.4-2.6-2.6l1-.9-1.1-2.3-.8.2Z"/>')
};

const practice={visualizacion:'lotus',matutina:'sun',sonoterapia:'sound',mindfulness:'lotus',respiracion:'breath',conexion:'lotus'};
const benefits={
  visualizacion:['brain','focus','sun'],
  matutina:['sun','focus','heart'],
  sonoterapia:['sound','leaf','heart'],
  mindfulness:['brain','leaf','heart'],
  respiracion:['heart','brain','leaf'],
  conexion:['focus','heart','lotus']
};

export const practiceIcon=id=>icons[practice[id]]||icons.lotus;
export const benefitIcon=(id,index)=>icons[benefits[id]?.[index]]||icons.focus;
export const whatsappIcon=icons.whatsapp;
