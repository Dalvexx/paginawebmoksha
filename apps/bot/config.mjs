// Configuración del bot. Todo llega por variables de entorno (ver README.md).
const env=process.env;
const list=value=>String(value||'').split(',').map(x=>x.replace(/\D/g,'')).filter(x=>x.length>=10);

export const config={
  port:Number(env.BOT_PORT||4320),
  host:env.BOT_HOST||'0.0.0.0',
  webhookToken:env.BOT_WEBHOOK_TOKEN||'',
  dataDir:env.BOT_DATA_DIR||new URL('./data/',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'),
  evolution:{url:(env.EVOLUTION_URL||'http://evolution_api:8080').replace(/\/+$/,''),key:env.EVOLUTION_KEY||'',instance:env.EVOLUTION_INSTANCE||''},
  // Mientras esté lleno, el bot solo responde a estos números (fase de pruebas).
  allowed:list(env.BOT_ALLOWED),
  team:list(env.BOT_TEAM_NOTIFY),
  cmr:{url:(env.CMR_URL||'http://127.0.0.1:4310').replace(/\/+$/,''),host:env.CMR_HOST||'',key:env.MOKSHA_PLATFORM_SERVICE_KEY||''},
  crmPublicUrl:env.CRM_PUBLIC_URL||'https://crm.mokshauniversal.com',
  llm:{url:(env.DEEPSEEK_URL||'https://api.deepseek.com').replace(/\/+$/,''),key:env.DEEPSEEK_API_KEY||'',model:env.DEEPSEEK_MODEL||'deepseek-flash'},
  debounceMs:Number(env.BOT_DEBOUNCE_MS||4000),
  historyLimit:Number(env.BOT_HISTORY||40),
  maxTurnsPerHour:Number(env.BOT_MAX_TURNS_PER_HOUR||20)
};

export function missingConfig(c=config){
  const missing=[];
  if(c.webhookToken.length<16)missing.push('BOT_WEBHOOK_TOKEN');
  if(!c.evolution.key)missing.push('EVOLUTION_KEY');
  if(!c.evolution.instance)missing.push('EVOLUTION_INSTANCE');
  if(c.cmr.key.length<32)missing.push('MOKSHA_PLATFORM_SERVICE_KEY');
  if(!c.llm.key)missing.push('DEEPSEEK_API_KEY');
  return missing;
}
