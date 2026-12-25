# Repertoriu

Caiet digital de cântări în limba română. PWA pentru iPhone, iPad, Android și desktop. Proiect personal, fără afiliere corporativă.

**Stare:** versiune 0.2, codul aplicației și configurația backend pregătite. Nu există încă deployment sau proiect Supabase confirmat. Testarea pe dispozitive fizice și verificarea RLS într-un proiect real sunt obligatorii înainte de utilizarea cu date personale.

## Pornire locală (fără cont, fără cloud)
Node.js 22+ și Python 3:
```sh
npm run check
npm start
```
Deschide http://127.0.0.1:8080 pe același calculator. Datele rămân în browser (IndexedDB). Nu folosi fișierul HTML direct din Files: PWA, microfonul și service worker necesită HTTPS sau localhost.

## Deployment static direct

Publică directorul `web/` ca site static HTTPS, fără build, la fel ca aplicația Buget zilnic. Pentru GitHub Pages: Settings → Pages → GitHub Actions, apoi workflow-ul `Publish Repertoriu static site`. Pentru Cloudflare Pages: branch `main`, framework `None`, build `exit 0`, output `web`. Datele rămân locale până la configurarea backend-ului. Nu există încă un URL live confirmat.

## Deployment cu sincronizare cloud
Urmează [ghidul de instalare](docs/DEPLOYMENT.md). Producția necesită Supabase URL și cheie publică. Build-ul de producție refuză configurarea incompletă.
```sh
npm run build
```
Directorul rezultat este `dist/`. Nu publica directorul integral al repository-ului. Nu adăuga date reale, audio sau chei privilegiate în GitHub.

## Funcționalități
- Bibliotecă, titluri și versuri editabile, numerotare automată, gamă, categorii multiple, căutare fără diacritice, favorite, arhivă, de învățat.
- Font ajustabil, strofe/refren, acorduri opționale, mod slujbă fără redare audio.
- Programe, ordine, game specifice, marcarea explicită a interpretărilor și istoric cu dată/locație.
- Audio personal, referință, negativ; import, microfon, confirmare de redare, opțiune explicită pentru ascultare în timpul citirii, oprire la schimbarea cântării și la intrarea în modul slujbă.
- Backup JSON, inclusiv audio opțional, local offline; sincronizare cloud bazată pe revizii cu conflicte explicite.

## Documentație
- [Cerințe](docs/SPECIFICATIONS.md)
- [Design](docs/DESIGN_SYSTEM.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Testare și limitări](docs/QA.md)

## Structură
`web/`: surse PWA; `scripts/`: build fără biblioteci externe; `supabase/`: SQL pentru bibliotecă privată; `tests/`: teste automate și teste browser. `dist/` este generat și nu se comite.

## Teste
`npm run check` pentru sintaxă și regresii. Pentru testele browser, instalează local Playwright: `npm install --no-save @playwright/test`, `npx playwright install chromium webkit`, apoi `npm run test:browser`. Testele browser nu înlocuiesc verificarea fizică pe iPhone/iPad.

## Catalog Resurse Creștine
Descarcă arhiva oficială de pe https://www.resursecrestine.ro/programe-crestine/136877/cantarile-de-pe-resurse-crestine-in-format-open-song-24-603-cantari (prima arhivă, pentru proiecție). În aplicație, Cântări → Catalog Resurse Creștine → alege ZIP-ul din Fișiere → Importă arhiva. Poți căuta titlu/autor/număr, filtra categorii și adăuga cântări selectate în repertoriul personal. Catalogul rămâne local în IndexedDB, fără a publica versurile în repository. Importul nu confirmă licențele individuale; respectă drepturile de utilizare. Arhiva reală nu este inclusă în GitHub și trebuie descărcată de utilizator. ZIP standard (deflate/stored) și fișiere OpenSong XML sunt suportate; alte formate necesită dezarhivare prealabilă. Catalogul se importă separat pe fiecare dispozitiv.
