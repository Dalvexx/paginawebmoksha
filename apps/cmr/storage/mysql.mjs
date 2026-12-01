import {Worker,MessageChannel,receiveMessageOnPort} from 'node:worker_threads';
import {mysqlConfig} from './config.mjs';

// Mantiene la API transaccional síncrona existente; la conexión MySQL vive en un worker.
// Cada instancia conserva UNA conexión, incluidos BEGIN, SAVEPOINT y COMMIT.
export class MySQLDatabase{
  constructor(kind){
    this.kind=kind;this.isTransaction=false;this.closed=false;
    const {port1,port2}=new MessageChannel();this.port=port1;
    this.worker=new Worker(new URL('./mysql-worker.mjs',import.meta.url),{workerData:{kind,config:mysqlConfig(),port:port2},transferList:[port2]});
    this.worker.on('error',()=>{this.closed=true;});this.worker.unref();this.port.unref();
    this.call('ping');
  }
  call(operation,sql='',params=[]){
    if(this.closed)throw new Error('La conexión MySQL está cerrada. Reinicia el servidor.');
    const signal=new Int32Array(new SharedArrayBuffer(4));
    this.port.postMessage({operation,sql,params,signal});
    const waited=Atomics.wait(signal,0,0,60000);
    if(waited==='timed-out'){this.closed=true;this.worker.terminate();this.port.close();throw new Error('MySQL no respondió a tiempo; conexión cerrada para evitar reutilizar una transacción incierta.');}
    const response=receiveMessageOnPort(this.port)?.message;
    if(!response)throw new Error('Respuesta MySQL incompleta.');
    if(response.error){const error=new Error(response.error.message);error.code=response.error.code;throw error;}
    return response.value;
  }
  prepare(sql){return {all:(...args)=>this.call('all',sql,args),get:(...args)=>this.call('all',sql,args)[0],run:(...args)=>this.call('run',sql,args)};}
  exec(sql){const result=this.call('exec',sql);if(/^BEGIN/i.test(sql.trim()))this.isTransaction=true;if(/^(COMMIT|ROLLBACK$)/i.test(sql.trim()))this.isTransaction=false;return result;}
  close(){if(this.closed)return;try{this.call('close');}finally{this.closed=true;this.port.close();this.worker.terminate();}}
}
