'use strict';
globalThis.RText = (function textFactory(){
 'use strict';
 const map={};
 // Only context-independent Romanian forms, plus grammatical particles in Romanian songs.
 const pairs=`si=și in=în sa=să imi=îmi iti=îți isi=își ma=mă neamuri=neamuri caci=căci cand=când oricand=oricând niciodata=niciodată vreodata=vreodată cate=câte atat=atât atatea=atâtea pana=până dupa=după fara=fără langa=lângă catre=către asa=așa astfel=astfel iata=iată insa=însă intrucat=întrucât incat=încât iarasi=iarăși insusi=însuși insasi=însăși insine=înșine insiva=înșivă insisi=înșiși astazi=astăzi maine=mâine poimaine=poimâine diseara=diseară dimineata=dimineața dimineti=dimineți impreuna=împreună intotdeauna=întotdeauna pretutindeni=pretutindeni inauntru=înăuntru inainte=înainte inapoi=înapoi indepartare=îndepărtare inalt=înalt inaltime=înălțime inaltimi=înălțimi inaltare=înălțare inceput=început inceputul=începutul inceputuri=începuturi intuneric=întuneric intunericul=întunericul intunecat=întunecat intunecata=întunecată mantuitor=mântuitor mantuitorul=mântuitorul mantuitorului=mântuitorului mantuire=mântuire mantuirea=mântuirea mantuit=mântuit mantuiti=mântuiți mantuiesti=mântuiești sfant=sfânt sfinti=sfinți sfintii=sfinții sfintenie=sfințenie sfintire=sfințire sfintit=sfințit preasfant=preasfânt dumnezeiesc=dumnezeiesc cantare=cântare cantari=cântări cantarea=cântarea cantam=cântăm cantati=cântați cantand=cântând cantat=cântat cantarit=cântărit multumesc=mulțumesc multumim=mulțumim multumire=mulțumire multumiri=mulțumiri multumit=mulțumit multumiti=mulțumiți multumind=mulțumind rugaciune=rugăciune rugaciunea=rugăciunea rugaciuni=rugăciuni credintei=credinței nadejde=nădejde nadejdea=nădejdea nadajde=nădejde nadajdea=nădejdea pamant=pământ pamantul=pământul pamantului=pământului cuvant=cuvânt cuvantul=cuvântul cuvantului=cuvântului cuvinte=cuvinte vesnic=veșnic vesnice=veșnice vesnicie=veșnicie vesnicia=veșnicia vesniciei=veșniciei imparat=împărat imparatul=împăratul imparatie=împărăție imparatia=împărăția imparatiei=împărăției biruinta=biruința biruintei=biruinței biruinte=biruințe adevar=adevăr adevarul=adevărul adevarului=adevărului adevarat=adevărat adevarati=adevărați adevarate=adevărate sfarsit=sfârșit sfarsitul=sfârșitul sfarsitului=sfârșitului sfarsind=sfârșind izbavire=izbăvire izbavirea=izbăvirea izbavit=izbăvit izbavitor=izbăvitor izbavitorul=izbăvitorul nascut=născut nascuti=născuți nastere=naștere nasterea=nașterea inviat=înviat inviere=înviere invierea=învierea invierii=învierii invingator=învingător invins=învins infrant=înfrânt infranti=înfrânți indurare=îndurare indurarea=îndurarea indurerat=îndurerat indurerati=îndurerați intelegere=înțelegere inteleg=înțeleg intelegi=înțelegi intelepciune=înțelepciune intelepciunea=înțelepciunea intelept=înțelept intelepti=înțelepți insotire=însoțire insotit=însoțit intalnire=întâlnire intalnit=întâlnit intampinare=întâmpinare intampinat=întâmpinat inchinare=închinare inchinarea=închinarea inchinam=închinăm inchinati=închinați inima=inima inimii=inimii invatator=învățător invatatorul=învățătorul invatatura=învățătura invataturi=învățături invatat=învățat invatati=învățați invatand=învățând incredere=încredere increzator=încrezător increzatori=încrezători increzut=încrezut incercare=încercare incercari=încercări incercat=încercat incercati=încercați asteptare=așteptare astept=aștept astepti=aștepți asteptam=așteptăm asteptati=așteptați asteptand=așteptând asteptat=așteptat sarbatoare=sărbătoare sarbatori=sărbători sarbatoarea=sărbătoarea craciun=Crăciun pacat=păcat pacatul=păcatul pacate=păcate pacatelor=păcatelor pacatos=păcătos pacatosi=păcătoși pacatosul=păcătosul parinti=părinți parintii=părinții parinte=părinte parintelui=părintelui pastorul=păstorul pastorului=păstorului pastori=păstori pasuni=pășuni pasune=pășune lacrimi=lacrimi lacrimile=lacrimile vrajmas=vrăjmaș vrajmasi=vrăjmași vrajmasul=vrăjmașul dusman=dușman dusmani=dușmani ostasi=ostași ostas=ostaș ostasii=ostașii ramas=rămas ramasi=rămași ramane=rămâne ramanei=rămânei ramasese=rămăsese ramanem=rămânem ramaneti=rămâneți ramanand=rămânând rascumparare=răscumpărare rascumparat=răscumpărat rascumparator=răscumpărător rastignit=răstignit rastignire=răstignire raspuns=răspuns raspunde=răspunde raspandire=răspândire raspandit=răspândit stralucire=strălucire straluceste=strălucește stralucitor=strălucitor stralucind=strălucind stralucit=strălucit stralucitoare=strălucitoare stralucitori=strălucitori suferinta=suferința suferinte=suferințe suferintei=suferinței mangaiere=mângâiere mangaierea=mângâierea mangaietor=mângâietor mangaietorul=mângâietorul mangaiat=mângâiat mangaieri=mângâieri mangaiati=mângâiați mangai=mângâi mangaiati=mângâiați umilinta=umilința umilintei=umilinței smerenie=smerenie bunatate=bunătate bunatatea=bunătatea bunatatii=bunătății bunatati=bunătăți fericiti=fericiți fericire=fericire fericirea=fericirea bucurati=bucurați bucurandu=bucurându laudati=lăudați laudam=lăudăm laudand=lăudând laudat=lăudat laude=laude slavit=slăvit slavim=slăvim slaveste=slăvește slaviti=slăviți slavire=slăvire slujiti=slujiți slujitor=slujitor slujitori=slujitori milostiv=milostiv milostivi=milostivi tarie=tărie taria=tăria taramul=tărâmul taram=tărâm tarana=țărâna taranei=țărânei tarani=țărani locuinta=locuința locuinte=locuințe locuintei=locuinței cunostinta=cunoștința cunostinte=cunoștințe cunostintei=cunoștinței cunosti=cunoști cunoastem=cunoaștem cunoasteti=cunoașteți cunoaste=cunoaște cunoastere=cunoaștere recunostinta=recunoștința recunostintei=recunoștinței recunoscatori=recunoscători recunoscator=recunoscător nadejdi=nădejdi marturisire=mărturisire marturisit=mărturisit marturisiti=mărturisiți marturie=mărturie marturia=mărturia marturii=mărturii sfarsituri=sfârșituri sfarsiturile=sfârșiturile putinta=putința neputinta=neputința neputintei=neputinței neputinte=neputințe puteti=puteți stiti=știți stiu=știu stiai=știai stiam=știam stiati=știați stie=știe stii=știi stiind=știind trait=trăit traiti=trăiți traiesc=trăiesc traiesti=trăiești traim=trăim traind=trăind viitor=viitor vieti=vieți vietii=vieții vietile=viețile lumini=lumini luminita=luminița ochisorii=ochișorii lacrimeoare=lăcrimioare pustii=pustii pustiu=pustiu pustietate=pustietate pustietatea=pustietatea indrazneala=îndrăzneala indraznet=îndrăzneț indrazneti=îndrăzneți indrazneste=îndrăznește porunci=porunci porunceste=poruncește porunciti=porunciți curatie=curăție curatia=curăția curatire=curățire curatit=curățit curatiti=curățiți curatenie=curățenie curatenia=curățenia rugati=rugați rugandu=rugându iertati=iertați iertand=iertând despartire=despărțire despartit=despărțit despartiti=despărțiți departare=depărtare departat=depărtat apropiati=apropiați apropiindu=apropiindu suparare=supărare suparat=supărat suparati=supărați tulburati=tulburați zdrobiti=zdrobiți cazut=căzut cazuti=căzuți ridicati=ridicați ridicandu=ridicându coborat=coborât coborati=coborâți coborand=coborând calator=călător calatori=călători calatorie=călătorie carare=cărare carari=cărări cararile=cărările pasari=păsări pasarile=păsările primavara=primăvara flori=flori gradina=grădina gradinii=grădinii gradini=grădini izvor=izvor izvoare=izvoare izvorul=izvorul fantana=fântâna fantani=fântâni fantanii=fântânii furtuna=furtuna furtuni=furtuni furtunii=furtunii valuri=valuri vant=vânt vantul=vântul vanturi=vânturi soarele=soarele zapada=zăpada zapadii=zăpezii zapezi=zăpezi zapezile=zăpezile jertfiti=jertfiți rautate=răutate rautatea=răutatea rautatii=răutății mila=mila miluire=miluire slujba=slujba slujbele=slujbele lucrati=lucrați munciti=munciți odihniti=odihniți odihneste=odihnește odihneasca=odihnească iubiti=iubiți iubesti=iubești iubeste=iubește iubindu=iubindu iubind=iubind iubirea=iubirea dragalasi=drăgălași copilas=copilaș copilasi=copilași copilul=copilul copilasii=copilașii frati=frați fratii=frații fratilor=fraților surori=surori surioare=surioare surioara=surioara dorinti=dorinți dorinte=dorințe dorintei=dorinței dorintele=dorințele sperante=speranțe sperantei=speranței saraci=săraci saracul=săracul sarac=sărac saracii=săracii saracilor=săracilor bogatie=bogăție bogatia=bogăția bogatii=bogății bogati=bogăți bogat=bogat stapani=stăpâni stapanul=stăpânul stapanului=stăpânului stapanire=stăpânire stapanirea=stăpânirea stapan=stăpân domnului=domnului dumnezeu=dumnezeu domnul=domnul isus=isus iisus=iisus hristos=hristos cristos=cristos`;
 // Remove forms that may require grammatical disambiguation or case decisions.
 const ambiguous=new Set('biruinta suferinta umilinta locuinta cunostinta recunostinta putinta neputinta tarana gradina fantana zapada bogati ramanei dimineata invatatura asculta canta fata viata sfanta slava mila slujba primavara indrazneala diseara craciun sa in cantam laudam asteptam inchinam traim cantati mangai mangaieri ramane parinte pastorul pastori saraci frati iubiti tarie taria stie stii stapani ramasi invatati ramaneti ramanem ridicati bucurati apropiati lucrati rugati iertati slaviti cantarit'.split(' '));
 for(const pair of pairs.split(/\s+/)){const [a,b]=pair.split('=');if(a&&b&&a!==b&&!ambiguous.has(a))map[a]=b}
 const strong=new Set(['dumnezeu','domnul','doamne','isus','iisus','hristos','cristos','suflet','sufletul','mantuitor','mantuitorul','iubire','iubirea','cuvant','rugaciune','credinta','nadejde','dragoste','pacat','cerul','ceruri','pentru','aceasta','acesta','aceste','noastre','noastra','voastre','voastra','acolo','aici','acum','nici','mereu','caci','cand','impreuna','fiecare','acela','aceea','trebuie','numai','toate','toata','lumea','glasul','inima']);
 function romanian(s){const w=(String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/\p{L}+/gu)||[]);let hits=0,distinct=new Set();for(const x of w)if(strong.has(x)){hits++;distinct.add(x)}return distinct.size>=3||distinct.size>=2&&hits>=5||/[ăâîșțşţ]/i.test(s)&&distinct.size>=1}
 const caseLike=(old,v)=>old===old.toUpperCase()?v.toUpperCase():old[0]===old[0].toUpperCase()?v[0].toUpperCase()+v.slice(1):v;
 function base(s,ro=true){let t=String(s??'').normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\u200b\u200c\u200d\ufeff\u00ad]/g,'').replace(/\u00a0/g,' ').replace(/\x80\x99/g,'’').replace(/\x80\x93/g,'–').replace(/\x80\x9c/g,'“').replace(/\x80\x9d/g,'”').replace(/-\x93n/g,'-’n').replace(/\x93/g,'“').replace(/\x94/g,'”').replace(/([ăâîșțşţ])\x83/gi,'$1').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g,'');
  if(ro)t=t.replace(/[şţŞŢ]/g,c=>({'ş':'ș','ţ':'ț','Ş':'Ș','Ţ':'Ț'}[c]));return t
 }
 function restore(s,ro){if(!ro)return s;
  return s.split(/(\{[^}]*\}|https?:\/\/\S+|\[[^\]\n]*\])/gu).map((part,i)=>{
   if(i%2)return part;
   let t=part.replace(/\p{L}+/gu,w=>{const low=w.toLowerCase(),v=map[low];return v?caseLike(w,v):w});
   const context=(re,replacement)=>{t=t.replace(re,(whole,word,rest)=>caseLike(word,replacement)+rest)};
   context(/\b(sa)(\s+(?:ne|te|mă|vă|îți|îmi|își|fie|fim|fiu|fiți|pot|poți|poată|vin|vină|merg|mergi|mergem|fac|faci|facem|am|ai|aibă|știu|știi|știe|dau|dai|dea|duc|duci|aduc|rămân|rămâi|rămână|ajung|ajungă|trăiesc|trăiești|iubesc|iubești|cred|crezi|creadă|văd|vadă|vedem|spun|spui|spună|cânt|cânți|cânte|strig|lupt|plâng|cer|ceri|iert|ierți|uit|uiți|simt|simți)(?!\p{L}))/giu,'să');
   context(/\b(in)(\s+(?:cer(?:uri|ul)?|lume|lumea|viață|viața|inimă|inima|suflet|sufletul|pace|har|credință|credința|rugăciune|rugăciunea|dragoste|iubire|Dumnezeu|Domnul|Isus|Hristos|Tine|mine|noi|voi|ea|el|ei|adunare|biserică|casa|casă|țara|țară|veci|zori|noapte|zi|ziua|întuneric|lumină|lumina|necaz|durere|pustiu|locul|mâna|fața|slava|slavă|brațele|calea|drumul|vreme|timp)(?!\p{L}))/giu,'în');
   for(const [w,def,indef] of [['viata','viața','viață'],['credinta','credința','credință'],['biruinta','biruința','biruință'],['suferinta','suferința','suferință']]){
    context(new RegExp('\\b('+w+')(\\s+(?:mea|ta|sa|lui|ei|noastră|noastra|voastră|voastra|lor|aceasta|această|de azi|cea nouă)(?!\\p{L}))','giu'),def);
    t=t.replace(new RegExp('\\b(o|fără|fara|deplină|deplina|multă|multa|nouă|noua)\\s+('+w+')\\b','giu'),(whole,prefix,word)=>prefix+' '+caseLike(word,indef));
   }
   return t
  }).join('')
 }
 function heading(s){const t=s.trim();let m=t.match(/^\[Strofa\s*[-–]\s*([VCBPTS])(\d*)\.?\]$/i);if(!m)return t;return '['+({V:'Strofa',C:'Refren',B:'Punte',P:'Pre-refren',T:'Final',S:'Secțiune'}[m[1].toUpperCase()])+(m[2]?' '+m[2]:'')+']'}
 function legacyLyrics(s,ro,advanced=true){
  const restored=restore(base(s,ro),ro);const v=advanced?restored.replace(/\[\s*:\s*([^\]\n]+?)\s*:\s*\]/g,'/: $1 :/').replace(/^[ \t]*[-–][ \t]*atunci\b/gim,'atunci'):restored;let out=[],active=false;
  for(let l of v.split('\n')){l=l.trimEnd();if(/^\s*\[[^\]]+\]\s*$/.test(l)){const h=heading(l),bad=h.match(/^\[Strofa\s*[-–]\s*(.+)\]$/i);if(advanced&&bad){out.push(restore(bad[1],ro).replace(/\bviată\b/gi,w=>caseLike(w,'viață')));active=true;continue}out.push(h);active=false;continue}
   const r=l.match(/^\s*(?:R\s*[:.]|Refren\s*:)\s*(.*)$/i);if(r){if(!active&&/^\[Strofa[^\]]*\]$/.test(out.at(-1)||''))out.pop();if(out.length&&out.at(-1)!=='')out.push('');out.push('[Refren]');if(r[1])out.push(r[1]);active=!!r[1];continue}
   out.push(l);if(l.trim())active=true
  }
  return out.join('\n').replace(/\n{3,}/g,'\n\n').trim()
 }
 const prefixIds=new Set('157106 151840 156915 151841 156989 151842 156985 151845 156910 152064 156911 152066 156912 152067 156913 152068 152069 152077 152071 152078'.split(' '));
 function stripNumber(s,sourceId=''){let t=String(s??'').trim();if(prefixIds.has(String(sourceId)))t=t.replace(/^\d{1,4}(?:[.)\-:]|\s)+\s*/,'');else t=t.replace(/^0\d{1,3}(?:[.)\-:]|\s)+\s*/,'').replace(/^\d{1,4}[.)\-:]\s+(?=\p{L})/u,'');return t.trim()||String(s??'').trim()}
 function isPlaceholderTitle(s){const t=String(s??'').trim();return !/[\p{L}\p{N}]/u.test(t)||/^\[?\s*(?:unnamed|untitled|null|undefined|none|n\/a)\s*\]?$/i.test(t)}
 function recoverTitle(r){const ro=romanian(String(r.title??'')+'\n'+String(r.lyrics??''));for(const raw of String(r.lyrics??'').split('\n')){
   if(/^\s*\[[^\]]+\]\s*$/.test(raw))continue;
   const candidate=restore(base(raw,ro),ro).replace(/\{[^}]*\}/g,'').replace(/^\s*(?:\/:|⟲)\s*/,'').replace(/:\//g,'').replace(/\s*[×x]\s*\d+\s*$/i,'').replace(/\s+/g,' ').replace(/[,;:]+\s*$/,'').trim();
   if(/\p{L}/u.test(candidate)&&!isPlaceholderTitle(candidate))return candidate.slice(0,400)
  }
  return 'Cântare fără titlu'
 }
 function cleanTitle(r,ro=romanian(String(r.title??'')+'\n'+String(r.lyrics||'').slice(0,1800))){const title=stripNumber(restore(base(r.title,ro),ro).replace(/\s+/g,' '),r.sourceId);return isPlaceholderTitle(title)?recoverTitle(r):sentenceTitle(title,ro,String(r.sourceId||''))}
 function songTitle(s){if(!s)return '';return s.source?.catalogId?(isPlaceholderTitle(s.title)?recoverTitle(s):s.createdAt!==s.updatedAt?s.title:sentenceTitle(stripNumber(s.title,s.source.sourceId),romanian(s.title+'\n'+String(s.lyrics||'').slice(0,1800)),String(s.source.sourceId||''))):s.title}
 function cleanRecord(r){const ro=romanian(r.title+'\n'+r.lyrics);const optional=x=>/^(?:null|undefined|none|n\/a|-)$/i.test(String(x??'').trim())?'':String(x??'').trim();
  const title=cleanTitle(r,ro);
  return {...r,originalTitle:r.originalTitle??r.title,title,author:base(optional(r.author),ro).replace(/\s+/g,' ').trim(),key:optional(r.key),number:optional(r.number),categories:(r.categories||[]).map(optional).filter(Boolean),lyrics:r.lyrics}
 }
 function repeatDisplay(lines,label=''){const text=lines.join('\n'),matches=[...text.matchAll(/\/:([\s\S]*?):\/(?:[ \t]*(?:[x×][ \t]*(\d+)|(\d+)[ \t]*(?:x|ori)|\((\d+)\)))?/gi)];if(!matches.length)return {lines,count:null};let full=matches.length===1&&text.slice(0,matches[0].index).trim()===''&&text.slice(matches[0].index+matches[0][0].length).trim()===''&&!matches[0][1].includes('/:');if(full){const m=matches[0],count=Number(m[2]||m[3]||m[4]||2);if(count>=2&&count<=100&&m[1].trim())return {lines:m[1].trim().split('\n'),count:/[×x]\s*\d+/i.test(label)?null:count}}let out=text;for(const m of matches.reverse()){if(m[1].includes('/:')||!m[1].trim())continue;const count=Number(m[2]||m[3]||m[4]||2);if(count<2||count>100)continue;out=out.slice(0,m.index)+'⟲ '+m[1].trim()+' ×'+count+out.slice(m.index+m[0].length)}return {lines:out.split('\n'),count:null}}

 function sentenceTitle(title,ro,sourceId=''){
  const exact={'345953':'An după an','315739':'Așa cum sunt la Tine vin','315744':'Când sunt rănit de guri haine','208510':'Dumnezeu m-a creat','6753':'E prezent aici','6639':'Focu-ncercării','313996':'Hai, române','156198':'Iartă-mi păcatul','304525':'Mi-e dor, Isuse drag, de-a Ta prezență','318589':'O, ce tristă-mi este viața','239656':'O, creștine, al tău Tată','318592':'Și-a fost cândva o despărțire'};
  if(exact[sourceId]&&title===title.toUpperCase())return exact[sourceId];
  if(!ro)return title;
  const [head,...rest]=title.split(/(?=\s+-\s+|\s*[\[(])/u),words=head.match(/\p{L}+/gu)||[];
  if(words.length<3||!words.every(w=>w[0]===w[0].toUpperCase()))return title;
  const common=new Set('a ai al ale am an ani ar asta atât atâta au avea avem azi aici acolo adânc ajutor adevăr adevărul apă aproape atotputernic bun bună bucurie cale cânt cântare cântări cer cerul ceri ce ceva cea cel cele cei care cât când câte către căci chiar cine copiii copii copil cred credință cruce cu cum da dar de din dă dacă după drag dragă dor dulce e el ea ești este eu față fără fi fie fost frumos har ia iar ieri iubire iubesc iubirea inimă inima în într înalt la larg le lor lume lumea lucru mare mari mă mai mea meu mi mine mult multă multe ne nici noi nor nou nouă nu o ori pace pâine pas peste pe pentru prin până poate poți pregătit prima refren rău rămas ridică rugăciune să se sfânt sfântă singur singură spre sub sunt suntem sus și te timp toată toate tot toți tu un una unde vă vechi veci veșnic viață vieții viu voie voi vrei zi zile'.split(' '));
  let n=0;return head.replace(/\p{L}+/gu,w=>{n++;return n>1&&common.has(w.toLocaleLowerCase('ro'))?w.toLocaleLowerCase('ro'):w})+rest.join('')
 }
 function legacySourceLyrics(raw,sourceId){
  // Historic 0.9 transformations. Never used for new or displayed lyrics.
  let s=String(raw??'');
  if(String(sourceId)==='250065'){
   s=s.replace(/\bto[țţ]i copii\b/g,m=>m.slice(0,-5)+'copiii')
    .replace(/^fără leagăn/gm,'Fără leagăn')
    .replace(/^([șş]i plângea)/gm,m=>m[0].toUpperCase()+m.slice(1))
    .replace(/^cum i-ardeau/gm,'cum I-ardeau')
    .replace(/(pe fa[țţ][ăa] macii)(?=\s*\n)/g,'$1.')
    .replace(/(a fost Isus s[ăa]rac)(?=\s*\n\s*\/:)/g,'$1,')
    .replace(/(a fost Isus copil)(?=\s*\n\s*\/:)/g,'$1,')
    .replace(/(mieii-n zori, pl[ăa]p[âa]nzii)(?=\s*\n)/g,'$1,');
  }
  return s
 }
 // Source lyrics are immutable unless explicitly edited by the user.
 function lyrics(s){return String(s??'')}
 function sourceLyrics(s){return String(s??'')}
 function legacyVariants(r){
  const original=String(r.lyrics??''),variants=new Set([original]);
  const languages=new Set([romanian(String(r.originalTitle??r.title??'')+'\n'+original),romanian(String(r.title??'')+'\n'+original)]);
  for(const ro of languages){
   const old=legacyLyrics(original,ro,false),later=legacyLyrics(original,ro,true);
   variants.add(old);variants.add(later);
   const corrected=legacySourceLyrics(later,r.sourceId);variants.add(corrected);
   if(String(r.sourceId)==='250065')variants.add(corrected.replace(/^cum I-ardeau/gm,'cum i-ardeau'));
  }
  return [...variants]
 }
 function repeatPlan(lines,label=''){
  // Parse a repeat as a group rather than inserting symbols into a lyric line.
  // An unmatched marker does not imply a number of repetitions.
  const text=lines.join('\n').replace(/\[\s*:/g,'/:').replace(/:\s*\]/g,':/');
  const root={parts:[]},stack=[root];let at=0;
  const top=()=>stack[stack.length-1],push=s=>{if(s)top().parts.push(s)};
  const marks=/\/[ \t]*:|:[ \t]*\/+(?:[ \t]*(?:\([ \t]*(?:[x×][ \t]*(\d+)|(\d+)[ \t]*(?:x|ori)|bis)[ \t]*\)|[x×][ \t]*(\d+)|(\d+)[ \t]*(?:x|ori)|\((\d+)\)))?/gi;
  for(const m of text.matchAll(marks)){
   push(text.slice(at,m.index));at=m.index+m[0].length;
   if(m[0][0]==='/'){const group={parts:[],count:null,uncertain:true};top().parts.push(group);stack.push(group)}
   else if(stack.length>1){const group=stack.pop(),n=Number(m[1]||m[2]||m[3]||m[4]||m[5]||2);group.count=n>=2&&n<=100?n:null;group.uncertain=group.count===null}
   else {
    // A closing marker alone is ambiguous: annotate the preceding text, if any.
    const parts=top().parts,last=parts[parts.length-1];if(typeof last==='string'&&last.trim()){parts.pop();const p=last.lastIndexOf('\n');if(p>=0&&last.slice(0,p))parts.push(last.slice(0,p));parts.push({parts:[last.slice(p+1)],count:null,uncertain:true})}
   }
  }
  push(text.slice(at));
  function normalize(parts){
   let result=[];
   for(let i=0;i<parts.length;i++){let p=parts[i];
    if(typeof p==='string'){
     if(i>0&&typeof parts[i-1]!=='string')p=p.replace(/^[ \t]*\n/,'');
     if(i<parts.length-1&&typeof parts[i+1]!=='string')p=p.replace(/\n[ \t]*$/,'');
     if(!p.trim()&&!p.includes('\n'))continue;
     // Isolated explicit line-end counts are safe. Do not interpret ordinary "de N ori".
     for(const line of p.split('\n')){
      const m=line.match(/^(.*?\S)[ \t]*(?:\([ \t]*(?:([x×])[ \t]*(\d+)|(\d+)[ \t]*(?:x|ori)|bis)[ \t]*\)|[ \t]+[x×][ \t]*(\d+)|[ \t]+(\d+)[ \t]*x)[ \t]*$/i);
      if(m){const n=Number(m[3]||m[4]||m[5]||m[6]||2);if(n>=2&&n<=100){result.push({parts:[m[1]],count:n,uncertain:false});continue}}
      result.push(line);
     }
    }else{
     p={...p,parts:normalize(p.parts)};
     // Common damaged OpenSong pattern: an opener repeated at the last line,
     // with a single closer. Recover one repeated passage, not two nested ones.
     const useful=p.parts.filter(x=>typeof x!=='string'||x.trim());
     const last=useful[useful.length-1];
     if(p.uncertain&&useful.length>1&&typeof last==='object'&&last.count&&useful.slice(0,-1).every(x=>typeof x==='string')){
      p={parts:[...useful.slice(0,-1),...last.parts],count:last.count,uncertain:false,repaired:true};
     }
     if(p.parts.some(x=>typeof x!=='string'||x.trim()))result.push(p)
    }
   }
   // Ignore whitespace-only edges of groups, but preserve blank lines inside text.
   while(result.length&&typeof result[0]==='string'&&!result[0].trim())result.shift();
   while(result.length&&typeof result[result.length-1]==='string'&&!result[result.length-1].trim())result.pop();
   return result
  }
  const parts=normalize(root.parts);
  if(parts.length===1&&typeof parts[0]==='object'&&parts[0].count&&new RegExp('[×x]\\s*'+parts[0].count+'\\b','i').test(label))return parts[0].parts;
  return parts
 }

 function displayTitle(s){return String(s??'').trim().replace(/^\s*0\d[.\s]+/,'').replace(/^[\s"'„“”’‘`]+/,'')}
 function searchText(s){return String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g,' ').trim()}
 return {base,restore,romanian,lyrics,cleanRecord,cleanTitle,stripNumber,isPlaceholderTitle,recoverTitle,songTitle,repeatDisplay,repeatPlan,sentenceTitle,sourceLyrics,legacyVariants,displayTitle,searchText}
})();
