import {DatabaseSync} from 'node:sqlite';
import {basename} from 'node:path';
import {MySQLDatabase} from './mysql.mjs';
export function connectDatabase(path){
  if(path===':memory:'||process.env.MOKSHA_DB!=='mysql')return new DatabaseSync(path);
  const kind={'moksha.sqlite':'real','demo.sqlite':'demo','access.sqlite':'access','google-sync.sqlite':'google'}[basename(path)];
  if(!kind)throw new Error('En MySQL usa las bases configuradas: moksha, demo, access o google-sync.');
  return new MySQLDatabase(kind);
}
