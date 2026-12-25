'use strict';
globalThis.RCloud = (() => {
 const M=globalThis.RModel, config=globalThis.REPERTORIU_CONFIG||{};
 const url=String(config.url||'').replace(/\/+$/,''),key=String(config.key||'');
 const configured=!!(url&&key);
 function publicKey(k){if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k))return true;if(!/^eyJ/.test(k))return false;try{const p=k.split('.')[1];return JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(p.length/4)*4,'='))).role==='anon'}catch{return false}}
 if(configured&&(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!publicKey(key)))throw Error('Configurație cloud invalidă. Folosește URL-ul proiectului și cheia publică.');
 const sessionKey='repertoriu-session:'+url;
 let session=null,refreshing=null;
 if(configured){try{session=JSON.parse(localStorage.getItem(sessionKey)||'null')}catch{}}
 function save(s){session=s;try{if(s)localStorage.setItem(sessionKey,JSON.stringify(s));else localStorage.removeItem(sessionKey)}catch{}}
 class ApiError extends Error{constructor(status,message){super(message);this.status=status}}
 async function request(path,{method='GET',body,token,headers={}}={}){
  const res=await fetch(url+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined||body instanceof Blob?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:body instanceof Blob?body:JSON.stringify(body),cache:'no-store',credentials:'omit'});
  if(!res.ok){let detail;try{detail=await res.json()}catch{}throw new ApiError(res.status,detail?.message||detail?.msg||detail?.error_description||('HTTP '+res.status))}
  if(res.status===204)return null;return res;
 }
 async function auth(grant,payload){const r=await request('/auth/v1/token?grant_type='+grant,{method:'POST',body:payload});let s=await r.json();if(!s.user?.id||!s.access_token||!s.refresh_token)throw Error('Sesiune invalidă.');s.expires_at=s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600);save(s);return s}
 async function login(email,password){save(null);return auth('password',{email,password})}
 async function token(force=false){if(!session)throw new ApiError(401,'Autentificare necesară.');if(!force&&session.expires_at>Date.now()/1000+60)return session.access_token;
  if(!refreshing)refreshing=auth('refresh_token',{refresh_token:session.refresh_token}).catch(e=>{if([400,401,403].includes(e.status))save(null);throw e}).finally(()=>refreshing=null);
  return (await refreshing).access_token;
 }
 async function authorized(path,options={}){let t=await token();try{return await request(path,{...options,token:t})}catch(e){if(e.status!==401)throw e;t=await token(true);return request(path,{...options,token:t})}}
 async function rpc(name,body={}){return (await authorized('/rest/v1/rpc/'+name,{method:'POST',body})).json()}
 async function library(){let rows=await rpc('repertoriu_library');if(!Array.isArray(rows)||rows.length!==1)throw new ApiError(403,'Contul nu are acces la o bibliotecă.');let r=rows[0];M.validate(r.document);if(!M.isId(r.library_id)||!Number.isSafeInteger(r.revision)||r.revision<0)throw Error('Răspuns cloud invalid.');return r}
 async function commit(libraryId,revision,document){M.validate(document);return rpc('repertoriu_commit',{p_library:libraryId,p_revision:revision,p_document:document})}
 function filePath(libraryId,id){if(!M.isId(libraryId)||!M.isId(id))throw Error('Identificator audio invalid.');return '/storage/v1/object/repertoriu-audio/'+libraryId+'/'+id}
 async function upload(libraryId,a,blob){if(blob.size!==a.size)throw Error('Dimensiune audio incompatibilă.');const path=filePath(libraryId,a.id);
  try{await authorized(path,{method:'POST',body:blob,headers:{'Content-Type':a.mime,'x-upsert':'false'}})}
  catch(e){if(![400,409].includes(e.status))throw e;const existing=await download(libraryId,a);if(existing.size!==blob.size||!await equalBlob(existing,blob))throw Error('Există un fișier audio diferit cu același identificator.')}
 }
 async function equalBlob(a,b){if(a.size!==b.size)return false;const h=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',await x.arrayBuffer()));const x=await h(a),y=await h(b);return x.every((v,i)=>v===y[i])}
 async function download(libraryId,a){const path=filePath(libraryId,a.id).replace('/object/','/object/authenticated/');const res=await authorized(path);let blob=await res.blob();if(blob.size!==a.size)throw Error('Fișierul audio este incomplet.');return new Blob([blob],{type:a.mime})}
 async function logout(){try{if(session&&navigator.onLine)await authorized('/auth/v1/logout',{method:'POST'})}finally{save(null)}}
 const current=()=>session?.user||null;
 return {configured,url,current,login,logout,library,commit,upload,download,ApiError};
})();