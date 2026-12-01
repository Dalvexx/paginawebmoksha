import http from 'node:http';
http.createServer((req,res)=>{res.writeHead(307,{Location:'http://127.0.0.1:4174'+req.url,'Cache-Control':'no-store'});res.end();}).listen(4173,'127.0.0.1',()=>console.log('La dirección antigua abre la web integrada en 4174.'));
