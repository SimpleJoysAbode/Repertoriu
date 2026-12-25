'use strict';
(function build(){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
 const root=path.resolve(__dirname,'..'),src=path.join(root,'web'),out=path.join(root,'dist'),local=process.argv.includes('--local');
 const url=local?'':String(process.env.SUPABASE_URL||'').replace(/\/+$/,''),key=local?'':String(process.env.SUPABASE_PUBLISHABLE_KEY||'');
 function publicKey(k){if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k))return true;try{return JSON.parse(Buffer.from(k.split('.')[1],'base64url').toString()).role==='anon'}catch{return false}}
 if(!local&&(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!publicKey(key)))throw Error('Production requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (public anon key only). Use --local for evaluation.');
 function crc32(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
 function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([len,name,data,crc])}
 function icon(size){
  const raw=Buffer.alloc(size*(size*3+1)),colors=[[48,54,48],[255,255,255],[119,125,112]];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const X=(x+.5)/size*512,Y=(y+.5)/size*512;
   const side=X<256?X:512-X,u=(side-112)/144,top=145-16*Math.sin(Math.PI*u)+28*u;
   let c=0;
   if(side>=112&&side<=256&&Y>=top&&Y<=top+222)c=1;
   if(c===1){if(Math.abs(X-256)<4)c=2;else if(side>146&&side<226){const t=(side-146)/80;for(const offset of [55,105,155])if(Math.abs(Y-(top+offset+4*Math.sin(Math.PI*t)))<4)c=2}}
   const pos=y*(size*3+1)+1+x*3;for(let i=0;i<3;i++)raw[pos+i]=colors[c][i]
  }
  const h=Buffer.alloc(13);h.writeUInt32BE(size,0);h.writeUInt32BE(size,4);h[8]=8;h[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
 }
 fs.rmSync(out,{recursive:true,force:true});fs.cpSync(src,out,{recursive:true});fs.writeFileSync(path.join(out,'config.js'),'globalThis.REPERTORIU_CONFIG = Object.freeze('+JSON.stringify({url,key})+');\n');
 for(const n of [192,512])fs.writeFileSync(path.join(out,'icon-'+n+'.png'),icon(n));
 const hash=crypto.createHash('sha256');function hashDir(dir,prefix=''){for(const f of fs.readdirSync(dir).sort()){const p=path.join(dir,f),rel=prefix+f;if(fs.statSync(p).isDirectory())hashDir(p,rel+'/');else{hash.update(rel);hash.update(fs.readFileSync(p))}}}hashDir(out);const version=hash.digest('hex').slice(0,16),swFile=path.join(out,'sw.js');
 fs.writeFileSync(swFile,fs.readFileSync(swFile,'utf8').replace(/repertoriu-shell-static-[^']+/, 'repertoriu-shell-'+version));
 console.log('Built '+(local?'local evaluation':'authenticated cloud')+' app: dist/ ('+version+')');
})();
