import {formatCOP} from './weekly-booking.js';

const check='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="m5.1 8 1.9 1.9L11 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const benefitIcons=[
  '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
  '<path d="M12 20C6 20 2 16 2 11c4 0 7 2 10 6 3-4 6-6 10-6 0 5-4 9-10 9Zm0-3C7 13 8 8 12 3c4 5 5 10 0 14Z"/>',
  '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m5 9v-2a4 4 0 0 0-3-4"/>'
];

export function practicePlansView({id,kicker,title,description,plans,benefits,renderAction,back='',afterCards=''}) {
  return `<section class="meditation-plans" id="${id}" aria-labelledby="${id}-title">
    ${back}
    <div class="meditation-plans__header">
      <p class="bw-eyebrow"><span aria-hidden="true"></span>${kicker}</p>
      <h2 id="${id}-title">${title}</h2>
      <p>${description}</p>
    </div>
    <div class="meditation-plans__cards">
      ${plans.map(plan=>`<article class="meditation-plan${plan.featured?' meditation-plan--featured':''}">
        <span class="meditation-plan__icon" aria-hidden="true">
          <img data-src="${plan.iconImage}" alt="" width="56" height="56" loading="lazy">
        </span>
        <span class="meditation-plan__label">${plan.label}</span>
        <h3>${plan.name}</h3>
        <p class="meditation-plan__price">${plan.pricePrefix?`<small class="meditation-plan__price-prefix">${plan.pricePrefix}</small> `:''}<strong>${formatCOP(plan.price)}</strong> <small>/ ${plan.period}</small></p>
        <ul>${plan.benefits.map(benefit=>`<li>${check}${benefit}</li>`).join('')}</ul>
        ${plan.duration?`<p class="meditation-plan__duration">Duración de <strong>${plan.duration}</strong></p>`:''}
        ${renderAction(plan)}
      </article>`).join('')}
    </div>
    ${afterCards}
    <ul class="meditation-plans__benefits" aria-label="Características de las experiencias">
      ${benefits.map(([heading,copy],index)=>`<li>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${benefitIcons[index]}</svg>
        <div><strong>${heading}</strong><small>${copy}</small></div>
      </li>`).join('')}
    </ul>
  </section>`;
}
