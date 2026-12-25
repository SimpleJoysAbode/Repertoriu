'use strict';
const assert=require('node:assert/strict');
require('../web/catalog.js');
const C=globalThis.RCatalog;
assert.equal(C.crc32(new Uint8Array([49,50,51,52,53,54,55,56,57])),0xcbf43926);
assert.equal(C.convertLyrics('[V1]\\n Text\\n[C]\\n Refren'.replace(/\\n/g,'\n')),'[Strofa 1]\nText\n\n[Refren]\nRefren');
assert.equal(C.convertLyrics('[V]\n.G\n Text'),'[Strofa]\n{G}Text');
assert.equal(C.search([{title:'Cântare',author:'Ștefan',number:'1',categories:['Crăciun']}],'cantare stefan','craciun').length,1);
console.log('PASS 4 catalog checks');
