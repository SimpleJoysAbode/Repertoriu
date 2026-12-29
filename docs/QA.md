# QA și criterii de lansare

## Verificări realizate în dezvoltare
11 teste de model au fost executate în runtime JavaScript (generator UUID determinist pentru test). Au trecut. Cele cinci module au fost verificate sintactic. Reexecutarea pe fișierele finale trebuie documentată separat. Testele statice nu demonstrează funcționarea în browser sau securitatea cloud.
Playwright include scenarii de bază pentru Chromium mobile/desktop și WebKit. Rularea este necesară; nu presupune că testele browser au trecut doar pentru că fișierele există.

## Matrice manuală înainte de lansare
| Scenariu | Rezultat așteptat |
|---|---|
| iPhone Safari / PWA, iPad, Android, desktop | fără derulare orizontală, fonturi lizibile, touch targets utilizabile |
| Adaugă 2 cântări, sortează, editează titlu | numerele rămân stabile |
| Caută fără diacritice; filtrează gamă/categorii | rezultate corecte |
| Refren, acorduri, slider | refren distinct, acorduri ascunse inițial, setare font salvată |
| Planifică 5 și marchează 3 | exact 3 intrări în istoric, locație și dată reale |
| Modifică o interpretare retroactivă | ultima interpretare calculată după dată |
| Importă MP3, M4A, înregistrează voce | fișier asociat tipului corect, erorile de format și permisiune sunt vizibile |
| Deschide versuri, caută, treci la altă cântare | fără apel de pornire audio |
| Deschide Audio, anulează confirmarea | sunetul nu pornește |
| Confirmă explicit un negativ, intră în mod slujbă | redare pornește numai la confirmare, apoi se oprește |
| Selectează continuare în versurile aceleiași cântări | redare activă semnalată, oprire disponibilă |
| Înregistrare activă | alte controale blocate; microfonul este oprit la anulare/salvare |
| Închide ecranul / Bluetooth / întrerupere telefonică | verificare fizică iOS; comportamentul browserului poate varia |
| Offline după prima încărcare | versuri/programe disponibile, modificări persistente |
| Audio nedescărcat offline | mesaj explicit; fără redare automată la reconectare |
| Două conturi, editări independente | ambele schimbări se păstrează |
| Două conturi, editare aceleiași cântări | conflict explicit |
| Cont fără membership | nu vede documentul, nu poate descărca/încărca audio |
| Acces anonim la DB/storage | refuz |
| Backup/restore local, audio inclus | titluri, istoric, fișiere și dimensiuni restaurate |
| Logout | copia locală a contului eliminată |

## Limitări acceptate pentru versiunea inițială
- Nu este o aplicație nativă; redarea cu ecran blocat, wake lock și înregistrarea depind de Safari/OS. Nu sunt garantate.
- Audio privat local este stocat în IndexedDB și poate fi eliminat de OS/browser. Nu este criptat suplimentar de aplicație. Nu se oferă redare offline fără descărcare.
- Sincronizarea folosește o singură bibliotecă JSON (adecvată pentru 2–3 utilizatori), nu colaborare în timp real pe caractere.
- Arhivarea păstrează fișierele; curățarea permanentă și orfanii sunt operațiuni administrative.
- Nu există autentificare MFA în interfața actuală, resetare parolă self-service, editor WYSIWYG, transpunere automată, export PDF, import Word/PDF sau istoric complet de versiuni. Acestea rămân îmbunătățiri, nu cerințe confirmate pentru prima versiune.
- Branding adaptat: culori neutre și fonturi de sistem, fără active corporative.

## 0.7 content and UI audit
Fixed native replaceChildren null rendering; stable separate personal P-number labels; Romanian-aware ordering ignoring leading quotes; filters reset; debounced query; safe normalization of cedilla, punctuation and invisible characters; conservative Romanian word restoration, corrected section labels, complete-repeat markers, editable preview correction. Original gzip, source IDs, authored wording outside deterministic corrections, and local personal edits preserved. No claim of complete contextual proofreading. Browser regression results must be checked separately.

0.7.1: Contextual correction avoids blanket substitution of ambiguous possessives and tense forms; protects chord tokens and links. Repeat pairs retain explicit counts, including partial repeats; unmatched markers remain visible for review. Existing edited copies are not overwritten. Full archive validation added to CI using the uploaded catalog branch. Browser tests use a hermetic fixture to avoid dependence on the live 25,944-song dataset during unrelated CRUD tests.

0.8: Source-title prefix cleanup preserves genuine numeric titles; optional number display; explicit verse boundaries; ranking by exact title, title fragments, author and lyrics with bounded typo matching; memoized sorted rows; dedicated worker, prepared IndexedDB index and progressive startup screen; centered worship layout with independent font size and touch-action manipulation; tablet shortcuts. Native Home Screen widgets require Apple Shortcuts or a native WidgetKit extension. Physical iPad touch testing remains outstanding.

0.8.1: Missing source titles are recovered from the first lyric line in the raw index builder, with chord and repetition notation omitted. Revision 081 invalidates only the prepared index; saved personal song IDs, text, notes, favorites and audio are not modified. Full catalog tests now index the original records, rather than only testing pre-corrected records, and reject placeholder titles.

0.9: Opaque safe-area fill, larger labeled tablet rail, reduced-motion-aware transitions, themed filter dialogs and segmented theme choices; explicit Screen Wake Lock toggle with actual lock status; preserve search query, scopes, filters and list scroll, original search aliases after materializing a corrected song; parse repeat passages as groups including damaged paired markers, explicit counts and unknown-count annotations. Source-specific capitalization and plural correction for source ID 250065; musical arrangement and source IDs are preserved. No personal data is cleared. Physical iPad status bar and wake behavior still require device verification.

0.9.1: Reading-first compact interface. Repetitions use small inline counts, with a single faint rule for a multi-line passage; no colored lyric cards. Worship uses one opaque toolbar with 44px minimum touch targets, font steps, screen wake, chords and exit. Library filters are collapsible; iPad portrait uses a full-width song view and landscape retains a split view at larger widths. Catalog revision is deliberately unchanged to reuse the existing validated index; only the application shell assets are versioned. Added browser assertions for the new filter controls and repeat layout. Physical iPad testing remains outstanding.

0.9.2: Constrain intrinsic date input sizing on WebKit and other browsers, use zero-minimum grid tracks, stack History filters below 360px, and display an empty-date prompt while retaining native date pickers. Applies to History, Programs and performance dialogs. Added responsive browser tests for both themes, five viewport widths and date selection/clearing. Catalog index revision remains unchanged.

0.9.3: Automatic PWA updates. Complete shell activates without waiting for clients; updated clients reload automatically when visible and idle, not during worship, recording, playback, dialogs, writes, sync, import, focused inputs or catalog administration. A per-window transient navigation snapshot restores search, filters, selected song and scroll. No user data/index deletion. Previous shell assets remain available. Legacy loaded clients need one ordinary refresh or next opening to acquire the auto-reload listener. iOS may suspend background apps; updates apply on resume. Increment versioned assets for every shell release.

0.9.4: Worship is the primary full-width song action, with an explicit full-screen lyrics description and a subtle active-mode label. Added a persistent opening preference (Details or Worship; Details is the migration/default choice). Opening an existing song from library, program, history or catalog respects the preference. Exiting worship returns to details without disabling the preference. Program next/previous retains the current mode. Song creation/editing stays in details. Existing catalog revision and saved data remain untouched. Added unit and browser regression coverage.

0.9.5: Source lyrics are immutable on load and display. The original ZIP and published gzip SHA-256 hashes match the manifest; source-vs-pack audit matched all 25,944 distinct entries and 115,315 sections. 25,928 match exactly after OpenSong formatting conversion; 16 differ only in whitespace. No wording, spelling, punctuation or capitalization changes in the underlying catalog. Retain literal repeat notation and section markers; no inferred counts or automatic text corrections. Legacy saved copies are restored only when their text matches a known automated transformation and their timestamps show no subsequent edit. Other copies stay local, with an explicit Restore original option. Full-catalog test asserts literal equality and exact section and lyric-line order. No index or personal data reset.

0.9.6: Separate per-library, per-device search/access history with deduplication, bounded storage, independent clearing and resume actions; no retroactive fabricated history and no changes to performance records. Program location autocomplete searches public church name, locality and county, permits manual entries and reuses saved program/performance locations. Initial directory is explicitly incomplete; provenance per record is retained. No personal data is transmitted to directory sources. Catalog and lyrics are unchanged.

Directorul național are un import strict al denumirilor fiscale, cu teste sintetice și verificare a acoperirii înainte de publicare. Nu este un substitut pentru registrul oficial al Cultului.

0.9.7 (experimental live following): the microphone is opt-in, with distinct browser recognition (may use provider servers) and local multilingual Whisper inference (downloads pinned model/runtime; no audio upload by application code). Match distinctive phrases to whole verse/chorus sections, never individual lyric lines. Hold position on ambiguous matches; no invented progression, no automatic song switch. Manual previous/next/tap overrides recognition briefly. Stop capture when hidden, leaving worship, changing songs or rerendering. No audio recording or transcript persistence; original lyric text/index untouched. Unit tests and synthetic mocked browser test cover section recognition, repeated refrains, navigation, manual override and microphone release. Real sung audio, physical iPad, local model download and latency remain to be verified.


0.9.8: Local recognition is the default on supported devices. One explicit microphone tap requests permission and then prepares the model and starts listening automatically; no external installation. Browser recognition remains an explicitly chosen, remembered alternative (provider processing may occur). Cancellation while downloading or requesting permission releases capture; interim-to-final browser results are forwarded; reconnects show status. Security policy allows the model runtime/CDN and Hugging Face model downloads plus WebAssembly, without unsafe-eval or unrestricted network origins. Section matching tolerates a single inserted/omitted/substituted token when sufficiently distinctive and holds ambiguous passages. Church seed cache URL follows the shell revision. No lyric, catalog, personal data or index changes. Real microphone, model fetch and performance on physical iOS remain unverified.


0.9.9: Connect the church picker to creation and editing of programs and to editing of performances (previously only marking a performance used the picker). Add county-dependent locality filters, diacritic-insensitive matching, recent locations, a manual fallback, and re-opening a selected location without an exact-label search lock. No changes to lyrics or the catalog index. The public directory is still incomplete; national fiscal import remains unverified.


0.9.10: Rebrand to Laudă using the user-approved logo, optimized local PNG assets for header, splash, browser tab, Apple Home Screen and Android (including a separate maskable icon). Preserve PWA id, scope, URL, database and preference keys, backup format and catalog. No lyric changes. The build copies the approved icons rather than generating the old artwork. Theme-specific borders and shadows keep the same unfiltered logo visible on light and dark surfaces. Installed iOS Home Screen icon/title refresh is OS-dependent.


0.9.11: Distinguish microphone permission, actual captured PCM samples, transcription results and matched stanza. Use audio-signal meter, local capture watchdog and automatic compatibility processor fallback, shorter overlapping inference windows, and on-demand volatile transcript diagnostics. Match recent sung words with tolerant alignment and ambiguity checks. Focus the matched stanza with an option to show all sections. Simulated tests cannot establish accuracy with actual sung audio or physical iOS devices. No lyrics, catalog or user-data changes.


0.9.12: User's iPad showed 28.5 seconds of captured audio and 8 transcriptions but the repeated chorus cue was misspelled. Add contextual spelling repair and unique repeated-chorus recognition, with regression cases for the reported Mesia/Mesea error and ambiguous/shared cues. Prefer local multilingual Whisper Base; retain Tiny as a selectable lightweight model and reported load fallback. Normalize quiet non-silent PCM before inference. Lock document scrolling in worship and scroll lyrics in a separate clipped reader below the opaque controls. Refresh Apple and manifest icon filenames using identical approved PNG bytes; retain app identity and existing data keys. Existing Home Screen icons are managed by iOS; safe re-add guidance is included in settings. Actual singing accuracy and installed iPad layout/icon refresh still need device verification. No stored lyric or catalog changes.
