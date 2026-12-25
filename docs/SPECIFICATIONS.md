# Repertoriu — specificații produs
Status: cerințe inițiale, 25 decembrie 2026. Numele este provizoriu.

## Scop
Caiet digital privat de cântări creștine pentru 2–3 persoane. Interfață în română, optimizată pentru iPhone, iPad, Android și desktop; PWA propusă, instalabilă pe ecranul principal.

## Cerințe confirmate
- Bibliotecă fără limită artificială de cântări; titlu, număr automat stabil, versuri editabile, gamă, categorii multiple.
- Căutare după titlu, sortare alfabetică și numerică, filtrare pe categorii.
- Font ajustabil; strofe și refren diferențiate subtil, inclusiv indicații de repetare. Acorduri opționale, ascunse implicit, comutator discret.
- Design elegant, compact, minimalist, fără spațiu irosit sau culori stridente. Branding final după primirea arhivei ZIP.
- Programe pregătite înainte de slujbă, cu listă ordonată de cântări.
- Istoric al interpretărilor efective: dată, biserică/locație, cântare. Marcarea explicită ca interpretată; ultima interpretare în detaliile cântării; listă de cântări interpretate recent, distinctă de cele deschise recent.
- Înregistrări personale și negative instrumentale opționale, asociate cântărilor. Redare în fundal inițiată explicit.
- Separare strictă a audio de versuri: fără autoplay, fără redare la deschiderea cântării, fără trecere automată la următorul audio. Secțiune audio separată, confirmare explicită înainte de redare, indicator de redare și oprire accesibilă. Mod slujbă fără controale de pornire audio.

## Propuneri de validat
- Căutare în versuri și fără diacritice; favorite; note; import text; backup; coș de gunoi; istoric editări.
- Offline pentru versuri și audio selectat; sincronizare la reconectare; menținere ecran aprins unde este suportată.
- Mai multe fișiere audio per cântare, tipuri distincte (voce proprie, referință, negativ), gamă și durată; MP3/M4A/WAV în funcție de compatibilitate.
- Programe cu dată, locație, ordine, gamă specifică și stare; confirmarea individuală a cântărilor efectiv interpretate.
- Bibliotecă comună sau materiale personale: de confirmat. Înregistrare cu versurile vizibile: de confirmat. Utilizarea negativelor în slujbă versus repetiții: de confirmat.
- Derulare automată, transpunere și export PDF: opționale.

## Arhitectură propusă (nu este încă implementată)
GitHub privat pentru cod și documentație; PWA responsive; backend autentificat pentru date și audio privat (Supabase candidat, nu decizie finală). Fără tokenuri secrete în client. Acces numai utilizatorilor invitați, verificat server-side. Date locale pentru offline, strategie explicită de conflicte la sincronizare. Nu se publică versuri sau audio în GitHub Pages public. Costul și limitele de stocare se verifică înainte de alegerea furnizorului.

## Model conceptual
Song(id, number, title, key, structuredLyrics, notes, timestamps); Category; SongCategory; Program(date, location, status); ProgramSong(order, keyOverride); Performance(songId, date, location, optionalProgramId); AudioAsset(songId, type, title, key, storagePath, duration); User/LibraryMembership. Ultima interpretare derivată din Performance, nu din accesări.

## Criterii de acceptare
1. Creare/editare/căutare/filtrare cântări cu categorii multiple; numărul nu se schimbă la sortare.
2. Versurile rămân lizibile la fonturi diferite, pe ecrane mici și mari; refren distinct; acorduri ascunse implicit.
3. Programul planificat nu intră în istoric până la confirmarea interpretării. Ultima interpretare reflectă data reală, inclusiv înregistrări retrospective.
4. Nicio navigare, căutare, deschidere de cântare sau schimbare de program nu pornește audio. Redarea necesită alegerea explicită a fișierului și confirmare. Testare pe Safari iOS și alte browsere.
5. Utilizator neautorizat nu poate citi sau modifica date ori accesa fișiere audio private.
6. Teste reale pe iPhone, iPad și desktop înainte de lansare; compatibilitatea microfonului, redării în fundal și offline trebuie verificată.

## Etape
1. Branding și prototip responsive.
2. Bibliotecă și editor.
3. Programe și istoric.
4. Audio și protecții de redare.
5. Autentificare, sincronizare, offline și backup.
6. Testare și deployment privat.

Documentul reflectă discuțiile de până acum; propunerile nu reprezintă decizii finale. Nu include încă cod funcțional.
