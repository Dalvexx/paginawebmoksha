// Complete from a same-origin page so the CRM keeps its Strict session cookie.
const ticket=document.body.dataset.ticket;
history.replaceState(null,'','/api/google/callback');
(async()=>{const message=document.querySelector('#google-result');try{
 const me=await fetch('/api/auth/me').then(r=>r.json());if(!me.user)throw Error('Tu sesión del CRM terminó. Vuelve a ingresar y conecta Google de nuevo.');
 const response=await fetch('/api/google/complete',{method:'POST',headers:{'Content-Type':'application/json','x-moksha-request':'local','x-moksha-csrf':me.csrf},body:JSON.stringify({ticket})});const result=await response.json();if(!response.ok)throw Error(result.error||'No se completó la conexión.');message.textContent='Google Calendar conectado. Tus encuentros empezarán a sincronizarse.';
 location.replace('/#settings');
}catch(error){message.textContent=error.message;}})();
