import {openAuth,needsSetup,createUser} from '../auth.mjs';
import {join} from 'node:path';

let input='';
for await(const chunk of process.stdin){input+=chunk;if(input.length>10000)throw new Error('Entrada demasiado larga.');}
const [name,username,password]=input.replace(/\r/g,'').split('\n');
if(!name||!username||!password)throw new Error('Indica nombre, usuario y contraseña por la entrada privada.');
const db=openAuth(join(process.env.MOKSHA_DATA_DIR||'data','access.sqlite'));
try{
  if(!needsSetup(db))throw new Error('Ya existe un administrador. Gestiona las cuentas desde el panel.');
  const user=await createUser(db,{name,username,password},null,true);
  console.log('Administrador inicial creado: '+user.username);
}finally{db.close();}
