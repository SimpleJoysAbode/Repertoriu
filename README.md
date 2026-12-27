# Laudă

Caiet digital de cântări în limba română, cunoscut anterior ca Repertoriu. PWA pentru iPhone, iPad, Android și desktop. Proiect personal, fără afiliere corporativă.

**Stare:** versiune 0.9.10, PWA publicată prin GitHub Pages. Sincronizarea privată necesită un proiect Supabase configurat; testarea microfonului pe dispozitive fizice și verificarea RLS rămân necesare.

## Pornire locală (fără cont, fără cloud)
Node.js 22+ și Python 3:
```sh
npm run check
npm start
```
Deschide http://127.0.0.1:8080 pe același calculator. Datele rămân în browser (IndexedDB). Nu folosi fișierul HTML direct din Files: PWA, microfonul și service worker necesită HTTPS sau localhost.

## Deployment static direct

Publică directorul `web/` ca site static HTTPS, fără build, la fel ca aplicația Buget zilnic. Pentru GitHub Pages: Settings → Pages → GitHub Actions, apoi workflow-ul `Publish Repertoriu static site`. Pentru Cloudflare Pages: branch `main`, framework `None`, build `exit 0`, output `web`. Datele rămân locale până la configurarea backend-ului. Site public: https://simplejoysabode.github.io/Repertoriu/ .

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

## Biblioteca unică de cântări
Cântări prezintă direct colecția centrală și cântările personale, fără import sau catalog separat în fluxul normal. La deschidere, o cântare din sursă primește automat o copie editabilă locală; modificările înlocuiesc afișarea originalului, iar arhivarea ascunde originalul. Adaugă creează o cântare proprie. Programele pot alege din întreaga bibliotecă. Atribuirea sursei se păstrează. Modificările sunt locale până la configurarea backend-ului privat; nu publicăm automat date personale în GitHub. Căutarea include titluri și autori din index, respectiv versurile deja salvate local.

## Catalog Resurse Creștine
Catalogul comun este servit direct din GitHub Pages, cu index automat și versuri încărcate pe segmente. Arhiva originală nu este încă disponibilă pentru importul central; manifestul public este gol. Vezi [ghidul de import și condițiile de licențiere](docs/CATALOG.md). Importul local opțional rămâne disponibil.

Versiunea 0.6 acceptă pachetul comprimat din ramura `catalog-data`. Aplicația îl încarcă automat, verifică hash-ul și permite căutarea în toate versurile. Pachetul trebuie încărcat în acea ramură; nu publica date private.

## Urmărirea strofelor în modul slujbă
Apasă Microfon pentru a autoriza accesul și a porni automat modelul local (prima utilizare poate necesita descărcarea fișierelor în browser). Nu este necesară instalarea altui program. Motorul browserului se alege explicit din Motor; acesta poate procesa audio prin serviciul furnizorului. Urmărirea selectează numai strofe/refrene, păstrează poziția la ambiguitate și nu modifică versurile. Oprirea, ieșirea din modul slujbă și ascunderea aplicației eliberează microfonul.
