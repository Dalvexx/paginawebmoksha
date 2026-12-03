// Evolution API: leer el webhook MESSAGES_UPSERT y enviar textos.
const digits=value=>String(value||'').replace(/\D/g,'');

// Convierte el evento de Evolution en {id, jid, phone, name, text, kind} o null si hay que ignorarlo.
export function parseIncoming(body){
  const event=String(body?.event||'').toLowerCase().replace(/_/g,'.');
  if(event&&event!=='messages.upsert')return null;
  const data=Array.isArray(body?.data)?body.data[0]:body?.data;
  const key=data?.key;
  if(!key||key.fromMe)return null;
  const jid=String(key.remoteJid||'');
  if(!jid||jid.endsWith('@g.us')||jid.endsWith('@broadcast')||jid.endsWith('@newsletter'))return null;
  // WhatsApp puede identificar al contacto con un LID; el número real viene aparte.
  const phone=jid.endsWith('@s.whatsapp.net')?digits(jid):digits(key.remoteJidAlt||key.senderPn||data.senderPn||'');
  const m=data.message||{};
  let text='',kind='text';
  if(m.conversation)text=m.conversation;
  else if(m.extendedTextMessage?.text)text=m.extendedTextMessage.text;
  else if(m.imageMessage){kind='image';text=m.imageMessage.caption||'';}
  else if(m.documentMessage||m.documentWithCaptionMessage){kind='document';const d=m.documentMessage||m.documentWithCaptionMessage?.message?.documentMessage||{};text=d.caption||d.fileName||'';}
  else if(m.audioMessage)kind='audio';
  else if(m.videoMessage){kind='video';text=m.videoMessage.caption||'';}
  else if(m.buttonsResponseMessage)text=m.buttonsResponseMessage.selectedDisplayText||'';
  else if(m.listResponseMessage)text=m.listResponseMessage.title||'';
  else if(m.reactionMessage||m.protocolMessage||m.stickerMessage)return null;
  else kind='other';
  return {id:String(key.id||''),jid,phone,name:String(data.pushName||'').slice(0,80),text:String(text).trim().slice(0,4000),kind};
}

export function evolutionClient({url,key,instance},send=fetch){
  return {
    async sendText(to,text){
      const r=await send(`${url}/message/sendText/${encodeURIComponent(instance)}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:key},body:JSON.stringify({number:to,text}),signal:AbortSignal.timeout(20000)});
      if(!r.ok)throw new Error('Evolution respondió '+r.status+': '+(await r.text().catch(()=>'')).slice(0,200));
      return true;
    },
    async typing(to,ms=1500){
      try{await send(`${url}/chat/sendPresence/${encodeURIComponent(instance)}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:key},body:JSON.stringify({number:to,presence:'composing',delay:ms}),signal:AbortSignal.timeout(10000)});}catch{}
    }
  };
}
