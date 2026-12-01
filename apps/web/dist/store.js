import {storeProducts,money} from './store-data.js';
const key='moksha-store-cart-v1';
let cart=[];
try{cart=JSON.parse(sessionStorage.getItem(key)||'[]');if(!Array.isArray(cart))cart=[];}catch{cart=[];}
const product=id=>storeProducts.find(item=>item.id===id);
const total=()=>cart.reduce((sum,line)=>sum+(product(line.id)?.price||0)*line.qty,0);
const save=()=>{sessionStorage.setItem(key,JSON.stringify(cart));renderCart();};
const add=(id,qty=1)=>{const line=cart.find(item=>item.id===id);if(line)line.qty+=qty;else cart.push({id,qty});save();openCart();};
const remove=id=>{cart=cart.filter(item=>item.id!==id);save();};
const lineHTML=(line,full=false)=>{const item=product(line.id);if(!item)return'';return `<article class="${full?'store-cart-page-line':'store-cart-line'}"><img src="/assets/store/${item.image}" alt="${item.name}"><div><small>${item.badge}</small><h${full?'2':'3'}>${item.name}</h${full?'2':'3'}><p>Cantidad: ${line.qty}</p><button type="button" data-remove-cart="${item.id}">Eliminar</button></div><strong>${money(item.price*line.qty)}</strong></article>`};
function renderCart(){
  const count=cart.reduce((sum,line)=>sum+line.qty,0);
  document.querySelectorAll('[data-cart-count]').forEach(node=>node.textContent=count);
  document.querySelectorAll('[data-cart-lines]').forEach(node=>node.innerHTML=cart.length?cart.map(line=>lineHTML(line)).join(''):'<p class="store-cart-empty">Tu carrito está vacío.<br>Explora la colección y guarda lo que te acompañe.</p>');
  document.querySelectorAll('[data-cart-subtotal]').forEach(node=>node.textContent=money(total()));
  const page=document.querySelector('[data-cart-page-lines]');if(page)page.innerHTML=cart.length?cart.map(line=>lineHTML(line,true)).join(''):'<div class="store-cart-empty"><h2>Tu carrito está vacío.</h2><a href="/tienda/productos">Explorar productos →</a></div>';
  document.querySelectorAll('[data-cart-page-subtotal]').forEach(node=>node.textContent=money(total()));
  document.querySelectorAll('[data-remove-cart]').forEach(button=>button.addEventListener('click',()=>remove(button.dataset.removeCart)));
}
const drawer=document.querySelector('#store-cart-drawer');
const openCart=()=>{if(drawer&&!drawer.open)drawer.showModal();};
document.querySelectorAll('[data-store-cart-open]').forEach(button=>button.addEventListener('click',openCart));
document.querySelectorAll('[data-store-cart-close]').forEach(button=>button.addEventListener('click',()=>drawer?.close()));
drawer?.addEventListener('click',event=>{if(event.target===drawer)drawer.close();});
document.querySelectorAll('[data-add-cart]').forEach(button=>button.addEventListener('click',()=>{const qty=Number(button.closest('.store-product-page')?.querySelector('[data-quantity]')?.textContent||1);add(button.dataset.addCart,qty);}));

document.querySelectorAll('[data-product-thumb]').forEach(button=>button.addEventListener('click',()=>{const main=document.querySelector('[data-product-main]');if(main)main.src=button.dataset.productThumb;document.querySelectorAll('[data-product-thumb]').forEach(item=>item.classList.toggle('is-active',item===button));}));
const quantity=document.querySelector('[data-quantity]');
document.querySelector('[data-quantity-minus]')?.addEventListener('click',()=>quantity.textContent=Math.max(1,Number(quantity.textContent)-1));
document.querySelector('[data-quantity-plus]')?.addEventListener('click',()=>quantity.textContent=Math.min(10,Number(quantity.textContent)+1));
document.querySelectorAll('.store-option button').forEach(button=>button.addEventListener('click',()=>{button.parentElement.querySelectorAll('button').forEach(item=>item.classList.toggle('is-active',item===button));}));
document.querySelector('[data-wishlist]')?.addEventListener('click',event=>{event.currentTarget.classList.toggle('is-active');event.currentTarget.textContent=event.currentTarget.classList.contains('is-active')?'♥':'♡';});

const search=document.querySelector('#store-search');
const sort=document.querySelector('#store-sort');
const grid=document.querySelector('#store-product-grid');
const cards=grid?[...grid.querySelectorAll('[data-product-card]')]:[];
let activeFilter=location.hash.slice(1)||'all';
const applyFilters=()=>{
  const query=(search?.value||'').toLocaleLowerCase('es').trim();let visible=0;
  cards.forEach(card=>{const show=(activeFilter==='all'||card.dataset.category===activeFilter)&&(!query||card.dataset.name.includes(query));card.hidden=!show;if(show)visible++;});
  document.querySelector('[data-result-count]')?.replaceChildren(String(visible));
  document.querySelector('.store-no-results')?.toggleAttribute('hidden',visible>0);
  document.querySelectorAll('[data-filter]').forEach(button=>button.classList.toggle('is-active',button.dataset.filter===activeFilter));
};
const sortCards=()=>{if(!grid)return;const mode=sort.value;const sorted=[...cards].sort((a,b)=>mode==='price-asc'?a.dataset.price-b.dataset.price:mode==='price-desc'?b.dataset.price-a.dataset.price:mode==='name'?a.dataset.name.localeCompare(b.dataset.name,'es'):0);sorted.forEach(card=>grid.append(card));};
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{activeFilter=button.dataset.filter;history.replaceState(null,'',activeFilter==='all'?location.pathname:`#${activeFilter}`);applyFilters();}));
search?.addEventListener('input',applyFilters);sort?.addEventListener('change',sortCards);
document.querySelector('[data-clear-store-filters]')?.addEventListener('click',()=>{activeFilter='all';search.value='';applyFilters();});
document.querySelector('[data-mobile-filters]')?.addEventListener('click',()=>document.querySelector('.store-filters')?.classList.toggle('is-open'));

document.querySelector('[data-cart-whatsapp]')?.addEventListener('click',()=>{
  if(!cart.length){location.href='/tienda/productos';return;}
  const lines=cart.map(line=>{const item=product(line.id);return `• ${item.name} × ${line.qty} — ${money(item.price*line.qty)}`;}).join('\n');
  const message=`Hola, equipo Moksha. Me gustaría solicitar esta selección de la tienda:\n\n${lines}\n\nSubtotal: ${money(total())}\n\nQuisiera confirmar disponibilidad y entrega.`;
  open(`https://wa.me/573113970708?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer');
});
renderCart();applyFilters();
