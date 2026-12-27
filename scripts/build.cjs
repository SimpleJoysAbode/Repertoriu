'use strict';
(function build(){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const root=path.resolve(__dirname,'..'),src=path.join(root,'web'),out=path.join(root,'dist'),local=process.argv.includes('--local');
 const url=local?'':String(process.env.SUPABASE_URL||'').replace(/\/+$/,''),key=local?'':String(process.env.SUPABASE_PUBLISHABLE_KEY||'');
 function publicKey(k){if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k))return true;try{return JSON.parse(Buffer.from(k.split('.')[1],'base64url').toString()).role==='anon'}catch{return false}}
 if(!local&&(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!publicKey(key)))throw Error('Production requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (public anon key only). Use --local for evaluation.');
 fs.rmSync(out,{recursive:true,force:true});fs.cpSync(src,out,{recursive:true});fs.writeFileSync(path.join(out,'config.js'),'globalThis.REPERTORIU_CONFIG = Object.freeze('+JSON.stringify({url,key})+');\n');
 const hash=crypto.createHash('sha256');function hashDir(dir,prefix=''){for(const f of fs.readdirSync(dir).sort()){const p=path.join(dir,f),rel=prefix+f;if(fs.statSync(p).isDirectory())hashDir(p,rel+'/');else{hash.update(rel);hash.update(fs.readFileSync(p))}}}hashDir(out);const version=hash.digest('hex').slice(0,16),swFile=path.join(out,'sw.js');
 fs.writeFileSync(swFile,fs.readFileSync(swFile,'utf8').replace(/repertoriu-shell-static-[^']+/, 'repertoriu-shell-'+version));
 console.log('Built '+(local?'local evaluation':'authenticated cloud')+' app: dist/ ('+version+')');
})();
