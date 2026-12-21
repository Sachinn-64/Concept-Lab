import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {isSnapshot,validId} from '../src/lab/model.ts';

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.ico':'image/x-icon','.ttf':'font/ttf','.woff2':'font/woff2'};
function send(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

export function makeServer(file, staticRoot) {
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 2000;
    CREATE TABLE IF NOT EXISTS experiments (
      owner TEXT NOT NULL, id TEXT NOT NULL, created INTEGER NOT NULL, snapshot TEXT NOT NULL,
      PRIMARY KEY (owner,id)
    ) STRICT;`);
  const put=db.prepare('INSERT INTO experiments VALUES(?,?,?,?) ON CONFLICT(owner,id) DO NOTHING');
  const remove=db.prepare('DELETE FROM experiments WHERE owner=? AND id=?');
  const list=db.prepare('SELECT snapshot FROM experiments WHERE owner=? ORDER BY created DESC,id DESC');
  const server=createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    try {
      const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(path==='/api/health')return send(res,200,{status:'ok'});
      if(path==='/api/sync'){
        const origin=req.headers.origin;
        if(origin && /^http:\/\/(localhost|127\.0\.0\.1):8090$/.test(origin)) {
          res.setHeader('Access-Control-Allow-Origin',origin);
          res.setHeader('Access-Control-Allow-Headers','authorization, content-type');
          res.setHeader('Access-Control-Allow-Methods','POST');
          res.setHeader('Vary','Origin');
        }
        if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
        if(req.method!=='POST')return send(res,405,{error:'POST required'});
        const bearer=req.headers.authorization;
        if(!bearer || !/^Bearer [a-f0-9]{64}$/.test(bearer))return send(res,401,{error:'Missing or invalid notebook key'});
        const owner=createHash('sha256').update(bearer).digest('hex');
        if(req.headers['content-type']?.split(';')[0]!=='application/json')return send(res,415,{error:'JSON required'});
        const chunks=[];
        let size=0;
        for await(const chunk of req){
          size+=chunk.length;
          if(size>256*1024)return send(res,413,{error:'Batch too large'});
          chunks.push(chunk);
        }
        let batch;
        try{batch=JSON.parse(Buffer.concat(chunks).toString());}catch{return send(res,400,{error:'Malformed JSON'});}
        if(!Array.isArray(batch?.put)||!Array.isArray(batch?.remove)||
          batch.put.length+batch.remove.length>400||!batch.put.every(isSnapshot)||!batch.remove.every(validId))
          return send(res,422,{error:'Invalid experiments'});
        db.exec('BEGIN IMMEDIATE');
        try{
          for(const record of batch.put)put.run(owner,record.id,record.created,JSON.stringify(record));
          for(const id of batch.remove)remove.run(owner,id);
          const entries=list.all(owner);
          if(entries.length>200){db.exec('ROLLBACK');return send(res,409,{error:'Notebook full'});}
          db.exec('COMMIT');
          return send(res,200,{entries:entries.map(row=>JSON.parse(row.snapshot))});
        }catch(err){db.exec('ROLLBACK');throw err;}
      }
      if(staticRoot && (req.method==='GET'||req.method==='HEAD')){
        const target=resolve(staticRoot,'.'+(path==='/'?'/index.html':path));
        if(target.startsWith(resolve(staticRoot)+sep)&&!target.includes('\0')){
          const info=await stat(target).catch(()=>null);
          if(info?.isFile()) {
            res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream',
              'Content-Length':info.size,'Cache-Control':target.endsWith('.html')?'no-cache':'public, max-age=3600'});
            if(req.method==='HEAD')res.end();
            else createReadStream(target).on('error',()=>res.destroy()).pipe(res);
            return;
          }
        }
      }
      send(res,404,{error:'Not found'});
    }catch(error){
      if(!res.headersSent)send(res,error instanceof URIError?400:500,{error:'Could not complete request'});
    }
  });
  server.on('close',()=>db.close());
  return server;
}
