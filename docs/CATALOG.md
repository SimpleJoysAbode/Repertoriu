# Importul colecției Resurse Creștine
Pagina oficială: https://www.resursecrestine.ro/programe-crestine/136877/cantarile-de-pe-resurse-crestine-in-format-open-song-24-603-cantari. Pagina descrie 24.603 cântări și o arhivă de proiecție OpenSong. Numărul real se calculează la import. Descărcarea solicită verificare pe site; nu încercăm să o ocolim. Nu redistribuim arhiva sau versurile prin repository-ul public.

## Utilizare
1. Descarcă arhiva oficială de proiecție și salveaz-o în Fișiere.
2. Cântări → Catalog Resurse Creștine → selectează ZIP (sau XML OpenSong individuale) → Importă arhiva.
3. Catalogul este căutabil offline. Deschide o cântare pentru previzualizare; adaug-o individual sau selectează mai multe (maximum 200 per operațiune).
4. Cântările adăugate se comportă ca cele personale: gamă, categorii, notițe, audio, programe și istoric.
5. Reimportul deduplică în catalog după SHA-256 al titlului normalizat și versurilor. Nu suprascrie cântările personale deja importate, inclusiv editările.

## Limite
ZIP standard, fără criptare sau ZIP64. Maximum 160 MiB arhivă, 320 MiB conținut dezarhivat, 50.000 fișiere, 512 KiB per XML. Deflate necesită browser cu DecompressionStream('deflate-raw'); alternativ dezarhivează în Fișiere. Sunt păstrate autor, copyright, gamă, categorii și ordinea de prezentare dacă există. Ordinea originală este afișată în previzualizare, nu se aplică automat repetarea strofelor. Verifică formatarea cântărilor și licențele individuale. Stocarea locală poate fi ștearsă de browser; catalogul poate fi reimportat. Nu se includ fișiere audio de pe site. Importul complet pe arhiva reală și pe iPhone trebuie validat după descărcare.
