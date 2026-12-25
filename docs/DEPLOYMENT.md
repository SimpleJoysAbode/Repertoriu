# Instalare și deployment privat

## Arhitectura aleasă
GitHub păstrează exclusiv codul și documentația. Supabase stochează biblioteca comună și fișierele audio private; Cloudflare Pages servește fișierele statice ale aplicației prin HTTPS. Codul este static și poate fi vizibil vizitatorilor; datele sunt protejate de autentificare și de regulile RLS. Nu presupune că un repository privat face automat site-ul privat. Dacă este necesară restricționarea accesului și la codul servit, configurează suplimentar un control de acces la hosting.
Costurile și limitele depind de planurile furnizorilor. Nu se activează automat abonamente plătite. Limita inițială a aplicației este 25 MiB/fișier audio, 10 minute/înregistrare și 8 MiB document de metadate cloud. Backup cu audio: 100 MiB binar înainte de codare. Urmărește cota de stocare și trafic.

## Deployment static, fără build (modelul Buget zilnic)
Directorul `web/` este complet și poate fi publicat direct pe un serviciu HTTPS de hosting static. Include manifest, iconițe PNG, service worker și toate scripturile. Nu este necesar Node.js, npm sau Supabase pentru testarea locală pe iPhone.
- Repository: SimpleJoysAbode/Repertoriu (private), branch main.
- Framework: None. Build command: exit 0 (sau gol). Publish/output directory: web.
- Publică exclusiv conținutul web/, nu întregul repository.
- Configurația implicită este local-only; datele introduse pe iPhone nu sunt partajate automat cu iPad-ul sau alt utilizator. Pentru test folosește date demonstrative.
- Pentru actualizări static-only, schimbă versiunea CACHE din web/sw.js odată cu actualizarea fișierelor. Pentru build-urile generate, scriptul calculează automat hash-ul versiunii.
- Dacă folosești GitHub Pages, activează Settings → Pages → Source: GitHub Actions și rulează workflow-ul "Publish Repertoriu static site". Disponibilitatea pentru repo privat depinde de planul GitHub; nu schimba repository-ul în public. Workflow-ul publică numai web/, fără date personale.
- După publicare, deschide URL-ul real în Safari → Partajare → Adaugă pe ecranul principal. Nu folosi linkul de la fișierul GitHub ca web app.
- Pentru sincronizare comună, păstrează procedura Supabase de mai jos. Nu comite parole, tokenuri GitHub sau chei privilegiate.

## 1. Supabase
1. Creează un proiect dedicat pe https://supabase.com/dashboard. Alege o regiune UE disponibilă, dacă este convenabil.
2. Deschide SQL Editor. Rulează integral `supabase/001_init.sql` o singură dată într-un proiect nou.
3. Authentication → configurație: dezactivează înscrierile publice și autentificarea anonimă; păstrează email/password. Creează din dashboard conturile celor 2–3 persoane, cu parole individuale puternice. Aplicația nu implementează înscriere sau resetare self-service în această versiune. Administratorul gestionează recuperarea contului.
4. Adaptează `supabase/002_members.example.sql` doar în SQL Editor, nu comite emailurile reale. Pentru 3 persoane, actualizează lista de emailuri în ambele locuri și numărul așteptat. Rulează o singură dată pentru biblioteca comună.
5. Verifică rezultatele prin `supabase/003_verify.sql`; apoi execută verificările practice din QA.
6. Copiază URL-ul proiectului (https://xxx.supabase.co) și cheia **publishable** (sau legacy anon, dacă este necesar). Nu folosi cheia secretă, service_role, parola bazei de date sau tokenuri GitHub în browser.

## 2. Cloudflare Pages
- Deschide https://dash.cloudflare.com/ → Workers & Pages → Pages → Import an existing Git repository.
- Autorizează Cloudflare GitHub App numai pentru SimpleJoysAbode/Repertoriu.
- Branch de producție: main. Framework: None. Root: rădăcina repository-ului.
- Build command: npm run build
- Build output directory: dist
- Environment variables pentru Production: SUPABASE_URL și SUPABASE_PUBLISHABLE_KEY; NODE_VERSION=22.
- Dezactivează preview deployments pentru ramuri dacă nu sunt folosite.
- Deploy. Folosește URL-ul HTTPS exact furnizat de Cloudflare. Nu inventa un URL înainte de crearea proiectului.
- Testează cu un cont membru și separat cu un cont neautorizat. Nicio bibliotecă nu trebuie să fie disponibilă pentru acesta din urmă.

Referințe:
https://developers.cloudflare.com/pages/get-started/git-integration/
https://developers.cloudflare.com/pages/configuration/build-configuration/
https://supabase.com/docs/guides/auth/general-configuration

## 3. Instalare pe dispozitive
iPhone/iPad: deschide URL-ul HTTPS în Safari, autentifică-te, Partajare → Adaugă pe ecranul principal. Deschide pictograma nouă; poate fi necesară o nouă autentificare. Android/desktop: opțiunea de instalare a browserului, dacă este disponibilă. Nu este necesar App Store.

## 4. Offline și sincronizare
Prima conectare necesită internet. După încărcarea completă, app shell și biblioteca sunt disponibile local. Pentru negative folosește Păstrează offline înainte de slujbă. Testează modul avion. Fără autoplay sau playlist automat. Navigarea la o altă cântare, la altă secțiune sau la modul slujbă oprește audio.
Editările offline se sincronizează la revenirea online; conflictele pe același obiect solicită alegerea versiunii. Numerele provizorii duplicate pot fi renumerotate când două dispozitive adaugă cântări offline. Datele nu se pierd intenționat la o eroare de rețea. Nu șterge datele browserului înainte de export/sincronizare. Logout elimină copia locală aferentă contului de pe dispozitiv. Accesul offline deja descărcat nu poate fi revocat de la distanță imediat: folosește un dispozitiv securizat.

## 5. Backup și operațiuni
Export JSON periodic; include audio unde este posibil și păstrează fișierul privat. Datele locale nu sunt un backup permanent. Restaurarea din interfață este disponibilă în modul local; restaurarea cloud se face administrativ după verificarea formatului și a audio, nu direct peste biblioteca activă. Verifică backup-urile și retenția bazei de date a furnizorului.
Actualizările aplicației se publică prin commituri GitHub. App shell are o versiune derivată din hash-ul build-ului. Închide toate ferestrele aplicației și redeschide după notificarea de actualizare. Pentru revocare: elimină membership și dezactivează contul în Supabase; datele deja descărcate offline pot rămâne pe dispozitiv.
