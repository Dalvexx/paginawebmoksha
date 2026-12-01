import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const launcher=fileURLToPath(new URL('./abrir.ps1',import.meta.url));
const args=['-NoProfile','-ExecutionPolicy','Bypass','-File',launcher,'-NoBrowser',...(process.argv.includes('--cmr')?['-Section','cmr']:[])];
const result=spawnSync('powershell.exe',args,{stdio:'inherit',windowsHide:true});
if(result.error){console.error('No se pudo iniciar Moksha:',result.error.message);process.exitCode=1;}else process.exitCode=result.status??1;
