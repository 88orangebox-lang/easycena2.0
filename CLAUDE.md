# EasyCena – pokyny pre Claude Code

PWA na cenové ponuky a súpisy prác (vanilla JS, bez buildu a bez servera). Dáta sú v `localStorage`
používateľa, zálohy a synchronizácia cez jeho Google Drive. Appku v ostrej prevádzke používa kolega
(projektant) na PC, tablete a mobile s jedným Google účtom.

> **Repozitár je VEREJNÝ.** Do tohto súboru ani do žiadneho commitu nepíš nič interné (osobné údaje,
> e-maily, heslá, kľúče, podrobnosti bezpečnostných nálezov, plány predaja). Interné dokumenty patria do
> priečinka `.claude/`, ktorý je v `.gitignore`.

## Pravidlá práce (záväzné)

1. Komunikácia, kód, komentáre, texty v appke aj commit správy **po slovensky**. Majiteľ nie je programátor –
   vysvetľovať laicky a dať jedno jasné odporúčanie.
2. **Nekódovať bez súhlasu:** analýza → návrh → otázky s odporúčaním → kód až po výslovnom „súhlasím“.
3. **Pred každým commitom ukázať diff a výstup testov a počkať na OK.** Commity po logických celkoch,
   ku každému konkrétny test plán (čo kliknúť, čo má byť vidieť).
4. **Nič nepushovať ani nenasadzovať bez výslovného súhlasu majiteľa.** Push do `origin/main` = zásah do ostrej prevádzky.
5. Žiadny refaktoring ani úpravy mimo zadania. Zachovať štýl kódu a slovenské komentáre.
6. **Spätná kompatibilita povinná:** staré ponuky, zálohy a záznamy bez nových polí musia fungovať;
   oprava nesmie poškodiť ani zmeniť tvar existujúcich dát v `localStorage` a na Drive.
7. Čo sa nedá overiť, označiť ako neoverené. Dočasné overovacie skripty necommitovať.
8. Pred commitom `node --check app.js` (a `node --check service-worker.js`, ak sa mení) + všetky testy.

## Stav k presunu (6. 12. 2026)

### Kde čo beží

| Prostredie | Adresa | Zdroj | Verzia |
|---|---|---|---|
| Ostrá | https://88orangebox-lang.github.io/easycena2.0/ | `origin/main` = `ba261f8` | 2026-10-04.1, cache `easycena-pro-v8` |
| Testovacia | https://easycena-test.github.io/easycena/ | `test/main` = `6cd9b8b` (snímka vetvy `kolo-3`) | 2026-11-15.1, cache `easycena-pro-v10` |

### Čo je hotové

- **V ostrej:** základná appka + verzia v Nastaveniach, tučný font PDF aj offline, ošetrenie vkladaných hodnôt.
- **Vetva `kolo-1`** (v `kolo-3`, nie v ostrej): úprava položky katalógu podľa položky (nie poradia) + DPH,
  PDF sa nezasekne na nenačítanom obrázku, štart nestratí vybranú značku, **testovací režim** (`ec7b82c`:
  mimo ostrej adresy oranžový pruh a zálohy do priečinka `EasyCena_zalohy_TEST`).
- **Vetva `kolo-2`** (v `kolo-3`): synchronizácia – dlhšia história záloh na Drive, po vyriešení konfliktu si
  výsledok stiahnu všetky zariadenia, záloha sa nestratí pri zavretí appky, bezpečnejšie okno konfliktu,
  pravidlá prvej synchronizácie (čisté stiahnutie / tiché zlúčenie + poistná kópia `easycena_pred_prvou_sync`).
- **Vetva `kolo-3`** (na testovacej adrese, nie v ostrej):
  - K1 `e119381` – číslovanie ponúk podľa šablóny a aktuálneho roka (nový súbor `cislovanie.js`). **Termín: do ostrej pred 31. 12. 2026.**
  - K2 `d64dca6` – súpis prác sa ukladá vedľa ponuky (kľúč `supis`), ponuku už neprepíše (nový súbor `archivLogika.js`).
  - Poistka `d9c4292` – keď sa aktualizácia nestiahne celá (chýba pomocný súbor), appka sa zastaví s hlásením
    a nič nezapíše (IIFE hneď za `VERZIA_APPKY` v `app.js`, test `testy/poistka.test.js`).
- **Vetva `claude/k7-zaloha-supis-57f479`** (na `kolo-3`, nikde nenasadená, do `kolo-3` nespojená):
  - `b3c5d32` – logá značiek a počítadlo číslovania sú v zálohe (zapisujú sa len pri výslovnej obnove zo zálohy), test `testy/zaloha.test.js`.
  - `e2701b9` – súpis prác sa pri čistom stiahnutí z Drive nestratí (`doplnSupisyZLokalu` v `archivLogika.js`, zapísaná aj v poistke).
  - Verzie 2026-12-03.1 / .2, cache v11 / v12.
- Testy na K7 vetve: cislovanie 29/0, archiv 17/0, poistka 13/0, zaloha 9/0.

### Na čom sme práve robili

Čakáme na **ručný test K1** od majiteľa na testovacej adrese (verzia 2026-11-15.1; postup v `.claude/odovzdanie-k1-k2.md`,
časť 4 – v Edge bez prihlásenia do Google, všetky okná EasyCeny zavreté, rovnaká šablóna čísla ako má kolega).
Navrhol som začať pripravovať **decembrovú verziu pre ostrú** – majiteľ ešte neodpovedal.
Schválený plán: **K1 do ostrej v decembri, zvyšok v januári po generálke.**

### Ďalšie kroky v poradí

1. Majiteľ: ručný test K1 na testovacej adrese.
2. Decembrová verzia (po súhlase): nová vetva z `origin/main` + cherry-pick `ec7b82c` (testovací režim) + `e119381` (K1; konflikt
   len v riadku `VERZIA_APPKY`) + poistka so zoznamom **len pre `cislovanie.js`** (`najdiMaxPoradie`, `zostavCislo`) + `testy/poistka.test.js`
   + nová jedinečná verzia a `CACHE_NAME` (nekolidovať s 2026-12-03.x ani v10–v12). Testy, potom v prehliadači overiť prechod zo
   starej verzie (SW v8) pri nestiahnutom súbore a bez internetu. Diff + testy → OK → commit.
   *Bez `ec7b82c` by zostava na testovacej adrese zálohovala do OSTRÉHO priečinka Drive.*
3. Krátka skúška decembrovej verzie na testovacej adrese (so súhlasom).
4. Nasadenie do ostrej večer (so súhlasom). Kolega najskôr o 15 minút neskôr na každom zariadení: appku úplne zavrieť
   (aj zo zoznamu otvorených aplikácií) a otvoriť, skontrolovať verziu v Nastaveniach, skúška v režime lietadlo,
   prihlásiť sa do Google a pred zmenami počkať na hlásenie o synchronizácii. **Každé zariadenie musí appku otvoriť
   online pred prvou ponukou roku 2027** (inak stará verzia zapíše zlé počítadlo).
5. Zvyšok decembra: spojiť K7 vetvu do `kolo-3` (jedinečné verzie), nasadiť na testovaciu adresu, test synchronizácie
   na dvoch zariadeniach + generálka prechodu.
6. Začiatok januára 2027: kolega skontroluje číslo prvej ponuky 2027 na každom zariadení; potom zvyšok (`kolo-3` + K7)
   do ostrej. Poistka v tejto verzii musí strážiť aj `archivLogika.js` (9 funkcií vrátane `doplnSupisyZLokalu`).
   Po nasadení K2 obnoviť appku na všetkých zariadeniach pred prácou so súpismi.
7. Zvyšok schváleného plánu opráv (kolo 3 a 4; najprv overiť, čo už pokryli K1/K2/K7): odolný štart (pri nečitateľnom
   kľúči blokovať zápis), validácia obnovy zo zálohy, archív podľa id, obnova staršej zálohy ako nový platný stav,
   „náhrobky“ zmazaných ponúk, značky v synchronizácii, odoslanie zálohy pri skrytí appky.
8. Potom: prihlásenie do Google bez servera (+ odstrániť nepoužívaný scope `profile`), potom „Prenos katalógu“ krok 1.
9. Na koniec: Google súhlasová obrazovka „In production“, stránky o appke a zásady ochrany súkromia, vlastná doména
   (doplniť `OSTRE_ADRESY` v `app.js`; iný origin = prázdne úložisko → presun dát cez zálohu).

### Známe chyby a obmedzenia

- **Ostrá verzia** zatiaľ nemá nič z kôl 1–3 (číslovanie bez roka, súpis môže prepísať ponuku, staršia synchronizácia).
- Pri zlúčení synchronizácie sa **zmazané ponuky môžu vrátiť** (chýbajú záznamy o zmazaní – „náhrobky“).
- **„Obnoviť zo zálohy“ nie je spoľahlivá záchrana** – obnovený starší stav môže synchronizácia prebiť (kolo 4).
- K7: `_zlucData` neprenesie `modifiedAt.znacky` – ak zariadenie zmení len logo a v okne konfliktu zvolí
  „Stiahnuť cloud verziu“, nové logo sa na Drive dostane až pri ďalšej zmene.
- Starý kľúč `easycena_pocitadlo` sa zapisuje pri každom `_aplikujZalohu` (číslovanie ho nečíta, neškodí).
- `dalsieCislo` z `cislovanie.js` appka nevolá (používa ho len test).
- Google súhlasová obrazovka je v režime **Testing** (stav k 4. 10. 2026, overiť): súhlas vyprší každých 7 dní,
  prihlásiť sa môžu len zapísaní testovací používatelia.
- Testovaciu verziu **neinštalovať ako appku** (rovnaký názov a ikona ako ostrá).

## Spustenie a testy

- Bez buildu a bez `npm install`. Stačí statický server z koreňa projektu, napr. `node .claude/lokalny-server.js`
  (port 8377, ak je skopírovaný priečinok `.claude/`) alebo `python -m http.server 8377`. Appka beží na
  http://localhost:8377/ (vlastné prázdne úložisko; prihlásenie do Google tam nemusí fungovať – neoverené).
- Testy (Node.js, bez knižníc):
  ```
  node testy/cislovanie.test.js
  node testy/archiv.test.js
  node testy/poistka.test.js
  node testy/zaloha.test.js      # len na K7 vetve
  node --check app.js
  node --check service-worker.js
  ```
- Pri každom vydaní zvýšiť `VERZIA_APPKY` v `app.js` a `CACHE_NAME` v `service-worker.js`. Nový pomocný `.js` súbor
  zapísať do `index.html` (pred `app.js`), do `ASSETS_TO_CACHE` a `jeDynamickyAsset` v service workeri a jeho funkcie do zoznamu v poistke.
- Overovací server na prechod verzií (starú verziu vs. novú, vypnutie internetu, blokovanie súborov pri inštalácii
  service workera) bol len dočasný a pri presune sa nezachoval – pri decembrovej verzii ho treba vytvoriť znova.

## Nasadenie

- **Testovacia adresa** (remote `test`, organizácia `easycena-test`) – nasadzuje sa snímka bez histórie (Git Bash):
  ```
  T=$(git commit-tree "<vetva>^{tree}" -p test/main -m "Testovacia verzia <verzia> (...)")
  git push test $T:refs/heads/main
  ```
- **Ostrá** (remote `origin`) – len s výslovným súhlasom majiteľa, ideálne večer: `git push origin <vetva>:main`.
- GitHub Pages zverejní zmenu do 1–2 minút; prehliadač môže držať starú verziu až 10 minút (cache). Potom appku úplne
  zavrieť a otvoriť (service worker drží offline kópiu).

## Služby a účty (bez prihlasovacích údajov)

- **GitHub:** repozitár `88orangebox-lang/easycena2.0` (verejný, ostrá cez GitHub Pages z vetvy `main`) a organizácia
  `easycena-test` s repozitárom `easycena` (verejný, testovacia adresa). Na novom počítači treba prihlásiť Git do GitHubu
  účtom s prístupom do oboch.
- **Google Cloud:** projekt `easycena` – OAuth klient pre prihlásenie do Google Drive (Client ID je v `app.js`, nie je to
  tajomstvo). Povolené adresy: ostrá a testovacia. Scope `drive.file`.
- **Google Drive** používateľa: priečinok `EasyCena_zalohy` (ostrá) a `EasyCena_zalohy_TEST` (testovacia).
- **Externé knižnice z CDN:** jsPDF 2.5.1 (cdnjs.cloudflare.com), Google Identity Services (accounts.google.com/gsi/client).

## Čo nie je v gite (pri presune skopírovať ručne)

- Priečinok `.claude/` v projekte: interné dokumenty (odovzdávacia správa K1/K2, zadanie K7, audit, plány opráv,
  návrhy stránok), lokálny server, `launch.json`.
- Pamäť Claude Code pre tento projekt (`.claude/projects/<projekt>/memory` v profile používateľa).
- Odovzdávací dokument na ploche `EasyCena_ZADANIE_DALSIA_SESSION.md`.
