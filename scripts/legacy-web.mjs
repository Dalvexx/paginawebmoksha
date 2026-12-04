import http from 'node:http';

const server=http.createServer((req,res)=>{
  res.writeHead(307,{Location:'http://127.0.0.1:4174'+req.url,'Cache-Control':'no-store'});
  res.end();
});
server.on('error',error=>{
  if(error.code==='EADDRINUSE'){
    console.log('El puerto 4173 ya está en uso. Abre la web de Moksha en http://127.0.0.1:4174/.');
    return;
  }
  console.error('No se pudo iniciar la redirección del puerto 4173:',error.message);
  process.exitCode=1;
});
server.listen(4173,'127.0.0.1',()=>console.log('La dirección antigua abre la web integrada en 4174.'));
