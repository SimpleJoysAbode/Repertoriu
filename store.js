'use strict';
globalThis.RStore = (() => {
 const M=globalThis.RModel;
 let connection;
 function open(){return connection ||= new Promise((resolve,reject)=>{
  const r=indexedDB.open('repertoriu-v2',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('states');r.result.createObjectStore('audio')};
  r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result)};
  r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Închide celelalte file ale aplicației.'));
 })}
 function request(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
 async function read(store,key){const db=await open();return request(db.transaction(store).objectStore(store).get(key))}
 const audioKey=(scope,id)=>scope+'/'+id;
 function fresh(){return {data:M.empty(),base:M.empty(),revision:0,stamp:null}}
 async function state(scope){const s=await read('states',scope);if(!s)return fresh();M.validate(s.data);M.validate(s.base);return s}
 async function write(scope,s,expected,blobs=[]){
  M.validate(s.data);M.validate(s.base);const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['states','audio'],'readwrite'),st=tx.objectStore('states'),au=tx.objectStore('audio');
    let err,stamp=M.id(),r=st.get(scope);
    r.onsuccess=()=>{if((r.result?.stamp||null)!==expected){err=Error('Biblioteca a fost modificată într-o altă filă. Reîncarcă pagina înainte de a continua.');tx.abort();return}
     st.put({...s,stamp},scope);for(const {id,blob} of blobs)au.put(blob,audioKey(scope,id))};
    tx.oncomplete=()=>resolve({...s,stamp});tx.onabort=()=>reject(err||tx.error||Error('Salvarea a fost anulată.'));tx.onerror=()=>{};
  })
 }
 async function putAudio(scope,id,blob){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('audio','readwrite');tx.objectStore('audio').put(blob,audioKey(scope,id));tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Salvare audio eșuată.'))})}
 const getAudio=(scope,id)=>read('audio',audioKey(scope,id));
 async function removeScope(scope){const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction(['states','audio'],'readwrite');t.objectStore('states').delete(scope);const c=t.objectStore('audio').openCursor(IDBKeyRange.bound(scope+'/',scope+'/\uffff'));c.onsuccess=()=>{const v=c.result;if(v){v.delete();v.continue()}};t.oncomplete=resolve;t.onabort=()=>reject(t.error)})}
 return {state,write,putAudio,getAudio,removeScope};
})();