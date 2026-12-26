# Director biserici penticostale

Directorul inițial conține 298 înregistrări publice în 23 județe/municipii. Nu este registrul complet al Cultului Creștin Penticostal. Filialele sunt distincte de bisericile locale. Sursele, data verificării și caracterul oficial sau orientativ sunt păstrate în `web/churches-seed.json`. Pentru Timiș: HCJT 262/24.09.2025, anexa 12, pp. 71–75; trei denumiri fără localitate au fost omise. Sursele publice neoficiale nu atestă afilierea administrativă actuală. Nu se colectează contacte personale. Datele fiscale suplimentare, dacă sunt disponibile, se etichetează ca denumiri fiscale, nu ca afiliere confirmată. Înregistrările lipsă se pot introduce manual și vor reapărea între locațiile folosite recent.

Surse naționale pentru completare: https://cultulpenticostal.ro/contact/ ; https://crporadea.ro/biserici-penticostale/ ; https://crpmmsm.ro/ ; https://data.europa.eu/data/datasets/74d13a1a-8a0c-4ffe-805c-c9795672df83 .

## Import național (candidați)
Workflow-ul `church-directory.yml` încearcă importul din setul public al Ministerului Finanțelor identificat mai sus. Nu ghicește coloanele și nu publică rezultate insuficiente. Numai denumirea bisericii/filialei, localitatea, județul și sursa sunt păstrate. Înregistrările fiscale nu confirmă afilierea la Cult; ele sunt etichetate în aplicație. Directorul rămâne incomplet până la o reconciliere cu registrul oficial al Cultului. Importul poate fi rulat și cu fișiere CSV/TXT publice locale: `python3 scripts/import_churches.py --output churches.json FILE1 FILE2`.
