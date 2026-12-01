import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
await build({entryPoints:[fileURLToPath(new URL('./rich.js',import.meta.url))],bundle:true,format:'esm',minify:true,outfile:fileURLToPath(new URL('../dist/editorial-rich.bundle.js',import.meta.url))});
