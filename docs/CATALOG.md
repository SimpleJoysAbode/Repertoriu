# Catalog comun Resurse Creștine

Sursă: https://www.resursecrestine.ro/programe-crestine/136877/cantarile-de-pe-resurse-crestine-in-format-open-song-24-603-cantari
Condiții: https://www.resursecrestine.ro/index.php/termeni-si-conditii
Licența declarată de site: https://creativecommons.org/licenses/by-nc-sa/3.0/
Site-ul avertizează că unele materiale încărcate de colaboratori pot să nu aibă permisiunea titularului. Publicarea în GitHub necesită verificarea drepturilor pentru materialele incluse. Nu se includ fișiere audio de pe site.

## Stare
Manifestul inițial are 0 cântări și starea awaiting-source. Arhiva originală nu a fost descărcată: site-ul solicită verificare manuală. Nu confunda implementarea catalogului cu publicarea colecției.

## Publicare centrală
1. Descarcă arhiva OpenSong pentru proiecție de pe pagina oficială.
2. Verifică drepturile de redistribuire. Creează o listă UTF-8 cu numele exacte ale fișierelor autorizate, câte unul pe linie.
3. Rulează local, din rădăcina repository-ului:

    python3 scripts/catalog_import.py /cale/cantari.zip --approved-list approved.txt

   Opțiunea --all-reviewed este destinată exclusiv unei arhive ale cărei materiale sunt toate verificate pentru publicare. Nu publica arhiva neverificată.
4. Verifică raportul (număr fișiere, valide, duplicate, omise, erori), autorii și metadatele.
5. Testează cu python3 tests/catalog_import_test.py și npm test. Commit-uiește manifestul și directorul versiunii din web/catalog/ în main; publică același arbore web/ pe gh-pages. Nu include datele personale sau credențiale.
6. Aplicația citește automat manifestul și indexul de pe GitHub Pages. Versurile se încarcă pe segmente, cu SHA-256, și sunt păstrate local pentru acces offline. Butonul Salvează tot catalogul offline descarcă toate segmentele disponibile.

## Formate și limite
ZIP standard, maximum 160 MiB comprimat, 320 MiB dezarhivat, 50.000 fișiere, 512 KiB per XML. Se păstrează autor, copyright, gamă, categorii, număr, CCLI și ordinea de prezentare. Formatul textului este adaptat pentru Repertoriu, iar duplicatele de titlu normalizat și versuri sunt eliminate. Segmente de maximum 200 cântări și 2 MiB. Ordinea strofelor trebuie verificată. Conversia nu garantează validitatea licențelor individuale.

Importul local rămâne opțional. Cântările adăugate în repertoriu, înregistrările, notițele și istoricul nu sunt incluse în catalogul public. Configurarea actuală a datelor personale rămâne locală; sincronizarea privată necesită un backend autentificat.

## Interfață unificată (0.5)
Colecția apare în lista principală Cântări; nu este necesară adăugarea manuală dintr-un catalog. Deschiderea unei cântări centrale creează o copie editabilă în biblioteca personală, fără a marca o interpretare. Copia păstrează atribuirea, poate fi editată, folosită în programe și arhivată. Cântările personale și cele din colecție apar împreună; duplicatele după ID sursă sunt ascunse. Administrarea arhivei locale și descărcarea integrală offline rămân în Setări → Administrare colecție. Căutarea versurilor se aplică materialelor salvate local, iar indexul central caută titlu, autor și număr. Catalogul central rămâne gol până la furnizarea fișierelor autorizate.

## Colecția furnizată (0.6)
Arhiva utilizatorului conține 25.967 fișiere. Procesare: 25.944 cântări distincte, 236 XML reparate, 21 duplicate, două fără versuri. Game, categorii și câmpuri copyright nu sunt completate în sursă. Versiunea comprimata are 8.776.001 bytes, SHA-256 7d0ea38243fac7fae04fa31a306ad6e845b6d5593ae977892e425c2476df94a3. Fișierul așteptat este repertoriu-cantari.json.gz în ramura catalog-data, independentă de main și gh-pages. Aplicația verifică hash-ul, decomprimă gzip, validează înregistrările, construiește indexul inclusiv pentru versuri și salvează arhiva integrală în cache dacă browserul permite. Numerele catalogului sunt atribuite în ordinea pachetului, iar ID-urile sursei și autorii se păstrează. Datele personale nu sunt publicate. Publicarea fișierului trebuie efectuată numai pentru conținutul cu drept de redistribuire. Fișierul binar nu este încă în repository; încărcarea prin interfața GitHub este necesară. După încărcarea fișierului exact, nu este necesară o nouă publicare Pages sau un import manual pe fiecare dispozitiv.

## Fidelitate față de arhiva originală (0.9.5)
Versurile din pachetul verificat prin SHA-256 nu sunt corectate automat. Căutarea poate normaliza textul doar pentru indexare, iar titlurile pot fi ajustate pentru afișare. Marcajele de repetare rămân literale, fără a deduce numărul repetărilor. Copiile locale modificate de utilizator rămân distincte; originalul poate fi încărcat explicit în formularul Editează. Verificarea comparativă a arhivei originale este disponibilă prin `python3 scripts/audit_source.py original.zip repertoriu-cantari.json.gz`. Nu necesită republicarea arhivei sau modificarea drepturilor de utilizare.
