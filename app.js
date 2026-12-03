// Registrácia offline režimu a inštalácie
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js');
}

// Verzia aplikácie — zobrazuje sa na konci Nastavení, aby bolo na každom
// zariadení vidieť, či už beží nová verzia. Pri každom nasadení ju zvýš.
// Zámerne hneď na začiatku súboru: vypíše sa aj vtedy, keby zvyšok zlyhal.
const VERZIA_APPKY = '2026-12-03.2';

// =====================================================
// POISTKA: NEÚPLNÁ AKTUALIZÁCIA
// =====================================================
// app.js potrebuje funkcie zo súborov, ktoré index.html načíta PRED ním
// (cislovanie.js, archivLogika.js). Keď sa pri aktualizácii niektorý z nich
// nestiahne (slabý signál, appka otvorená bez internetu tesne po nasadení),
// appka by sa tvárila, že funguje, ale nevykreslila by archív, prvé písanie
// by prepísalo rozpracovanú ponuku prázdnou, ponuka by dostala zlé alebo
// žiadne číslo a uloženie by mohlo prepísať inú ponuku v archíve.
// Poistka preto ešte pred všetkým ostatným overí, že tie funkcie existujú.
// Ak nie: skryje celú appku, ukáže hlásenie a zastaví zvyšok app.js (throw).
// Nezapne sa žiadne tlačidlo, automatické ukladanie, časovač ani
// synchronizácia s Google Drive, takže sa nič nezapíše.
// Registrácia service workera je zámerne NAD poistkou: beží aj vtedy, aby si
// prehliadač pri najbližšom otvorení s internetom chýbajúce súbory stiahol.
// ÚDRŽBA: zoznam = presne tie funkcie z pomocných súborov, ktoré app.js volá.
// Nový pomocný súbor alebo nové volanie doplň sem v tom istom commite ako
// <script> v index.html a záznamy v service-worker.js (stráži to
// testy/poistka.test.js). Existujúcu funkciu nepremenúvaj ani nemeň jej
// význam, radšej pridaj novú. Funkcie v pomocných súboroch píš ako
// „function meno()“ a bez kódu, ktorý by pri načítaní mohol spadnúť.
(function poistkaNeuplnaAktualizacia() {
    let chybajuce;
    try {
        const potrebne = {
            'cislovanie.js': [typeof najdiMaxPoradie, typeof zostavCislo],
            'archivLogika.js': [typeof odstranSupisoveKluce, typeof jePonukaPrepisanaSupisom,
                typeof pripravUlozenieDoArchivu, typeof otvorPonukuZoZaznamu,
                typeof otvorSupisZoZaznamu, typeof zlucZaznamSoSupisom, typeof doplnSupisyZLokalu]
        };
        chybajuce = Object.keys(potrebne)
            .filter(subor => potrebne[subor].some(typ => typ !== 'function'));
    } catch (e) {
        // Samotná kontrola zlyhala (nemalo by sa stať) — radšej zastaviť než riskovať.
        chybajuce = ['kontrola súborov zlyhala'];
    }
    if (chybajuce.length === 0) return; // všetko je na mieste, appka beží normálne

    try {
        // 1) Skryje všetko na stránke (aj prvky pridané neskôr), ostane len
        //    hlásenie. Skryté prvky sa nedajú stlačiť myšou, prstom ani
        //    klávesnicou – ani Export/Obnova zálohy, ktoré volajú app.js z HTML.
        const styl = document.createElement('style');
        styl.textContent = 'body > :not(#poistka-hlasenie) { display: none !important; }';
        document.head.appendChild(styl);

        // 2) Hlásenie. Pevný text bez údajov používateľa, innerHTML je tu bezpečný;
        //    technický riadok (názvy súborov, verzia, adresa) ide cez textContent.
        //    Odseky sú <div> a zvýraznenie <b>: index.html má pre p a strong
        //    pravidlá s !important (iná farba).
        const hlasenie = document.createElement('div');
        hlasenie.id = 'poistka-hlasenie';
        hlasenie.setAttribute('role', 'alert');
        hlasenie.style.cssText = 'box-sizing:border-box;width:calc(100% - 32px);max-width:520px;margin:24px auto;padding:20px;' +
            'background:#1e1e1e;color:#ffffff;border:2px solid #facc15;border-radius:10px;' +
            'font-family:sans-serif;font-size:16px;line-height:1.5;';
        hlasenie.innerHTML =
            '<h2 style="margin:0 0 12px;color:#facc15;font-size:20px;">Aktualizácia sa nestiahla celá</h2>' +
            '<div style="margin:0 0 12px;">Do tohto zariadenia sa nestiahli všetky časti novej verzie appky. ' +
            'Appka sa preto zastavila, aby nevznikla ponuka so zlým číslom a aby sa neprepísala uložená ponuka.</div>' +
            '<div style="margin:0 0 12px;">Nič sa nezmenilo ani nestratilo – ponuky, katalóg, nastavenia ' +
            'aj rozpísaná ponuka ostali uložené v zariadení.</div>' +
            '<div style="margin:0 0 12px;"><b>Nemaž údaje prehliadača ani appku – zmazali by sa uložené ponuky.</b></div>' +
            '<div style="margin:0 0 4px;"><b>Čo urobiť:</b></div>' +
            '<ol style="margin:0 0 16px;padding-left:22px;">' +
            '<li>Pripoj zariadenie na internet (pri slabom signáli radšej na Wi-Fi).</li>' +
            '<li>Stlač tlačidlo <b>Skúsiť znova</b> (alebo appku úplne zavri, aj zo zoznamu otvorených aplikácií, a znova otvor).</li>' +
            '<li>Keď sa appka načíta, nechaj ju aspoň minútu otvorenú s internetom. Až potom bude fungovať aj bez internetu.</li>' +
            '</ol>' +
            '<button type="button" style="background:#facc15;color:#111827;">Skúsiť znova</button>' +
            '<div style="margin:16px 0 0;font-size:14px;color:#9ca3af;">Ak sa hlásenie ukáže aj s internetom, ' +
            'počkaj asi 10 minút a skús znova. Keď nepomôže ani to, odfoť túto obrazovku a pošli fotku ' +
            'správcovi appky.</div>';
        const technicky = document.createElement('div');
        technicky.style.cssText = 'margin:8px 0 0;font-size:13px;color:#9ca3af;';
        technicky.textContent = 'Chýba: ' + chybajuce.join(', ') + ' · verzia ' + VERZIA_APPKY + ' · ' + location.hostname;
        hlasenie.appendChild(technicky);
        document.body.appendChild(hlasenie);
        hlasenie.querySelector('button').addEventListener('click', () => location.reload());
    } catch (e) {
        // Keby sa hlásenie nedalo zobraziť: aspoň skryť celú stránku a jednoduchá správa.
        try { document.documentElement.style.display = 'none'; } catch (e2) { /* nič viac sa nedá */ }
        alert('Aktualizácia sa nestiahla celá. Pripoj sa na internet a appku zavri a znova otvor.');
    }

    // 3) Zastaví zvyšok app.js, aj keby hlásenie zlyhalo. Chyba v konzole je zámerná.
    throw new Error('EasyCena poistka: nenačítal sa ' + chybajuce.join(', ') + ' — appka zastavená, nič sa nezapísalo.');
})();

// Testovacia verzia = tá istá appka nasadená na inej adrese (testovací
// repozitár, lokálna kópia). Spozná sa podľa adresy: všetko okrem ostrej
// adresy je test. Na ostrej adrese sa nemení nič. Test má výrazný pruh,
// inú farbu lišty a zálohuje do samostatného priečinka na Drive, aby sa
// testovacie dáta nikdy nemiešali s ostrými.
// POZOR: ak sa ostrá appka raz presunie na vlastnú doménu, treba ju doplniť sem.
const OSTRE_ADRESY = ['88orangebox-lang.github.io'];
const JE_TESTOVACIA_VERZIA = !OSTRE_ADRESY.includes(location.hostname);

document.addEventListener('DOMContentLoaded', () => {
    const verziaEl = document.getElementById('verzia-appky');
    if (verziaEl) verziaEl.textContent = 'Verzia ' + VERZIA_APPKY + (JE_TESTOVACIA_VERZIA ? ' · TESTOVACIA' : '');
    if (JE_TESTOVACIA_VERZIA) {
        const pruh = document.createElement('div');
        pruh.id = 'testovacia-verzia-pruh';
        pruh.textContent = 'TESTOVACIA VERZIA – nepoužívať na ostré ponuky';
        pruh.style.cssText = 'background:#f97316;color:#111827;font-weight:bold;text-align:center;padding:6px 10px;font-size:13px;letter-spacing:0.5px;';
        document.body.insertBefore(pruh, document.body.firstChild);
        document.title = 'EasyCena TEST';
        const farbaListy = document.querySelector('meta[name="theme-color"]');
        if (farbaListy) farbaListy.setAttribute('content', '#f97316');
    }
});

let katalog = JSON.parse(localStorage.getItem('easycena_katalog')) || [];
let archiv = JSON.parse(localStorage.getItem('easycena_archiv')) || [];

document.addEventListener('DOMContentLoaded', () => {
    nacitajProfil();
    vykresliKatalog();
    vykresliArchiv();
    // Roletka značiek musí byť naplnená PRED obnovou rozpracovanej ponuky, inak
    // sa uložená značka nemá na čo "chytiť" a pri každom štarte sa stratí.
    // try/catch je povinný: chyba v zozname značiek nesmie zastaviť obnovu ponuky.
    try { vykresliZoznamZnaciek(); } catch (e) { console.error('Značky sa nepodarilo vykresliť:', e); }
    obnovRozpracovanuPonuku();

    if (document.querySelectorAll('.polozka-riadok').length === 0) {
        pridajRiadok(); 
    }
    prepocitajSumy();
});

// ==========================================
// ROBUSTNÝ AUTOSAVE A ČÍSLOVANIE
// ==========================================
function ulozRozpracovanuPonuku() {
    const polozky = [];
    Array.from(document.getElementById('zoznam-poloziek').children).forEach(dieta => {
        if (dieta.classList.contains('balik-kontajner')) {
            const polozkyBalika = [];
            dieta.querySelectorAll('.polozka-riadok').forEach(r => {
                polozkyBalika.push({
                    kategoria: r.dataset.kategoria || 'material',
                    mj: r.dataset.mj || 'ks',
                    dph: r.dataset.dph || '23', // NOVÝ RIADOK
                    zakladneMnozstvo: r.dataset.zakladneMnozstvo || 0,
                    nazov: r.querySelector('.polozka-nazov').value,
                    cena: r.querySelector('.polozka-cena').value,
                    mnozstvo: r.querySelector('.polozka-mnozstvo').value,
                    popis: r.querySelector('.polozka-popis') ? r.querySelector('.polozka-popis').value : '',
                    upozornenie: r.dataset.upozornenie || '',
                    zamknutaCena: r.dataset.zamknutaCena || '' // NOVÉ: pamätá si zámok
                });
            });
            polozky.push({
                typRiadku: 'balik',
                nazovBalika: dieta.dataset.nazovBalika,
                nasobic: dieta.querySelector('.balik-nasobic').value,
                polozky: polozkyBalika
            });
        } else if (dieta.classList.contains('polozka-riadok')) {
            polozky.push({
                typRiadku: 'polozka',
                kategoria: dieta.dataset.kategoria || 'material',
                mj: dieta.dataset.mj || 'ks',
                dph: dieta.dataset.dph || '23', // NOVÝ RIADOK
                nazov: dieta.querySelector('.polozka-nazov').value,
                cena: dieta.querySelector('.polozka-cena').value,
                mnozstvo: dieta.querySelector('.polozka-mnozstvo').value,
                popis: dieta.querySelector('.polozka-popis') ? dieta.querySelector('.polozka-popis').value : '',
                upozornenie: dieta.dataset.upozornenie || '',
                zamknutaCena: dieta.dataset.zamknutaCena || '' // NOVÉ: pamätá si zámok
            });
        }
    });

    const zlavy = [];
    document.querySelectorAll('.zlava-riadok').forEach(r => {
        const zlava = {
            typ: r.querySelector('.zlava-typ').value,
            hodnota: r.querySelector('.zlava-hodnota').value
        };
        // Zámok pôvodnej zľavy v súpise prác — ukladá sa len zamknutý,
        // aby sa tvar údajov ponuky nezmenil
        if (r.dataset.zamknuta === 'ano') zlava.zamknuta = 'ano';
        zlavy.push(zlava);
    });

    const data = {
        rezimSupisPrac: window.jeRezimSupis || false, // NOVÉ: pamätá si režim súpisu
        cislo: document.getElementById('cislo-ponuky').value,
        // Väzba súpisu prác (typ + číslo + vlastný text) — viď _supisPodnadpis()
        supisVazbaTyp:    document.getElementById('supis-vazba-typ')    ? document.getElementById('supis-vazba-typ').value    : 'cp',
        supisVazbaCislo:  document.getElementById('supis-vazba-cislo')  ? document.getElementById('supis-vazba-cislo').value  : '',
        supisVazbaCustom: document.getElementById('supis-vazba-custom') ? document.getElementById('supis-vazba-custom').value : '',
        supisNadpis: document.getElementById('supis-nadpis') ? document.getElementById('supis-nadpis').value : '',
        supisPodpisRezim: document.getElementById('supis-podpis-rezim') ? document.getElementById('supis-podpis-rezim').value : 'ciary',
        dphZapnute: document.getElementById('ponuka-dph-toggle') ? document.getElementById('ponuka-dph-toggle').checked : true,
        meno: document.getElementById('meno-zakaznika').value,
        ulica: document.getElementById('ulica-zakaznika').value,
        mesto: document.getElementById('mesto-zakaznika').value,
        ico: document.getElementById('ico-zakaznika').value,
        dic: document.getElementById('dic-zakaznika').value,
        icdph: document.getElementById('icdph-zakaznika').value,
        telefon: document.getElementById('telefon-zakaznika').value,
        email: document.getElementById('email-zakaznika').value,
        znackaId: document.getElementById('ponuka-znacka') ? document.getElementById('ponuka-znacka').value : '',
        platnostDo: document.getElementById('platnost-do') ? document.getElementById('platnost-do').value : '',
        miestoVystavenia: document.getElementById('ponuka-miesto-vystavenia') ? document.getElementById('ponuka-miesto-vystavenia').value : '',
        datumVystavenia: document.getElementById('ponuka-datum-vystavenia') ? document.getElementById('ponuka-datum-vystavenia').value : '',
        poznamka1: document.getElementById('ponuka-poznamka-1') ? document.getElementById('ponuka-poznamka-1').value : '',
        informacia2: document.getElementById('ponuka-informacia-2') ? document.getElementById('ponuka-informacia-2').value : '',
        dodacie: document.getElementById('ponuka-dodacie') ? document.getElementById('ponuka-dodacie').value : 'dohodou',
        platobne: document.getElementById('ponuka-platobne') ? document.getElementById('ponuka-platobne').value : 'zálohová platba',
        zarukaZariadenie: document.getElementById('ponuka-zaruka-zariadenie') ? document.getElementById('ponuka-zaruka-zariadenie').value : '36 mesiacov na dodané zariadenia',
        zarukaMontaz: document.getElementById('ponuka-zaruka-montaz') ? document.getElementById('ponuka-zaruka-montaz').value : '36 mesiacov na montáž',
        polozky: polozky,
        zlavy: zlavy
    };
    // Súpis prác si pamätá id zdrojového záznamu archívu (prežije aj obnovenie stránky)
    if (window.jeRezimSupis && window.supisZdrojId != null) data.supisZdrojId = window.supisZdrojId;



    localStorage.setItem('easycena_rozpracovana', JSON.stringify(data));
    markSaved();
}

// =====================================================
// AUTOSAVE INDIKÁTOR ("💾 Uložené" / "💾 Pred 5s")
// =====================================================
let _lastSavedAt = Date.now();
let _flashTimer = null;

function markSaved() {
    _lastSavedAt = Date.now();
    aktualizujAutosaveStatus(true);
}

function aktualizujAutosaveStatus(flash = false) {
    const el = document.getElementById('autosave-status');
    if (!el) return;
    const diff = Math.round((Date.now() - _lastSavedAt) / 1000);
    let text;
    if (diff < 5) text = '💾 Uložené';
    else if (diff < 60) text = `💾 Pred ${diff}s`;
    else if (diff < 3600) text = `💾 Pred ${Math.round(diff / 60)}m`;
    else text = `💾 Pred ${Math.round(diff / 3600)}h`;
    el.textContent = text;

    if (flash) {
        el.classList.add('flash');
        clearTimeout(_flashTimer);
        _flashTimer = setTimeout(() => el.classList.remove('flash'), 600);
    }
}
// Tikni text raz za 10 sekúnd, aby sa "Pred 30s" → "Pred 40s" sám aktualizoval
setInterval(() => aktualizujAutosaveStatus(false), 10000);

// =====================================================
// QUICK TOGGLE TÉMY (☀️ / 🌙) v hero rohu
// =====================================================
function aktualizujThemeIkonu() {
    const btn = document.getElementById('theme-quick-toggle');
    if (!btn) return;
    const isLight = document.body.getAttribute('data-theme') === 'light';
    btn.textContent = isLight ? '☀️' : '🌙';
    btn.title = isLight ? 'Prepnúť na tmavý režim' : 'Prepnúť na svetlý režim';
}

(function initThemeQuickToggle() {
    const btn = document.getElementById('theme-quick-toggle');
    if (!btn) return;

    // Počiatočná ikona podľa aktuálneho stavu
    aktualizujThemeIkonu();

    btn.addEventListener('click', () => {
        const isLight = document.body.getAttribute('data-theme') === 'light';
        const newIsLight = !isLight;

        // Synchronizujeme aj s checkboxom v Nastaveniach
        const settingsToggle = document.getElementById('theme-toggle');
        if (settingsToggle) {
            settingsToggle.checked = newIsLight;
            settingsToggle.dispatchEvent(new Event('change'));
        } else {
            // Fallback ak by tam toggle nebol
            if (newIsLight) {
                document.body.setAttribute('data-theme', 'light');
                localStorage.setItem('theme', 'light');
            } else {
                document.body.removeAttribute('data-theme');
                localStorage.removeItem('theme');
            }
        }
        aktualizujThemeIkonu();
    });
})();

// =====================================================
// VÄZBA SÚPISU PRÁC (typ + číslo + vlastný text)
// =====================================================
// Vráti čisté číslo cenovej ponuky (odstráni "Cenová ponuka č." prefix).
function _cisteCisloCP(cislo) {
    return String(cislo || '').replace(/Cenová ponuka č\.\s*/ig, '').replace(/Cenová ponuka\s*/ig, '').trim();
}
// Textový prefix väzby súpisu podľa typu. Pri 'ine' vráti vlastný text.
function _supisVazbaLabel(typ, custom) {
    if (typ === 'zakazka') return 'k zákazke č.';
    if (typ === 'faktura') return 'k faktúre č.';
    if (typ === 'ine')     return (custom || '').trim() || 'k';
    return 'k cenovej ponuke č.';
}
// Poskladá celý podnadpis: "k zákazke č. Z2026001" (bez čísla ak je prázdne).
function _supisPodnadpis(typ, cislo, custom) {
    const label = _supisVazbaLabel(typ, custom);
    const c = (cislo || '').trim();
    return c ? (label + ' ' + c) : label;
}
// Hlavný nadpis súpisu prác: per‑ponuka nadpis, inak profilový default,
// inak "SÚPIS PRÁC". Používa PDF aj banner na obrazovke.
function _supisNadpis(perPonukaNadpis) {
    const perP = (perPonukaNadpis || '').trim();
    if (perP) return perP;
    const profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
    return (profil.supisNadpis || '').trim() || 'SÚPIS PRÁC';
}

function obnovRozpracovanuPonuku() {
    const data = JSON.parse(localStorage.getItem('easycena_rozpracovana'));
    if (data) {
        window.jeRezimSupis = data.rezimSupisPrac || false;
        // Väzba súpisu na zdrojový záznam archívu — mimo režimu súpisu sa vymaže
        window.supisZdrojId = (window.jeRezimSupis && data.supisZdrojId != null) ? data.supisZdrojId : null;

        // --- NORMALIZÁCIA VÄZBY (spätná kompatibilita so starými súpismi) ---
        // Staré súpisy bez týchto polí: typ = cenová ponuka, číslo = číslo CP.
        if (data.supisVazbaTyp === undefined)    data.supisVazbaTyp = 'cp';
        if (data.supisVazbaCislo === undefined)  data.supisVazbaCislo = _cisteCisloCP(data.cislo);
        if (data.supisVazbaCustom === undefined) data.supisVazbaCustom = '';
        if (data.supisNadpis === undefined)      data.supisNadpis = ''; // prázdne → padne na profil/„SÚPIS PRÁC"
        if (data.supisPodpisRezim === undefined) data.supisPodpisRezim = 'ciary'; // staré súpisy = čiary Odovzdal/Prevzal

        // --- VÄZBA SÚPISU: zobraz box + naplň polia (len v režime súpisu) ---
        const vazbaBox    = document.getElementById('supis-vazba-box');
        const vazbaTyp    = document.getElementById('supis-vazba-typ');
        const vazbaCislo  = document.getElementById('supis-vazba-cislo');
        const vazbaCustom = document.getElementById('supis-vazba-custom');
        const vazbaNadpis = document.getElementById('supis-nadpis');
        if (vazbaBox)   vazbaBox.style.display = window.jeRezimSupis ? 'block' : 'none';
        if (vazbaTyp)   vazbaTyp.value = data.supisVazbaTyp;
        if (vazbaCislo) vazbaCislo.value = data.supisVazbaCislo;
        if (vazbaCustom) {
            vazbaCustom.value = data.supisVazbaCustom;
            vazbaCustom.style.display = (data.supisVazbaTyp === 'ine') ? 'block' : 'none';
        }
        if (vazbaNadpis) vazbaNadpis.value = data.supisNadpis;
        const vazbaPodpisRezim = document.getElementById('supis-podpis-rezim');
        if (vazbaPodpisRezim) vazbaPodpisRezim.value = data.supisPodpisRezim;

        // --- BANNER PRE SÚPIS PRÁC ---
        let banner = document.getElementById('supis-banner');
        if (window.jeRezimSupis) {
            if (!banner) {
                banner = document.createElement('div');
                banner.id = 'supis-banner';
                banner.style.backgroundColor = 'var(--danger-btn-bg-color)';
                banner.style.color = '#fff';
                banner.style.padding = '12px';
                banner.style.textAlign = 'center';
                banner.style.fontWeight = 'bold';
                banner.style.borderRadius = '6px';
                banner.style.marginBottom = '20px';
                banner.style.textTransform = 'uppercase';
                const tabPonuka = document.getElementById('tab-ponuka');
                tabPonuka.insertBefore(banner, tabPonuka.firstChild);
            }
            banner.innerText = '⚠️ REŽIM: ' + _supisNadpis(data.supisNadpis) + ' ' + _supisPodnadpis(data.supisVazbaTyp, data.supisVazbaCislo, data.supisVazbaCustom);
            banner.style.display = 'block';
        } else if (banner) {
            banner.style.display = 'none';
        }
        // ------------------------------
        
        // --- UPRATOVANIE PLOCHY PRE SÚPIS ---
        const prvkyNaSchovanie = ['obal-logo-znacky', 'obal-platnost', 'obal-podmienky', 'obal-informacia-2'];
        prvkyNaSchovanie.forEach(id => {
            const el = document.getElementById(id);
            if(el) el.style.display = window.jeRezimSupis ? 'none' : 'block';
        });
        // ------------------------------------

        document.getElementById('cislo-ponuky').value = data.cislo || '';
        document.getElementById('meno-zakaznika').value = data.meno || '';
        document.getElementById('ulica-zakaznika').value = data.ulica || '';
        document.getElementById('mesto-zakaznika').value = data.mesto || '';
        document.getElementById('ico-zakaznika').value = data.ico || '';
        document.getElementById('dic-zakaznika').value = data.dic || '';
        document.getElementById('icdph-zakaznika').value = data.icdph || '';
        document.getElementById('telefon-zakaznika').value = data.telefon || '';
        document.getElementById('email-zakaznika').value = data.email || '';
        // DPH prepínač ponuky — staré ponuky bez poľa → zapnuté (ako doteraz)
        const dphToggleObn = document.getElementById('ponuka-dph-toggle');
        if (dphToggleObn) dphToggleObn.checked = (data.dphZapnute !== undefined) ? !!data.dphZapnute : true;
        if (typeof aktualizujDPHprepinacViditelnost === 'function') aktualizujDPHprepinacViditelnost();
    if(document.getElementById('ponuka-znacka')) document.getElementById('ponuka-znacka').value = data.znackaId || '';
    if(document.getElementById('ponuka-dodacie')) document.getElementById('ponuka-dodacie').value = data.dodacie || 'dohodou';
    if(document.getElementById('ponuka-platobne')) document.getElementById('ponuka-platobne').value = data.platobne || 'zálohová platba';
    if(document.getElementById('ponuka-zaruka-zariadenie')) document.getElementById('ponuka-zaruka-zariadenie').value = data.zarukaZariadenie || '36 mesiacov na dodané zariadenia';
    if(document.getElementById('ponuka-zaruka-montaz')) document.getElementById('ponuka-zaruka-montaz').value = data.zarukaMontaz || '36 mesiacov na montáž';
    if(document.getElementById('platnost-do')) document.getElementById('platnost-do').value = data.platnostDo || '';
    const profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
        
    if(document.getElementById('ponuka-miesto-vystavenia')) {
        document.getElementById('ponuka-miesto-vystavenia').value = data.miestoVystavenia !== undefined ? data.miestoVystavenia : (profil.miestoVystavenia || '');
    }
    if(document.getElementById('ponuka-datum-vystavenia')) {
        document.getElementById('ponuka-datum-vystavenia').value = data.datumVystavenia || new Date().toISOString().split('T')[0];
    }

    if(document.getElementById('ponuka-poznamka-1')) {
        document.getElementById('ponuka-poznamka-1').value = data.poznamka1 !== undefined ? data.poznamka1 : (profil.poznamka1 || '');
    }
    if(document.getElementById('ponuka-informacia-2')) {
        document.getElementById('ponuka-informacia-2').value = data.informacia2 !== undefined ? data.informacia2 : (profil.informacia2 || '');
    }

        document.getElementById('zoznam-poloziek').innerHTML = '';
        document.getElementById('zoznam-zliav').innerHTML = '';

        if (data.polozky && Array.isArray(data.polozky)) {
            data.polozky.forEach(p => {
                if (p.typRiadku === 'balik') {
                    pridajBalikNaPlochu(p.nazovBalika, p.polozky, p.nasobic);
                } else {
                    pridajRiadok(p.kategoria, p.nazov, p.mnozstvo, p.mj, p.cena, p.dph, p.popis || '', p.upozornenie || ''); 
                    if (p.zamknutaCena === 'ano') {
                        document.getElementById('zoznam-poloziek').lastElementChild.dataset.zamknutaCena = 'ano';
                    }
                }
            });
            if (data.zlavy && Array.isArray(data.zlavy)) {
                data.zlavy.forEach(z => pridajZlavu(z.typ, z.hodnota, z.zamknuta || ''));
            }
        }
        // BEZPEČNOSŤ: odstránená legacy vetva "polozkyHTML" — vkladala surové
        // HTML zo zálohy priamo do stránky (XSS cez upravený záložný súbor).
        // Všetky moderné ponuky používajú štruktúrované pole "polozky".
    } else {
        generujNoveCislo();
    }
    aktualizujNadpisPonuky();
}

// Dynamický titulok hero headera v Ponuke:
// - Ak je vyplnené meno klienta → "Úprava ponuky 🖊️"
// - Ak je prázdne → "Nová ponuka 📝"
function aktualizujNadpisPonuky() {
    const titulok = document.getElementById('ponuka-titulok');
    if (!titulok) return;
    const meno = (document.getElementById('meno-zakaznika')?.value || '').trim();
    if (meno) {
        titulok.innerHTML = 'Úprava ponuky <span class="hero-emoji">🖊️</span>';
    } else {
        titulok.innerHTML = 'Nová ponuka <span class="hero-emoji">📝</span>';
    }
}

function generujNoveCislo() {
    let profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
    let sablona = profil.sablonaCisla || 'CP-{ROK}-{CISLO}';

    let aktualnyRok = new Date().getFullYear();
    let pocitadlo = JSON.parse(localStorage.getItem('pocitadloPonuk')) || { rok: aktualnyRok, pocet: 0 };

    if (pocitadlo.rok !== aktualnyRok) {
        pocitadlo.rok = aktualnyRok;
        pocitadlo.pocet = 0;
    }

    // 1. Najvyššie poradové číslo v Archíve — len z čísel, ktoré zodpovedajú
    //    šablóne v aktuálnom roku (cislovanie.js). Predtým sa brala najväčšia
    //    skupina číslic z hocijakého čísla, takže po Novom roku vyšlo napr.
    //    CP-2027-2027 a číslice v texte za číslom posúvali poradie.
    const maxVArchive = najdiMaxPoradie(sablona, aktualnyRok, archiv.map(ponuka => ponuka.cislo));

    // 2. Vyberieme väčšie z dvoch: to čo je v Nastaveniach, alebo to z Archívu
    let nasledujuceCislo = Math.max(pocitadlo.pocet, maxVArchive) + 1;

    // 3. Poistka: Uložíme nový stav priamo do pamäte, aby sa číselník nezasekával
    pocitadlo.pocet = nasledujuceCislo - 1; 
    localStorage.setItem('pocitadloPonuk', JSON.stringify(pocitadlo));

    // 4. Vytvoríme finálny text a vložíme ho do políčka
    let vysledneCislo = zostavCislo(sablona, aktualnyRok, nasledujuceCislo);
    document.getElementById('cislo-ponuky').value = vysledneCislo;

    // 5. Aktualizujeme aj číslo v Nastaveniach
    const polickoVNastaveniach = document.getElementById('profil-pocitadlo');
    if (polickoVNastaveniach) {
        polickoVNastaveniach.value = nasledujuceCislo;
    }
}

document.getElementById('tab-ponuka').addEventListener('input', ulozRozpracovanuPonuku);

// ==========================================
// PRACOVNÁ PLOCHA
// ==========================================
document.getElementById('pridat-polozku-btn').addEventListener('click', () => {
    pridajRiadok();
    ulozRozpracovanuPonuku();
});

// HTML blok šípok ↑/↓ na presun riadku (vkladá sa na začiatok riadku/hlavičky).
const _SIPKY_PRESUN_HTML = `
        <div class="riadok-presun">
            <button type="button" class="sipka-presun sipka-hore" title="Posunúť hore" aria-label="Posunúť hore">▲</button>
            <button type="button" class="sipka-presun sipka-dole" title="Posunúť nadol" aria-label="Posunúť nadol">▼</button>
        </div>`;

// Pripojí obsluhu šípok presunu na daný prvok (položku alebo balík).
// onPresun() sa zavolá po úspešnom presune — napr. prepočet súm + uloženie.
function _pripojSipkyPresunu(prvok, onPresun) {
    const hore = prvok.querySelector('.sipka-hore');
    const dole = prvok.querySelector('.sipka-dole');
    if (hore) hore.addEventListener('click', () => {
        const pred = prvok.previousElementSibling;
        if (pred) {
            prvok.parentNode.insertBefore(prvok, pred);
            if (onPresun) onPresun();
        }
    });
    if (dole) dole.addEventListener('click', () => {
        const za = prvok.nextElementSibling;
        if (za) {
            prvok.parentNode.insertBefore(za, prvok);
            if (onPresun) onPresun();
        }
    });
}

function pridajRiadok(kategoria = 'material', nazov = '', mnozstvo = 1, mj = 'ks', cena = '', dph = null, popis = '', upozornenie = '') {
    if (dph === null) {
        const profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
        dph = profil.sadzbaDph || '23';
    }
    const div = document.createElement('div');
    div.className = 'polozka-riadok flex-row';
    div.style.flexWrap = 'wrap'; // Dôležité: donúti textové pole skočiť na nový riadok
    div.dataset.kategoria = kategoria;
    div.dataset.mj = mj;
    div.dataset.dph = dph;
    div.dataset.upozornenie = upozornenie; 
    
    // Bezpečnosť: všetky užívateľské hodnoty escapujeme (XSS ochrana —
    // dáta môžu prísť aj z CSV importu či zo synchronizovanej zálohy)
    div.innerHTML = `
        ${_SIPKY_PRESUN_HTML}
        <input type="text" class="polozka-nazov" placeholder="Názov položky (Balíčka)" value="${_escapeHtml(nazov)}" style="flex: 2.5;">
        <div style="position: relative; flex: 1; display: flex;">
            ${upozornenie ? `<div title="Cena sa oproti pôvodnej ponuke zmenila o ${_escapeHtml(upozornenie)}" style="position: absolute; left: 5px; top: 50%; transform: translateY(-50%); background: var(--accent-color); color: #000; width: 16px; height: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; cursor: help; z-index: 2; box-shadow: 0 0 5px rgba(0,0,0,0.3);">i</div>` : ''}
            <input type="number" class="polozka-cena" value="${_escapeHtml(cena)}" min="0" step="0.01" style="width: 100%; padding-left: ${upozornenie ? '25px' : '8px'}; background-color: var(--card-bg-color); cursor: pointer; color: var(--text-muted-color); border: 1px solid var(--input-border-color); padding-right: 22px; box-sizing: border-box;" placeholder="€/MJ" readonly title="Klikni pre manuálnu úpravu ceny">
            <span style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--text-muted-color); font-weight: bold; pointer-events: none;">€</span>
        </div>
        <div style="display: flex; flex: 1.5; min-width: 120px;">
            <button type="button" class="mnoz-minus" style="padding: 0 10px; border-radius: 6px 0 0 6px; border: 2px solid var(--text-muted-color); border-right: none; margin: 0; font-weight: bold; font-size: 18px; background: var(--secondary-btn-bg-color); color: var(--text-color); cursor: pointer;">-</button>
            <input type="number" class="polozka-mnozstvo" value="${_escapeHtml(mnozstvo)}" min="1" style="width: 100%; text-align: center; border-radius: 0; margin: 0; padding: 10px 0; border-left: none; border-right: none;" placeholder="Počet">
            <button type="button" class="mnoz-plus" style="padding: 0 10px; border-radius: 0 6px 6px 0; border: 2px solid var(--text-muted-color); border-left: none; margin: 0; font-weight: bold; font-size: 18px; background: var(--secondary-btn-bg-color); color: var(--text-color); cursor: pointer;">+</button>
        </div>
        <button type="button" class="btn-danger btn-small zmazat-riadok-btn" style="flex: 0.5; margin-left: 5px;">X</button>

        <textarea class="polozka-popis" rows="2" placeholder="Technický popis (zobrazí sa v PDF pod cenovou tabuľkou)" style="width: 100%; margin-top: 8px; padding: 6px; font-size: 13px; background-color: var(--input-bg-color); color: var(--text-muted-color); border: 1px dashed var(--border-color); border-radius: 4px; display: ${(kategoria === 'zariadenie' && popis.trim() !== '') ? 'block' : 'none'}; resize: vertical;">${_escapeHtml(popis)}</textarea>
    `;
    document.getElementById('zoznam-poloziek').appendChild(div);
    pripojUdalostiRiadku(div);
    _pripojSipkyPresunu(div, () => { prepocitajSumy(); ulozRozpracovanuPonuku(); });
}
function pridajBalikNaPlochu(balikNazov, polozkyBalika, ulozenyNasobic = 1) {
    const kontajner = document.createElement('div');
    kontajner.className = 'balik-kontajner';
    kontajner.dataset.nazovBalika = balikNazov;

    // Hlavička balíka (názov balíka escapovaný — XSS ochrana)
    kontajner.innerHTML = `
        <div class="balik-kontajner-header">
            <div style="display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1;">
                ${_SIPKY_PRESUN_HTML}
                <strong style="font-size: 16px; text-transform: uppercase;">📦 ${_escapeHtml(balikNazov)}</strong>
            </div>
            <div style="display: flex; align-items: center; gap: 15px;">
                <span class="balik-label-text">Celkom:</span>
                <div style="display: flex; width: 110px;">
                    <button type="button" class="balik-minus balik-btn">-</button>
                    <input type="text" class="balik-nasobic" value="${_escapeHtml(ulozenyNasobic)}" readonly>
                    <button type="button" class="balik-plus balik-btn">+</button>
                </div>
                <button type="button" class="btn-danger btn-small zmazat-balik-btn">X</button>
            </div>
        </div>
        <div class="balik-polozky-obal"></div>
    `;

    document.getElementById('zoznam-poloziek').appendChild(kontajner);
    _pripojSipkyPresunu(kontajner, () => { prepocitajSumy(); ulozRozpracovanuPonuku(); });
    const obal = kontajner.querySelector('.balik-polozky-obal');

    // Vloženie položiek balíka
    polozkyBalika.forEach(p => {
        const div = document.createElement('div');
        div.className = 'polozka-riadok flex-row v-baliku';
        div.style.flexWrap = 'wrap'; // DÔLEŽITÉ: Aby textové pole skočilo na nový riadok
        div.dataset.kategoria = p.kategoria;
        div.dataset.mj = p.mj;
        div.dataset.dph = p.dph || '23';
        // Pamatáme si základnú normu pre Pravidlo C
        div.dataset.zakladneMnozstvo = p.zakladneMnozstvo || p.mnozstvo;

        let upozornenie = p.upozornenie || '';
        div.dataset.upozornenie = upozornenie;
        if (p.zamknutaCena === 'ano') div.dataset.zamknutaCena = 'ano';         
        
        // NOVÉ: Vytiahneme popis priamo z katalógu, ak ho balíček v sebe nemá uložený
        let textPopisu = p.popis || '';
        if (!textPopisu && p.kategoria === 'zariadenie') {
            const najdene = katalog.find(katP => katP.typ === 'polozka' && katP.nazov.trim().toLowerCase() === p.nazov.trim().toLowerCase());
            if (najdene && najdene.popis) {
                textPopisu = najdene.popis;
            }
        }

        div.innerHTML = `
            <input type="text" class="polozka-nazov" value="${_escapeHtml(p.nazov)}" style="flex: 2.5;">
            <div style="position: relative; flex: 1; display: flex;">
                ${upozornenie ? `<div title="Cena sa oproti pôvodnej ponuke zmenila o ${_escapeHtml(upozornenie)}" style="position: absolute; left: 5px; top: 50%; transform: translateY(-50%); background: var(--accent-color); color: #000; width: 16px; height: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; cursor: help; z-index: 2; box-shadow: 0 0 5px rgba(0,0,0,0.3);">i</div>` : ''}
                <input type="number" class="polozka-cena" value="${_escapeHtml(p.cena)}" min="0" step="0.01" style="width: 100%; padding-left: ${upozornenie ? '25px' : '8px'}; padding-right: 22px; box-sizing: border-box;" readonly title="Klikni pre manuálnu úpravu">
                <span style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--text-muted-color); font-weight: bold; pointer-events: none;">€</span>
            </div>
            <div style="display: flex; flex: 1.5; min-width: 120px;">
                <button type="button" class="mnoz-minus" style="padding: 0 10px; margin: 0;">-</button>
                <input type="number" class="polozka-mnozstvo" value="${_escapeHtml(p.mnozstvo)}" min="0" step="0.01" style="width: 100%; text-align: center; border-radius: 0; margin: 0; padding: 10px 0;" placeholder="Počet">
                <button type="button" class="mnoz-plus" style="padding: 0 10px; margin: 0;">+</button>
            </div>
            <button type="button" class="btn-danger btn-small zmazat-riadok-btn" style="flex: 0.5; margin-left: 5px;">X</button>

            <textarea class="polozka-popis" rows="2" placeholder="Technický popis (zobrazí sa v PDF pod cenovou tabuľkou)" style="width: 100%; margin-top: 8px; padding: 6px; font-size: 13px; background-color: var(--input-bg-color); color: var(--text-muted-color); border: 1px dashed var(--border-color); border-radius: 4px; display: ${(p.kategoria === 'zariadenie' && textPopisu.trim() !== '') ? 'block' : 'none'}; resize: vertical;">${_escapeHtml(textPopisu)}</textarea>
        `;
        obal.appendChild(div);
        pripojUdalostiRiadku(div); // Aj vnútri balíka fungujú manuálne úpravy!
    });

    // Pravidlo C: Logika Dávkovacieho pripočítavania
    kontajner.querySelector('.zmazat-balik-btn').addEventListener('click', () => {
        kontajner.remove();
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    });

    const inputNasobic = kontajner.querySelector('.balik-nasobic');
    kontajner.querySelector('.balik-plus').addEventListener('click', () => {
        inputNasobic.value = parseInt(inputNasobic.value) + 1;
        kontajner.querySelectorAll('.polozka-riadok').forEach(riadok => {
            const inputMnozstvo = riadok.querySelector('.polozka-mnozstvo');
            const zaklad = parseFloat(riadok.dataset.zakladneMnozstvo) || 0;
            const aktualne = parseFloat(inputMnozstvo.value) || 0;
            // Prihodí normu k aktuálnemu stavu (zachováva manuálne rezervy)
            inputMnozstvo.value = Number((aktualne + zaklad).toFixed(2)); 
        });
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    });

    kontajner.querySelector('.balik-minus').addEventListener('click', () => {
        const nasobic = parseInt(inputNasobic.value);
        if (nasobic > 1) {
            inputNasobic.value = nasobic - 1;
            kontajner.querySelectorAll('.polozka-riadok').forEach(riadok => {
                const inputMnozstvo = riadok.querySelector('.polozka-mnozstvo');
                const zaklad = parseFloat(riadok.dataset.zakladneMnozstvo) || 0;
                const aktualne = parseFloat(inputMnozstvo.value) || 0;
                let nove = aktualne - zaklad;
                if (nove < 0) nove = 0; // Brzda, aby sme nešli do mínusu
                inputMnozstvo.value = Number(nove.toFixed(2));
            });
            prepocitajSumy();
            ulozRozpracovanuPonuku();
        }
    });
}
document.getElementById('pridat-zlavu-btn').addEventListener('click', () => {
    pridajZlavu();
    ulozRozpracovanuPonuku();
});

function pridajZlavu(typ = 'globalna', hodnota = 0, zamknuta = '') {
    const div = document.createElement('div');
    div.className = 'zlava-riadok flex-row';
    div.dataset.zamknuta = zamknuta;

    div.innerHTML = `
        <select class="zlava-typ" style="flex: 2;" ${zamknuta === 'ano' ? 'disabled' : ''}>
            <option value="zariadenie" ${typ==='zariadenie'?'selected':''}>🔵 Na zariadenia</option>
            <option value="material" ${typ==='material'?'selected':''}>🟡 Na materiál</option>
            <option value="praca" ${typ==='praca'?'selected':''}>🟢 Na prácu</option>
            <option value="globalna" ${typ==='globalna'?'selected':''}>⚪ Na celú ponuku</option>
        </select>
        <input type="number" class="zlava-hodnota" value="${_escapeHtml(hodnota)}" min="0" max="100" style="flex: 1;" placeholder="%" ${zamknuta === 'ano' ? 'readonly' : ''} ${zamknuta === 'ano' ? 'title="Klikni pre manuálnu úpravu"' : ''}>
        <button type="button" class="btn-danger btn-small zmazat-riadok-btn" style="flex: 0.5;">X</button>
    `;
    document.getElementById('zoznam-zliav').appendChild(div);
    
    // Ochrana zmazania starej zľavy v súpise
    const zmazBtn = div.querySelector('.zmazat-riadok-btn');
    zmazBtn.addEventListener('click', (e) => {
        if (window.jeRezimSupis && div.dataset.zamknuta === 'ano') {
            alert('Pôvodne dohodnuté zľavy z cenovej ponuky nie je možné v súpise prác vymazať.');
            e.stopImmediatePropagation();
            return;
        }
    });

    // Ochrana prepísania hodnoty zľavy (odomknutie na klik)
    const hodnotaInput = div.querySelector('.zlava-hodnota');
    if (zamknuta === 'ano') {
        hodnotaInput.style.backgroundColor = 'var(--card-bg-color)';
        hodnotaInput.style.color = 'var(--text-muted-color)';
    }
    
    hodnotaInput.addEventListener('click', () => {
        if (window.jeRezimSupis && div.dataset.zamknuta === 'ano' && hodnotaInput.readOnly) {
            if (confirm('Chceš naozaj zmeniť túto pôvodne dohodnutú zľavu?')) {
                hodnotaInput.readOnly = false;
                hodnotaInput.style.backgroundColor = 'var(--input-bg-color)';
                hodnotaInput.style.color = 'var(--text-color)';
                hodnotaInput.focus();
            }
        }
    });

    pripojUdalostiRiadku(div);
}

function pripojUdalostiRiadku(div) {
    // Reakcia na manuálne prepísanie
    div.querySelectorAll('input, select').forEach(input => {
        input.addEventListener('input', prepocitajSumy);
    });
    
    // Zmazanie riadku
    div.querySelector('.zmazat-riadok-btn').addEventListener('click', () => {
        div.remove();
        prepocitajSumy();
        ulozRozpracovanuPonuku();
    });

    // --- OCHRANA CENY (ZAMKNUTIE / ODOMKNUTIE) ---
    const cenaInput = div.querySelector('.polozka-cena');
    if (cenaInput) {
        // Použijeme priamo DOM vlastnosť miesto HTML atribútu
        cenaInput.readOnly = true;
        cenaInput.classList.add('polozka-cena-readonly');
        let casOdomknutia = 0;
        
        cenaInput.addEventListener('click', () => {
            if (cenaInput.readOnly) {
                // --- OCHRANA PRE SÚPIS PRÁC ---
                if (window.jeRezimSupis && div.dataset.zamknutaCena === 'ano') {
                    alert('V režime "Súpis prác" sú ceny z pôvodnej ponuky prísne uzamknuté.\n\nPre viacpráce pridajte na plochu úplne novú položku z Katalógu.');
                    return;
                }
                // ------------------------------
                if (confirm('Chceš manuálne upraviť jednotkovú cenu tejto položky?')) {
                    // Oddelíme odomknutie od samotného kliku, aby prehliadač neblokoval klávesnicu
                    setTimeout(() => {
                        cenaInput.readOnly = false;
                        cenaInput.classList.remove('polozka-cena-readonly');
                        cenaInput.classList.add('polozka-cena-editable');
                        cenaInput.focus();
                        cenaInput.select();
                        casOdomknutia = Date.now();
                    }, 50);
                }
            }
        });
        
        cenaInput.addEventListener('blur', () => {
            // Ak ubehlo menej ako 200ms od odomknutia, ignorujeme tento blur 
            // (ochrana proti falošnému poplachu z prehliadača po zatvorení okna)
            if (Date.now() - casOdomknutia < 200) {
                cenaInput.focus(); 
                return;
            }
            cenaInput.readOnly = true;
            cenaInput.classList.remove('polozka-cena-editable');
            cenaInput.classList.add('polozka-cena-readonly');
        });
    }
    // ---------------------------------------------
    
    // --- LOGIKA PRE TLAČIDLÁ + a - ---
    const mnozInput = div.querySelector('.polozka-mnozstvo');
    const minusBtn = div.querySelector('.mnoz-minus');
    const plusBtn = div.querySelector('.mnoz-plus');

    if (mnozInput && minusBtn && plusBtn) {
        minusBtn.addEventListener('click', () => {
            let aktualne = parseFloat(mnozInput.value) || 0;
            if (aktualne > 1) { // Nedovolíme ísť do nuly alebo mínusu
                mnozInput.value = aktualne - 1;
                prepocitajSumy();
                ulozRozpracovanuPonuku();
            }
        });

        plusBtn.addEventListener('click', () => {
            let aktualne = parseFloat(mnozInput.value) || 0;
            mnozInput.value = aktualne + 1;
            prepocitajSumy();
            ulozRozpracovanuPonuku();
        });
    }
    // --------------------------------------
    
    // Našepkávač
    const nazovInput = div.querySelector('.polozka-nazov');
    if (nazovInput) {
        nazovInput.addEventListener('focus', (e) => ukazNasepkavac(e.target, true));
        nazovInput.addEventListener('input', (e) => ukazNasepkavac(e.target, false));
        nazovInput.addEventListener('blur', () => setTimeout(schovajNasepkavac, 250));
    }
}

document.getElementById('nova-ponuka-btn').addEventListener('click', () => {
    if(confirm('Vymazať ponuku a začať novú?')) {
        window.jeRezimSupis = false;
        window.supisZdrojId = null;
        const banner = document.getElementById('supis-banner');
        if (banner) banner.style.display = 'none';
        document.querySelectorAll('#tab-ponuka input:not([type="checkbox"])').forEach(i => i.value = '');
        const profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
        if(document.getElementById('ponuka-poznamka-1')) document.getElementById('ponuka-poznamka-1').value = profil.poznamka1 || '';
        if(document.getElementById('ponuka-informacia-2')) document.getElementById('ponuka-informacia-2').value = profil.informacia2 || '';
        if(document.getElementById('ponuka-dodacie')) document.getElementById('ponuka-dodacie').value = 'dohodou';
        if(document.getElementById('ponuka-platobne')) document.getElementById('ponuka-platobne').value = 'zálohová platba';
        if(document.getElementById('ponuka-zaruka-zariadenie')) document.getElementById('ponuka-zaruka-zariadenie').value = '36 mesiacov na dodané zariadenia';
        if(document.getElementById('ponuka-zaruka-montaz')) document.getElementById('ponuka-zaruka-montaz').value = '36 mesiacov na montáž';
        if(document.getElementById('ponuka-miesto-vystavenia')) document.getElementById('ponuka-miesto-vystavenia').value = profil.miestoVystavenia || '';
        if(document.getElementById('ponuka-datum-vystavenia')) document.getElementById('ponuka-datum-vystavenia').value = new Date().toISOString().split('T')[0];
        if(document.getElementById('ponuka-znacka')) document.getElementById('ponuka-znacka').value = '';
        document.getElementById('zoznam-poloziek').innerHTML = '';
        document.getElementById('zoznam-zliav').innerHTML = '';
        // Nová ponuka → DPH default zapnuté (ak je firma platca, prepínač sa ukáže)
        const dphToggleNova = document.getElementById('ponuka-dph-toggle');
        if (dphToggleNova) dphToggleNova.checked = true;
        aktualizujDPHprepinacViditelnost();
        pridajRiadok();
        generujNoveCislo();
        prepocitajSumy();
        ulozRozpracovanuPonuku();
        aktualizujNadpisPonuky();
    }
});

// Prepínač DPH v ponuke → prepočítaj sumy + ulož
(function initDphPrepinac() {
    const t = document.getElementById('ponuka-dph-toggle');
    if (t) t.addEventListener('change', () => { prepocitajSumy(); ulozRozpracovanuPonuku(); });
})();

// Live update titulku pri písaní mena klienta
(function initPonukaTitulokListener() {
    const meno = document.getElementById('meno-zakaznika');
    if (meno) meno.addEventListener('input', aktualizujNadpisPonuky);
})();

// ==========================================
// UNIVERZÁLNY NAŠEPKÁVAČ 
// ==========================================
let nasepkavacDiv = document.getElementById('vlastny-nasepkavac');
if (!nasepkavacDiv) {
    nasepkavacDiv = document.createElement('div');
    nasepkavacDiv.id = 'vlastny-nasepkavac';
    document.body.appendChild(nasepkavacDiv);
}

function ukazNasepkavac(inputElement, vsetko = false) {
    const hodnota = inputElement.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    nasepkavacDiv.innerHTML = '';

    const jeVBaliku = inputElement.classList.contains('b-nazov');
    const zoradenyKatalog = [...katalog].sort((a, b) => a.nazov.localeCompare(b.nazov, 'sk'));
    const zhody = zoradenyKatalog.filter(p => {
        if (jeVBaliku && p.typ === 'balik') return false;
        if (p.vyzadujeKontrolu) return false; // NOVÝ RIADOK: Skryje chybné položky
        const nazovBezDiakritiky = p.nazov.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return vsetko || nazovBezDiakritiky.includes(hodnota);
    });

    // Pre klávesnicovú navigáciu si pamätáme, ktorý input je "aktívny"
    nasepkavacDiv._aktivnyInput = inputElement;

    if (zhody.length > 0) {
        zhody.forEach(polozka => {
            const div = document.createElement('div');
            div.className = 'nasepkavac-polozka';

            // Farebná bodka kategórie / balíčka
            const triedaBodky = polozka.typ === 'balik'
                ? 'k-balik'
                : (polozka.kategoria === 'zariadenie' ? 'k-zariadenie'
                    : polozka.kategoria === 'praca' ? 'k-praca'
                    : 'k-material');

            if (polozka.typ === 'balik' && !jeVBaliku) {
                // BEZPEČNOSŤ: počet berieme len zo skutočného poľa (v cudzej zálohe
                // môže byť namiesto poľa objekt s podvrhnutým "length").
                const pocet = Array.isArray(polozka.polozky) ? polozka.polozky.length : 0;
                div.innerHTML = `<span class="nasepkavac-bodka ${triedaBodky}"></span><span class="np-text"><strong>📦 ${_escapeHtml(polozka.nazov)}</strong> <small>(${pocet} položiek)</small></span>`;
            } else {
                div.innerHTML = `<span class="nasepkavac-bodka ${triedaBodky}"></span><span class="np-text">${_escapeHtml(polozka.nazov)} - ${_escapeHtml(polozka.cena)} € / ${_escapeHtml(polozka.mj || 'ks')}</span>`;
            }

            // Centrálny výber — dostupný pre klik aj pre Enter
            const vyberPolozku = () => {
                if (jeVBaliku) {
                    const riadok = inputElement.closest('.balik-polozka-riadok');
                    inputElement.value = polozka.nazov;
                    riadok.querySelector('.b-cena').value = polozka.cena;
                    riadok.querySelector('.b-kat').value = polozka.kategoria;
                    if(riadok.querySelector('.b-mj') && polozka.mj) {
                        riadok.querySelector('.b-mj').value = polozka.mj;
                    }
                } else {
                    const riadok = inputElement.closest('.polozka-riadok');
                    if (polozka.typ === 'balik' && polozka.polozky) {
                        pridajBalikNaPlochu(polozka.nazov, polozka.polozky);
                        riadok.remove(); // Zmaže ten prázdny riadok, z ktorého si vyhľadával
                    } else {
                        inputElement.value = polozka.nazov;
                        riadok.querySelector('.polozka-cena').value = polozka.cena;
                        riadok.dataset.kategoria = polozka.kategoria;
                        riadok.dataset.mj = polozka.mj || 'ks';
                        riadok.dataset.dph = polozka.dph || '23';

                        // Zobrazenie a naplnenie technického popisu z katalógu
                        const popisArea = riadok.querySelector('.polozka-popis');
                        if (popisArea) {
                            if (polozka.kategoria === 'zariadenie' && polozka.popis && polozka.popis.trim() !== '') {
                                popisArea.style.display = 'block';
                                popisArea.value = polozka.popis;
                            } else {
                                popisArea.style.display = 'none';
                                popisArea.value = '';
                            }
                        }
                    }
                    prepocitajSumy();
                    ulozRozpracovanuPonuku();
                }
                schovajNasepkavac();
            };

            div.onmousedown = (e) => {
                e.preventDefault();
                vyberPolozku();
            };
            // Reference pre klávesnicový Enter
            div._vyberPolozku = vyberPolozku;

            nasepkavacDiv.appendChild(div);
        });

        // Šírka našepkávača nezávisí od úzkeho políčka názvu — roztiahne sa,
        // aby sa zmestili aj dlhé názvy líšiace sa len koncovkou. Ak by pretiekol
        // z obrazovky, posunie sa doľava. (Dlhý názov sa navyše môže zalomiť — CSS.)
        const rect = inputElement.getBoundingClientRect();
        const medzera = 12;
        const viewportW = document.documentElement.clientWidth;
        const sirka = Math.max(rect.width, Math.min(440, viewportW - medzera * 2));
        let left = rect.left + window.scrollX;
        const maxLeft = window.scrollX + viewportW - medzera - sirka;
        if (left > maxLeft) left = Math.max(window.scrollX + medzera, maxLeft);
        nasepkavacDiv.style.left = left + 'px';
        nasepkavacDiv.style.top = rect.bottom + window.scrollY + 'px';
        nasepkavacDiv.style.width = sirka + 'px';
        nasepkavacDiv.style.display = 'block';
    } else {
        schovajNasepkavac();
    }
}
function schovajNasepkavac() {
    nasepkavacDiv.style.display = 'none';
    nasepkavacDiv._aktivnyInput = null;
}

// ==========================================
// KLÁVESNICOVÁ NAVIGÁCIA V NAŠEPKÁVAČI
// ==========================================
document.addEventListener('keydown', (e) => {
    // Reagujeme len ak je našepkávač zobrazený
    if (!nasepkavacDiv || nasepkavacDiv.style.display !== 'block') return;
    // ... a len ak má focus jeho "aktívny" input (aby sme neblokovali inú klávesnicu)
    if (document.activeElement !== nasepkavacDiv._aktivnyInput) return;

    const polozky = Array.from(nasepkavacDiv.querySelectorAll('.nasepkavac-polozka'));
    if (polozky.length === 0) return;

    let idx = polozky.findIndex(p => p.classList.contains('zvyraznena'));

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        idx = (idx < 0) ? 0 : (idx + 1) % polozky.length;
        polozky.forEach((p, i) => p.classList.toggle('zvyraznena', i === idx));
        polozky[idx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        idx = (idx <= 0) ? polozky.length - 1 : idx - 1;
        polozky.forEach((p, i) => p.classList.toggle('zvyraznena', i === idx));
        polozky[idx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
        if (idx < 0) return; // nič neoznačené — nech funguje default Enter (submit)
        e.preventDefault();
        if (typeof polozky[idx]._vyberPolozku === 'function') {
            polozky[idx]._vyberPolozku();
        }
    } else if (e.key === 'Escape') {
        e.preventDefault();
        schovajNasepkavac();
    }
});

// ==========================================
// MATEMATIKA
// ==========================================
// =====================================================
// DPH V PONUKE — per‑ponuka prepínač
// =====================================================
// "Efektívna DPH" sa účtuje len ak je firma platcom DPH (profil) A ZÁROVEŇ
// je zapnutý prepínač v ponuke. Prepínač sa zobrazuje len platcovi DPH.
// Vypnutie slúži na režim prenosu daňovej povinnosti (medzi platcami) —
// IČ DPH preto zostáva na doklade (viazané na profil, nie na tento prepínač).
function jeFirmaPlatcaDPH() {
    const el = document.getElementById('som-platca-dph');
    return el ? el.checked : false;
}
function jeDPHvPonuke() {
    const toggle = document.getElementById('ponuka-dph-toggle');
    return toggle ? toggle.checked : true; // default zapnuté (aj pre staré ponuky)
}
function jeEfektivnaDPH() {
    return jeFirmaPlatcaDPH() && jeDPHvPonuke();
}
// Prepínač DPH ukáž len ak je firma platcom DPH; inak skry (DPH neexistuje).
function aktualizujDPHprepinacViditelnost() {
    const obal = document.getElementById('obal-dph-prepinac');
    if (obal) obal.style.display = jeFirmaPlatcaDPH() ? 'block' : 'none';
}

function prepocitajSumy() {
    // 1. Zistíme zľavy
    let zlavyPerc = { zariadenie: 0, material: 0, praca: 0, globalna: 0 };
    document.querySelectorAll('.zlava-riadok').forEach(riadok => {
        const typ = riadok.querySelector('.zlava-typ').value;
        const hodnota = parseFloat(riadok.querySelector('.zlava-hodnota').value) || 0;
        if(typ && hodnota > 0) zlavyPerc[typ] += hodnota;
    });

    const platcaDPH = jeEfektivnaDPH();

    let sumyKat = {
        zariadenie: { hrube: 0, dphKat: 0, dphCelkom: 0 },
        material: { hrube: 0, dphKat: 0, dphCelkom: 0 },
        praca: { hrube: 0, dphKat: 0, dphCelkom: 0 }
    };

    let rekapitulaciaDPH = {}; // Nová pamäť pre rozpis sadzieb

    // 2. Nový výpočet prechádza každý riadok a rešpektuje jeho DPH a zľavy
    document.querySelectorAll('.polozka-riadok').forEach(riadok => {
        const kategoria = riadok.dataset.kategoria || 'material';
        const mnoz = parseFloat(riadok.querySelector('.polozka-mnozstvo').value) || 0;
        const cena = parseFloat(riadok.querySelector('.polozka-cena').value) || 0;
        const dphSadzba = parseFloat(riadok.dataset.dph) || 23;

        if (sumyKat[kategoria] !== undefined) {
            const hrube = mnoz * cena;
            sumyKat[kategoria].hrube += hrube;

            const poKatZlave = hrube * (1 - zlavyPerc[kategoria] / 100);
            sumyKat[kategoria].dphKat += poKatZlave * (dphSadzba / 100);
            
            const poGlobalnejZlave = poKatZlave * (1 - zlavyPerc.globalna / 100);
            sumyKat[kategoria].dphCelkom += poGlobalnejZlave * (dphSadzba / 100);

            // Zápis do rekapitulácie
            if (platcaDPH) {
                if (!rekapitulaciaDPH[dphSadzba]) {
                    rekapitulaciaDPH[dphSadzba] = { zaklad: 0, dph: 0 };
                }
                rekapitulaciaDPH[dphSadzba].zaklad += poGlobalnejZlave;
                rekapitulaciaDPH[dphSadzba].dph += poGlobalnejZlave * (dphSadzba / 100);
            }
        }
    });

    let kategHtml = '';
    let zakladPredGlobalnou = 0;
    let sumaDPHFinálna = 0;
    const nazvyKategorii = { zariadenie: 'Zariadenia', material: 'Inštalačný materiál', praca: 'Práca a Služby' };

    // 3. Vykreslenie pre každú kategóriu zvlášť
    ['zariadenie', 'material', 'praca'].forEach(kat => {
        let medzisucet = sumyKat[kat].hrube;
        if (medzisucet > 0) {
            let zlavaSuma = medzisucet * (zlavyPerc[kat] / 100);
            let poZlave = medzisucet - zlavaSuma;
            let dphSumaKat = platcaDPH ? sumyKat[kat].dphKat : 0;
            let sDphSumaKat = poZlave + dphSumaKat;

            zakladPredGlobalnou += poZlave;
            sumaDPHFinálna += platcaDPH ? sumyKat[kat].dphCelkom : 0;

            kategHtml += `<div style="background: var(--input-bg-color, #2d2d2d); border: 1px solid var(--input-border-color, #4b5563); border-radius: 6px; padding: 12px; margin-bottom: 12px;">`;
            kategHtml += `<strong style="display: block; margin-bottom: 8px; color: var(--accent-color, #facc15); font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">${nazvyKategorii[kat]}</strong>`;
            
            if (zlavaSuma > 0) {
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 13px; color: var(--text-muted-color, #9ca3af); margin-bottom: 3px;"><span>Pôvodná cena:</span><span>${medzisucet.toFixed(2)} €</span></div>`;
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 13px; color: var(--danger-btn-bg-color, #ef4444); margin-bottom: 8px;"><span>Zľava (${zlavyPerc[kat]}%):</span><span>-${zlavaSuma.toFixed(2)} €</span></div>`;
            }
            
            if (platcaDPH) {
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 14px; color: var(--text-color, #d1d5db); margin-bottom: 3px;"><span>Cena bez DPH:</span><span>${poZlave.toFixed(2)} €</span></div>`;
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 14px; color: var(--text-muted-color, #9ca3af); margin-bottom: 8px;"><span>DPH:</span><span>${dphSumaKat.toFixed(2)} €</span></div>`;
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 16px; color: var(--text-color, #ffffff); font-weight: bold; padding-top: 8px; border-top: 1px solid var(--input-border-color, #4b5563);"><span>Spolu s DPH:</span><span>${sDphSumaKat.toFixed(2)} €</span></div>`;
            } else {
                kategHtml += `<div style="display: flex; justify-content: space-between; font-size: 16px; color: var(--text-color, #ffffff); font-weight: bold; padding-top: 8px; border-top: 1px solid var(--input-border-color, #4b5563);"><span>Cena spolu:</span><span>${poZlave.toFixed(2)} €</span></div>`;
            }
            kategHtml += `</div>`;
        }
    });

    document.getElementById('rekapitulacia-kategorie').innerHTML = kategHtml || '<div style="text-align: center; color: var(--text-muted-color); font-size: 14px;">Zatiaľ neboli pridané žiadne položky.</div>';

    // 4. Globálna matematika a finálne sumy
    let zakladBezDPH = zakladPredGlobalnou;
    let globalZlavaHtml = '';
    
    if (zlavyPerc.globalna > 0 && zakladPredGlobalnou > 0) {
        let globalZlavaSuma = zakladPredGlobalnou * (zlavyPerc.globalna / 100);
        zakladBezDPH -= globalZlavaSuma;
        globalZlavaHtml = `<div style="display: flex; justify-content: space-between; color: var(--danger-btn-bg-color); font-size: 14px;"><span>Globálna zľava z celku (${zlavyPerc.globalna}%):</span><span>-${globalZlavaSuma.toFixed(2)} €</span></div>`;
    }
    document.getElementById('zobrazenie-aplikovanych-zliav-global').innerHTML = globalZlavaHtml;

    let konecnaSuma = zakladBezDPH + sumaDPHFinálna;

    if (platcaDPH) {
        document.getElementById('zobrazenie-zaklad-bez-dph').style.display = 'flex';
        document.getElementById('zobrazenie-dph').style.display = 'block'; 

        // Generovanie tabuľky rozpisu DPH do vizuálu
        let dphRozpisHtml = '';
        Object.keys(rekapitulaciaDPH).sort((a,b) => b - a).forEach(sadzba => {
            if (rekapitulaciaDPH[sadzba].zaklad > 0) {
                dphRozpisHtml += `<div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 5px; padding-bottom: 5px; border-bottom: 1px dashed var(--input-border-color);">
                    <span style="color: var(--text-muted-color);">Základ (${sadzba}%): <span style="color: var(--text-color);">${rekapitulaciaDPH[sadzba].zaklad.toFixed(2)} €</span></span>
                    <span style="color: var(--text-muted-color);">DPH: <span style="color: var(--text-color);">${rekapitulaciaDPH[sadzba].dph.toFixed(2)} €</span></span>
                </div>`;
            }
        });
        
        dphRozpisHtml += `<div style="display: flex; justify-content: space-between; font-size: 16px; margin-top: 10px;">
            <span>Celková DPH:</span>
            <span style="font-weight: bold;">${sumaDPHFinálna.toFixed(2)} €</span>
        </div>`;

        document.getElementById('zobrazenie-dph').innerHTML = dphRozpisHtml;
    } else {
        document.getElementById('zobrazenie-zaklad-bez-dph').style.display = 'none';
        document.getElementById('zobrazenie-dph').style.display = 'none';
    }

    document.getElementById('zaklad-bez-dph').innerText = zakladBezDPH.toFixed(2) + ' €';
    document.getElementById('konecna-suma').innerText = konecnaSuma.toFixed(2);

    // Text pri celkovej sume: "SPOLU" (s DPH) / "SPOLU (bez DPH)" (prenos DP alebo neplatca)
    const lbl = document.getElementById('konecna-suma-label');
    if (lbl) lbl.textContent = platcaDPH ? 'SPOLU:' : 'SPOLU (bez DPH):';
}

// ==========================================
// SPRÁVA KATALÓGU A BALÍČKOV
// ==========================================
// Odkaz na objekt položky/balíčka, ktorý je práve vo formulári úpravy.
// Skryté pole katalog-uprava-id slúži už len ako príznak "prebieha úprava";
// skutočná pozícia v poli sa zisťuje až pri ukladaní (katalog.indexOf), lebo
// zapamätané poradie môže medzitým zostarnúť (zmazanie inej položky, sync z Drive).
let _upravovanaPolozkaKatalogu = null;

// Prehliadač môže po znovunačítaní stránky vrátiť hodnotu skrytého poľa
// (obnova formulárov). Príznak úpravy bez odkazu na položku nedáva zmysel,
// preto ho pri čerstvom načítaní stránky vynulujeme.
window.addEventListener('pageshow', (e) => {
    if (e.persisted) return; // návrat z pamäte prehliadača — stav JS aj formulára ostal celý
    const pole = document.getElementById('katalog-uprava-id');
    if (pole && pole.value !== '' && !_upravovanaPolozkaKatalogu) pole.value = '';
});

// Počas úpravy sa typ (Položka/Balíček) prepnúť nedá — uloženie by nahradilo
// balíček položkou alebo naopak. Rozrobenú úpravu pri tom NEzahadzujeme (omylom
// ťuknuté tlačidlo by zmazalo rozpísaný balíček), len to oznámime.
// Vráti true, ak sa prepnutie zablokovalo.
function _blokujPrepnutieTypuPocasUpravy(kliknutyTyp) {
    if (document.getElementById('katalog-uprava-id').value === '') return false;
    if (document.getElementById('katalog-typ-vstupu').value === kliknutyTyp) return false;
    if (typeof ukazToast === 'function') ukazToast('Počas úpravy sa typ nedá prepnúť – úpravu najprv ulož alebo zruš.', 'info', 4000);
    return true;
}

// Upravovaná položka už v poli katalog nie je (bola zmazaná, alebo sa katalóg
// medzitým vymenil synchronizáciou). Nič neukladáme a povieme prečo.
function _odmietniUlozenieUpravy() {
    const povodna = _upravovanaPolozkaKatalogu;
    const kluc = povodna ? _idKatalogPolozky(povodna) : null;
    const rovnakaExistuje = !!kluc && katalog.some(p => p && _idKatalogPolozky(p) === kluc);
    if (rovnakaExistuje) {
        // Položka v katalógu je, len v novom (stiahnutom) zozname — formulár
        // vyprázdnime, aby ďalšie Uložiť nevyrobilo duplicitu.
        document.getElementById('zrusit-upravu-btn').click();
        alert('Katalóg sa medzitým aktualizoval, preto sa nič neuložilo.\n\nOtvor úpravu položky znova (ceruzka v zozname) a zmenu zopakuj.');
        return;
    }
    document.getElementById('katalog-uprava-id').value = "";
    _upravovanaPolozkaKatalogu = null;
    document.getElementById('katalog-form-nadpis').innerText = 'Pridať do katalógu';
    // Tlačidlo Zrušiť musí byť viditeľné, aby sa vyplnený formulár dal vyprázdniť.
    document.getElementById('zrusit-upravu-btn').style.display = 'block';
    alert('Upravovaná položka už v katalógu nie je. Nič sa neuložilo.\n\nFormulár ostal vyplnený – ak ju chceš pridať ako novú, klikni znova na Uložiť. Inak klikni Zrušiť.');
}

document.getElementById('btn-typ-polozka').addEventListener('click', () => {
    if (_blokujPrepnutieTypuPocasUpravy('polozka')) return;
    document.getElementById('btn-typ-polozka').className = 'btn-primary btn-small';
    document.getElementById('btn-typ-balik').className = 'btn-secondary btn-small';
    document.getElementById('katalog-sekcia-polozka').style.display = 'block';
    document.getElementById('katalog-sekcia-balik').style.display = 'none';
    document.getElementById('katalog-typ-vstupu').value = 'polozka';
});

document.getElementById('btn-typ-balik').addEventListener('click', () => {
    if (_blokujPrepnutieTypuPocasUpravy('balik')) return;
    document.getElementById('btn-typ-balik').className = 'btn-primary btn-small';
    document.getElementById('btn-typ-polozka').className = 'btn-secondary btn-small';
    document.getElementById('katalog-sekcia-polozka').style.display = 'none';
    document.getElementById('katalog-sekcia-balik').style.display = 'block';
    document.getElementById('katalog-typ-vstupu').value = 'balik';
    
    if(document.getElementById('zoznam-poloziek-balika').children.length === 0) {
        pridajRiadokDoBalika();
    }
});

document.getElementById('pridat-do-balika-btn').addEventListener('click', () => {
    pridajRiadokDoBalika();
});

function pridajRiadokDoBalika(kategoria='material', nazov='', mnoz=1, mj='ks', cena='') {
    const div = document.createElement('div');
    div.className = 'balik-polozka-riadok flex-row';
    div.style.marginBottom = '5px';
    div.innerHTML = `
        ${_SIPKY_PRESUN_HTML}
        <select class="b-kat" style="flex: 1; padding: 6px; font-size: 14px;">
            <option value="zariadenie" ${kategoria==='zariadenie'?'selected':''}>🔵 Zariadenie</option>
            <option value="material" ${kategoria==='material'?'selected':''}>🟡 Materiál</option>
            <option value="praca" ${kategoria==='praca'?'selected':''}>🟢 Práca</option>
        </select>
        <input type="text" class="b-nazov" value="${_escapeHtml(nazov)}" placeholder="Názov" style="flex: 2; padding: 6px; font-size: 14px;">
        <input type="number" class="b-mnoz" value="${_escapeHtml(mnoz)}" placeholder="Mn." style="flex: 0.8; padding: 6px; font-size: 14px;">
        <select class="b-mj" style="flex: 0.8; padding: 6px; font-size: 14px;">
            <option value="ks" ${mj==='ks'?'selected':''}>ks</option>
            <option value="m" ${mj==='m'?'selected':''}>m</option>
            <option value="m2" ${mj==='m2'?'selected':''}>m²</option>
            <option value="m³" ${mj==='m³'?'selected':''}>m³</option>
            <option value="kg" ${mj==='kg'?'selected':''}>kg</option>
            <option value="km" ${mj==='km'?'selected':''}>km</option>
            <option value="hod" ${mj==='hod'?'selected':''}>hod</option>
            <option value="set" ${mj==='set'?'selected':''}>set</option>
            <option value="bal" ${mj==='bal'?'selected':''}>bal</option>
            <option value="kpl" ${mj==='kpl'?'selected':''}>kpl</option>
        </select>
        <input type="number" class="b-cena" value="${_escapeHtml(cena)}" placeholder="€" style="flex: 1; padding: 6px; font-size: 14px;">
        <button type="button" class="btn-danger btn-small" onclick="this.parentElement.remove()" style="padding: 6px;">X</button>
    `;
    document.getElementById('zoznam-poloziek-balika').appendChild(div);
    _pripojSipkyPresunu(div, null);

    const nazovInput = div.querySelector('.b-nazov');
    nazovInput.addEventListener('focus', (e) => ukazNasepkavac(e.target, true));
    nazovInput.addEventListener('input', (e) => ukazNasepkavac(e.target, false));
    nazovInput.addEventListener('blur', () => setTimeout(schovajNasepkavac, 250));
}

// Dynamické zobrazenie tlačidla pre Technický popis
document.getElementById('katalog-kategoria').addEventListener('change', function() {
    const btnPopis = document.getElementById('btn-ukaz-popis');
    const boxPopis = document.getElementById('box-technicky-popis');
    
    if (this.value === 'zariadenie') {
        btnPopis.style.display = boxPopis.style.display === 'block' ? 'none' : 'inline-block';
    } else {
        btnPopis.style.display = 'none';
        boxPopis.style.display = 'none';
        document.getElementById('katalog-popis').value = ''; // Vymažeme text, ak zmení kategóriu
    }
});

document.getElementById('btn-ukaz-popis').addEventListener('click', function() {
    this.style.display = 'none';
    document.getElementById('box-technicky-popis').style.display = 'block';
});

document.getElementById('ulozit-do-katalogu-btn').addEventListener('click', () => {
    const rezim = document.getElementById('katalog-typ-vstupu').value;
    const upravaId = document.getElementById('katalog-uprava-id').value;

    // Pri úprave zisťujeme skutočnú pozíciu položky až teraz, podľa odkazu na
    // objekt. Ak už v katalógu nie je, nič neuložíme (predtým sa prepísala
    // cudzia položka alebo v poli vznikla diera).
    let indexUpravy = -1;
    if (upravaId !== "") {
        indexUpravy = _upravovanaPolozkaKatalogu ? katalog.indexOf(_upravovanaPolozkaKatalogu) : -1;
        if (indexUpravy === -1) {
            _odmietniUlozenieUpravy();
            return;
        }
    }

    if (rezim === 'polozka') {
        const kategoria = document.getElementById('katalog-kategoria').value;
        const nazov = document.getElementById('katalog-nazov').value.trim();
        const mj = document.getElementById('katalog-mj').value;
        const cena = parseFloat(document.getElementById('katalog-cena').value);
        const dph = document.getElementById('katalog-dph').value;
        const popis = document.getElementById('katalog-popis').value.trim();

        if (nazov && !isNaN(cena)) {
            if (upravaId !== "") {
                katalog[indexUpravy] = { typ: 'polozka', kategoria, nazov, mj, cena, dph, popis };
            } else {
                katalog.push({ typ: 'polozka', kategoria, nazov, mj, cena, dph, popis }); 
            }
            
            // --- NOVÉ: Hromadná aktualizácia cien vo všetkých balíčkoch v katalógu ---
            katalog.forEach(katPolozka => {
                if (katPolozka.typ === 'balik' && katPolozka.polozky) {
                    katPolozka.polozky.forEach(bp => {
                        if (bp.nazov.trim().toLowerCase() === nazov.toLowerCase()) {
                            bp.cena = cena;
                            bp.dph = dph;
                        }
                    });
                }
            });
            // -------------------------------------------------------------------------
            
            dokonciUlozenieKatalogu();
        } else {
            alert('Vyplň názov a platnú cenu.');
        }
    } else {
        const nazovBalika = document.getElementById('balik-nazov').value.trim();
        const riadkyBalika = document.querySelectorAll('.balik-polozka-riadok');
        let polozkyUlozene = [];
        
        riadkyBalika.forEach(r => {
            const kat = r.querySelector('.b-kat').value;
            const naz = r.querySelector('.b-nazov').value.trim();
            const mnoz = parseFloat(r.querySelector('.b-mnoz').value) || 1;
            const mj = r.querySelector('.b-mj').value;
            const cena = parseFloat(r.querySelector('.b-cena').value) || 0;
            
            if (naz) {
                polozkyUlozene.push({ kategoria: kat, nazov: naz, mnozstvo: mnoz, mj: mj, cena: cena });
            }
        });
        
        if (nazovBalika && polozkyUlozene.length > 0) {
            if (upravaId !== "") {
                katalog[indexUpravy] = { typ: 'balik', nazov: nazovBalika, polozky: polozkyUlozene };
            } else {
                katalog.push({ typ: 'balik', nazov: nazovBalika, polozky: polozkyUlozene });
            }
            dokonciUlozenieKatalogu();
        } else {
            alert('Zadaj názov balíčka a aspoň jednu platnú položku dovnútra.');
        }
    }
});

function dokonciUlozenieKatalogu() {
    localStorage.setItem('easycena_katalog', JSON.stringify(katalog));
    if (typeof oznacZmeneny === 'function') oznacZmeneny('katalog');
    vykresliKatalog();

    document.getElementById('katalog-uprava-id').value = "";
    _upravovanaPolozkaKatalogu = null;
    document.getElementById('katalog-nazov').value = '';
    document.getElementById('katalog-cena').value = '';
    document.getElementById('katalog-kategoria').value = 'material';
    document.getElementById('katalog-popis').value = '';
    document.getElementById('box-technicky-popis').style.display = 'none';
    document.getElementById('btn-ukaz-popis').style.display = 'none';
    
    // NOVÉ PREDVYPLNENIE DPH Z PROFILU:
    const profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
    document.getElementById('katalog-dph').value = profil.sadzbaDph || '23'; 
    
    document.getElementById('balik-nazov').value = '';
    document.getElementById('zoznam-poloziek-balika').innerHTML = '';
    document.getElementById('zrusit-upravu-btn').style.display = 'none';
    document.getElementById('katalog-form-nadpis').innerText = 'Pridať do katalógu';
    document.getElementById('btn-typ-polozka').click();
    alert('Uložené do katalógu.');
}

// Stav pohľadu na katalóg (hľadanie + filter + triedenie)
let katalogHladaj = '';
const _katalogView = JSON.parse(localStorage.getItem('easycena_katalog_view') || '{}');
let katalogFilter  = _katalogView.filter  || 'vsetky';   // vsetky | material | zariadenie | praca | balik | napoplnenie
let katalogTriedit = _katalogView.triedit || 'nazov-asc'; // nazov-asc | nazov-desc | cena-asc | cena-desc

function _ulozKatalogView() {
    localStorage.setItem('easycena_katalog_view', JSON.stringify({
        filter: katalogFilter,
        triedit: katalogTriedit
    }));
}

// Helper: virtuálna cena pre triedenie — položka má vlastnú cenu, balíček počíta sumu
function _katalogCenaPreTriedenie(p) {
    if (p.typ === 'balik' && Array.isArray(p.polozky)) {
        return p.polozky.reduce((s, x) => s + (parseFloat(x.cena) || 0) * (parseFloat(x.mnozstvo) || 0), 0);
    }
    return parseFloat(p.cena) || 0;
}

function vykresliKatalog() {
    const zoznam = document.getElementById('zoznam-v-katalogu');
    const statBox = document.getElementById('katalog-statistiky');
    zoznam.innerHTML = '';

    // 1a. Filter podľa typu (Všetky / Materiál / Zariadenie / Práca / Balíček / Na doplnenie)
    let zoradenyKatalog = katalog.filter(p => {
        if (katalogFilter === 'vsetky')      return true;
        if (katalogFilter === 'balik')       return p.typ === 'balik';
        if (katalogFilter === 'napoplnenie') return !!p.vyzadujeKontrolu;
        // material / zariadenie / praca — len bežné položky príslušnej kategórie
        return p.typ !== 'balik' && p.kategoria === katalogFilter;
    });

    // 1b. Filter podľa hľadania (názov položky/balíčka, bez diakritiky)
    const hladaj = _bezDiakritiky(katalogHladaj.trim());
    if (hladaj !== '') {
        zoradenyKatalog = zoradenyKatalog.filter(p => _bezDiakritiky(p.nazov).includes(hladaj));
    }

    // 1c. Triedenie
    zoradenyKatalog = zoradenyKatalog.slice();
    if (katalogTriedit === 'nazov-asc') {
        zoradenyKatalog.sort((a, b) => a.nazov.localeCompare(b.nazov, 'sk'));
    } else if (katalogTriedit === 'nazov-desc') {
        zoradenyKatalog.sort((a, b) => b.nazov.localeCompare(a.nazov, 'sk'));
    } else if (katalogTriedit === 'cena-desc') {
        zoradenyKatalog.sort((a, b) => _katalogCenaPreTriedenie(b) - _katalogCenaPreTriedenie(a));
    } else if (katalogTriedit === 'cena-asc') {
        zoradenyKatalog.sort((a, b) => _katalogCenaPreTriedenie(a) - _katalogCenaPreTriedenie(b));
    }

    // 3. Štatistiky (počítané z celého katalógu, aby boli stabilné)
    if (statBox) {
        const pocetPoloziek = katalog.filter(p => p.typ !== 'balik').length;
        const pocetBalickov = katalog.filter(p => p.typ === 'balik').length;
        const pocetNaDoplnenie = katalog.filter(p => p.vyzadujeKontrolu).length;
        const zobrazene = zoradenyKatalog.length;
        const celkom = katalog.length;
        const filtrAktivny = (hladaj !== '' || katalogFilter !== 'vsetky');

        const ozn = (filtrAktivny && zobrazene !== celkom)
            ? `<span class="stat-item">📂 Zobrazené: <span class="stat-cislo">${zobrazene}</span> z ${celkom}</span>`
            : `<span class="stat-item">📦 Položiek: <span class="stat-cislo">${pocetPoloziek}</span></span>
               <span class="stat-item">📋 Balíčkov: <span class="stat-cislo">${pocetBalickov}</span></span>`;

        const varovanie = pocetNaDoplnenie > 0
            ? `<span class="stat-item">⚠️ Na doplnenie: <span class="stat-warn">${pocetNaDoplnenie}</span></span>`
            : '';

        statBox.innerHTML = ozn + varovanie;
    }

    // 4. Prázdny stav
    if (zoradenyKatalog.length === 0) {
        const prazdny = document.createElement('div');
        prazdny.className = 'katalog-prazdny';
        if (katalog.length === 0) {
            prazdny.innerText = 'Katalóg je zatiaľ prázdny. Pridaj prvú položku alebo balíček vyššie.';
        } else if (hladaj !== '') {
            prazdny.innerText = 'Žiadna položka neodpovedá hľadanému výrazu.';
        } else {
            prazdny.innerText = 'V tomto filtri nie sú žiadne položky.';
        }
        zoznam.appendChild(prazdny);
        return;
    }

    zoradenyKatalog.forEach((polozka) => {
        const povodnyIndex = katalog.indexOf(polozka);
        const div = document.createElement('div');
        div.className = 'katalog-karta';
        if (polozka.vyzadujeKontrolu) div.classList.add('varovanie');

        // Trieda farebnej bodky podľa typu/kategórie (rovnako ako v našepkávači a v zozname ponuky)
        const triedaBodky = polozka.typ === 'balik'
            ? 'k-balik'
            : (polozka.kategoria === 'zariadenie' ? 'k-zariadenie'
                : polozka.kategoria === 'praca' ? 'k-praca'
                : 'k-material');

        // Štítok varovania pre vyzadujeKontrolu
        const stitokWarn = polozka.vyzadujeKontrolu
            ? '<span class="katalog-karta-stitok-warn">⚠️ Doplniť cenu / DPH</span>'
            : '';

        // Nadpis a detail riadok podľa typu (názvy escapované — XSS ochrana)
        let nazovHtml, detailHtml;
        if (polozka.typ === 'balik') {
            // BEZPEČNOSŤ: položky balíčka berieme len ak sú naozaj pole.
            const polozkyBalika = Array.isArray(polozka.polozky) ? polozka.polozky : [];
            const pocet = polozkyBalika.length;
            const sumaBalika = polozkyBalika.reduce((sum, p) => sum + ((parseFloat(p && p.cena) || 0) * (parseFloat(p && p.mnozstvo) || 0)), 0);
            nazovHtml  = `📦 ${_escapeHtml(polozka.nazov)}`;
            detailHtml = `Balíček (${pocet} položiek) — cca ${sumaBalika.toFixed(2)} €`;
        } else {
            const cena = (parseFloat(polozka.cena) || 0).toFixed(2);
            nazovHtml  = _escapeHtml(polozka.nazov);
            detailHtml = `${cena} € / ${_escapeHtml(polozka.mj || 'ks')}`;
        }

        div.innerHTML = `
            <span class="katalog-karta-bodka ${triedaBodky}"></span>
            <div class="katalog-karta-info">
                <span class="katalog-karta-nazov">${nazovHtml}${stitokWarn}</span>
                <div class="katalog-karta-detail">${detailHtml}</div>
            </div>
            <div class="katalog-karta-tlacidla">
                <button class="btn-secondary btn-small" onclick="duplikujKatalog(${povodnyIndex})" title="Duplikovať">📄</button>
                <button class="btn-secondary btn-small" onclick="upravKatalog(${povodnyIndex})" title="Upraviť">✏️</button>
                <button class="btn-danger btn-small" onclick="zmazZKatalogu(${povodnyIndex})" title="Zmazať">X</button>
            </div>
        `;
        zoznam.appendChild(div);
    });
}

// ==========================================
// VYHĽADÁVANIE / FILTER / TRIEDENIE V KATALÓGU
// ==========================================
(function initKatalogOvladace() {
    const input = document.getElementById('katalog-hladaj');
    const wrap  = document.getElementById('katalog-search-wrap');
    const clear = document.getElementById('katalog-hladaj-clear');
    const filterBox = document.getElementById('katalog-filter');
    const triedit   = document.getElementById('katalog-triedit');
    if (!input || !wrap || !clear || !filterBox || !triedit) return;

    // --- Search ---
    const refreshSearch = () => {
        katalogHladaj = input.value;
        wrap.classList.toggle('has-value', input.value.length > 0);
        vykresliKatalog();
    };
    input.addEventListener('input', refreshSearch);
    clear.addEventListener('click', () => {
        input.value = '';
        katalogHladaj = '';
        wrap.classList.remove('has-value');
        input.focus();
        vykresliKatalog();
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && input.value !== '') {
            e.preventDefault();
            input.value = '';
            katalogHladaj = '';
            wrap.classList.remove('has-value');
            vykresliKatalog();
        }
    });

    // --- Filter pills (typ položky) ---
    const oznacAktivnyFilter = () => {
        filterBox.querySelectorAll('.katalog-pill').forEach(btn => {
            btn.classList.toggle('aktivny', btn.dataset.filter === katalogFilter);
        });
    };
    oznacAktivnyFilter();
    filterBox.addEventListener('click', (e) => {
        const btn = e.target.closest('.katalog-pill');
        if (!btn) return;
        katalogFilter = btn.dataset.filter || 'vsetky';
        oznacAktivnyFilter();
        _ulozKatalogView();
        vykresliKatalog();
    });

    // --- Triedenie ---
    triedit.value = katalogTriedit;
    if (triedit.value === '') {
        triedit.value = 'nazov-asc';
        katalogTriedit = 'nazov-asc';
    }
    triedit.addEventListener('change', () => {
        katalogTriedit = triedit.value;
        _ulozKatalogView();
        vykresliKatalog();
    });
})();

function upravKatalog(index) {
    const p = katalog[index];
    if (!p) return; // zoznam na obrazovke je zastaraný — položka na tejto pozícii už nie je
    _upravovanaPolozkaKatalogu = p;
    document.getElementById('katalog-uprava-id').value = index;
    document.getElementById('zrusit-upravu-btn').style.display = 'block';
    window.scrollTo(0, 0);

    if (p.typ === 'balik') {
        document.getElementById('katalog-form-nadpis').innerText = 'Úprava balíčka';
        document.getElementById('btn-typ-balik').className = 'btn-primary btn-small';
        document.getElementById('btn-typ-polozka').className = 'btn-secondary btn-small';
        document.getElementById('katalog-sekcia-polozka').style.display = 'none';
        document.getElementById('katalog-sekcia-balik').style.display = 'block';
        document.getElementById('katalog-typ-vstupu').value = 'balik';
        document.getElementById('balik-nazov').value = p.nazov;
        
        const zoznamBalika = document.getElementById('zoznam-poloziek-balika');
        zoznamBalika.innerHTML = ''; 
        p.polozky.forEach(pol => pridajRiadokDoBalika(pol.kategoria, pol.nazov, pol.mnozstvo, pol.mj, pol.cena));
    } else {
        document.getElementById('katalog-form-nadpis').innerText = 'Úprava položky';
        document.getElementById('btn-typ-polozka').className = 'btn-primary btn-small';
        document.getElementById('btn-typ-balik').className = 'btn-secondary btn-small';
        document.getElementById('katalog-sekcia-polozka').style.display = 'block';
        document.getElementById('katalog-sekcia-balik').style.display = 'none';
        document.getElementById('katalog-typ-vstupu').value = 'polozka';
        document.getElementById('katalog-kategoria').value = p.kategoria;
        document.getElementById('katalog-nazov').value = p.nazov;
        if(p.mj) document.getElementById('katalog-mj').value = p.mj;
        document.getElementById('katalog-cena').value = p.cena;
        // DPH položky do formulára. Predtým sa nenačítala a pri uložení sa potichu
        // nahradila tým, čo bolo v poli. Stará položka bez DPH ukáže predvolenú
        // sadzbu z profilu (rovnako ako pri pridávaní novej položky).
        let profilPreDph = {};
        try { profilPreDph = JSON.parse(localStorage.getItem('easycena_profil')) || {}; } catch (e) {}
        document.getElementById('katalog-dph').value = (p.dph !== undefined && p.dph !== null && p.dph !== '')
            ? p.dph
            : (profilPreDph.sadzbaDph || '23');
        document.getElementById('katalog-popis').value = p.popis || '';
        if (p.kategoria === 'zariadenie') {
            document.getElementById('btn-ukaz-popis').style.display = p.popis ? 'none' : 'inline-block';
            document.getElementById('box-technicky-popis').style.display = p.popis ? 'block' : 'none';
        } else {
            document.getElementById('btn-ukaz-popis').style.display = 'none';
            document.getElementById('box-technicky-popis').style.display = 'none';
        }
    }
}

function duplikujKatalog(index) {
    if (!katalog[index]) return; // zastaraný zoznam — položka na tejto pozícii už nie je

    // 1. Zavoláme existujúcu funkciu na úpravu (tá nám pohodlne vyplní celý formulár dátami)
    upravKatalog(index);

    // 2. Trik: Okamžite zmažeme "ID úpravy". Tým pádom si apka pri ukladaní
    // bude myslieť, že ide o úplne novú položku a neprepíše ti ten pôvodný originál.
    document.getElementById('katalog-uprava-id').value = "";
    _upravovanaPolozkaKatalogu = null;
    
    // 3. Upravíme nadpis, aby si vedel, že robíš kópiu
    const p = katalog[index];
    if (p.typ === 'balik') {
        document.getElementById('katalog-form-nadpis').innerText = 'Pridať kópiu balíčka';
    } else {
        document.getElementById('katalog-form-nadpis').innerText = 'Pridať kópiu položky';
    }
}

document.getElementById('zrusit-upravu-btn').addEventListener('click', () => {
    document.getElementById('katalog-uprava-id').value = "";
    _upravovanaPolozkaKatalogu = null;
    document.getElementById('katalog-nazov').value = "";
    document.getElementById('katalog-cena').value = "";
    document.getElementById('balik-nazov').value = "";
    document.getElementById('zoznam-poloziek-balika').innerHTML = '';
    // Vrátime aj polia, ktoré úprava predvyplnila — inak by ich ďalšia NOVÁ
    // položka potichu zdedila (DPH, kategóriu, technický popis). Rovnaké
    // hodnoty nastavuje dokonciUlozenieKatalogu po uložení.
    document.getElementById('katalog-kategoria').value = 'material';
    document.getElementById('katalog-popis').value = '';
    document.getElementById('box-technicky-popis').style.display = 'none';
    document.getElementById('btn-ukaz-popis').style.display = 'none';
    let profilPreDph = {};
    try { profilPreDph = JSON.parse(localStorage.getItem('easycena_profil')) || {}; } catch (e) {}
    document.getElementById('katalog-dph').value = profilPreDph.sadzbaDph || '23';
    document.getElementById('zrusit-upravu-btn').style.display = 'none';
    document.getElementById('katalog-form-nadpis').innerText = 'Pridať do katalógu';
    document.getElementById('btn-typ-polozka').click();
});

function zmazZKatalogu(index) {
    if (index < 0 || index >= katalog.length) return; // zastaraný zoznam
    const mazana = katalog[index];
    // Názov v otázke: ak by zoznam na obrazovke nesedel s dátami, je to hneď vidieť.
    const nazovMazanej = (mazana && mazana.nazov) ? ' „' + mazana.nazov + '“' : '';
    if(confirm('Zmazať z katalógu' + nazovMazanej + '?')) {
        katalog.splice(index, 1);
        localStorage.setItem('easycena_katalog', JSON.stringify(katalog));
        if (typeof oznacZmeneny === 'function') oznacZmeneny('katalog');
        vykresliKatalog();
        // Zmazaná bola práve upravovaná položka → úpravu zrušíme. Zmazanie INEJ
        // položky úpravu neruší: pozícia sa hľadá až pri uložení podľa odkazu.
        if (document.getElementById('katalog-uprava-id').value !== '' && mazana === _upravovanaPolozkaKatalogu) {
            document.getElementById('zrusit-upravu-btn').click();
            if (typeof ukazToast === 'function') ukazToast('Upravovaná položka bola zmazaná – úprava zrušená.', 'info');
        }
    }
}

// ==========================================
// ARCHÍV
// ==========================================
document.getElementById('ulozit-archiv-btn').addEventListener('click', () => {
    ulozRozpracovanuPonuku();
    const rozpracovane = JSON.parse(localStorage.getItem('easycena_rozpracovana'));

    // Kam sa ukladá (archivLogika.js):
    //  - ponuka: podľa čísla ako doteraz, súpis uložený v zázname ostane;
    //  - súpis prác: do kľúča `supis` zdrojového záznamu (podľa id),
    //    údaje ponuky ostanú bez zmeny.
    // Pole archiv sa tu ešte nemení — dostaneme nové pole.
    const ulozenie = pripravUlozenieDoArchivu(archiv, rozpracovane, {
        rezimSupis: !!window.jeRezimSupis,
        datum: new Date().toLocaleDateString('sk-SK'),
        sumaZobrazena: document.getElementById('konecna-suma').innerText,
        // Per-record timestamp pre 3-way merge — vždy aktuálny pri ukladaní
        teraz: Date.now()
    });

    // Zápis do úložiska. Pri chybe (plné úložisko) ostane archív v pamäti
    // v pôvodnom stave a úspech sa nehlási.
    try {
        localStorage.setItem('easycena_archiv', JSON.stringify(ulozenie.archiv));
    } catch (e) {
        console.error('Uloženie do archívu zlyhalo:', e);
        alert('❌ Uloženie do archívu zlyhalo — úložisko zariadenia je pravdepodobne plné. Nič sa neuložilo.');
        return;
    }
    archiv = ulozenie.archiv;
    if (window.jeRezimSupis) window.supisZdrojId = ulozenie.zaznam.id;
    try {
        // Uložíme späť aj s prideleným ID (v súpise s väzbou na zdrojový záznam)
        localStorage.setItem('easycena_rozpracovana', JSON.stringify(ulozenie.rozpracovane));
    } catch (e) {
        console.error('Zápis rozpracovaných dát zlyhal:', e);
    }
    if (typeof oznacZmeneny === 'function') oznacZmeneny('archiv');
    vykresliArchiv();

    if (ulozenie.vysledok === 'supis-ulozeny') {
        alert('Súpis prác je uložený v archíve. Cenová ponuka ostala bez zmeny.');
    } else if (ulozenie.vysledok === 'supis-novy-zaznam') {
        alert('Pôvodná cenová ponuka k tomuto súpisu sa v archíve nenašla, preto sa nič neprepísalo. Súpis prác je uložený ako nový záznam.');
    } else {
        alert('Úspešne uložené v archíve.');
    }
});

// Stav pohľadu na archív (hľadanie + filter + triedenie)
let archivHladaj = '';
const _archivView = JSON.parse(localStorage.getItem('easycena_archiv_view') || '{}');
let archivFilter  = _archivView.filter  || 'vsetky';     // vsetky | bezsupisu | sosupisom
let archivTriedit = _archivView.triedit || 'najnovsie';  // najnovsie | najstarsie | suma-desc | suma-asc | meno-asc

function _ulozArchivView() {
    localStorage.setItem('easycena_archiv_view', JSON.stringify({
        filter: archivFilter,
        triedit: archivTriedit
    }));
}

// Helper: bezdiakritický lowercase pre vyhľadávanie
function _bezDiakritiky(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Helper: parsovanie sumaZobrazena ("1234.56") na číslo
function _parsujSumu(s) {
    if (s == null) return 0;
    const cislo = parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
    return isNaN(cislo) ? 0 : cislo;
}

function vykresliArchiv() {
    const zoznam = document.getElementById('zoznam-archivu');
    const statBox = document.getElementById('archiv-statistiky');
    zoznam.innerHTML = '';

    // 1a. Filter podľa stavu (Všetky / Bez súpisu / So súpisom)
    let filtrovane = archiv.filter(p => {
        if (archivFilter === 'sosupisom') return !!p.obsahujeSupis;
        if (archivFilter === 'bezsupisu') return !p.obsahujeSupis;
        return true;
    });

    // 1b. Filter podľa hľadania (cislo, meno, datum)
    const hladaj = _bezDiakritiky(archivHladaj.trim());
    if (hladaj !== '') {
        filtrovane = filtrovane.filter(p => {
            const cislo = _bezDiakritiky(p.cislo);
            const meno  = _bezDiakritiky(p.meno);
            const datum = _bezDiakritiky(p.datum);
            return cislo.includes(hladaj) || meno.includes(hladaj) || datum.includes(hladaj);
        });
    }

    // 1c. Triedenie
    filtrovane = filtrovane.slice(); // kópia, aby sme nemenili pôvodné poradie v archiv[]
    if (archivTriedit === 'najnovsie') {
        filtrovane.sort((a, b) => (b.id || 0) - (a.id || 0));
    } else if (archivTriedit === 'najstarsie') {
        filtrovane.sort((a, b) => (a.id || 0) - (b.id || 0));
    } else if (archivTriedit === 'suma-desc') {
        filtrovane.sort((a, b) => _parsujSumu(b.sumaZobrazena) - _parsujSumu(a.sumaZobrazena));
    } else if (archivTriedit === 'suma-asc') {
        filtrovane.sort((a, b) => _parsujSumu(a.sumaZobrazena) - _parsujSumu(b.sumaZobrazena));
    } else if (archivTriedit === 'meno-asc') {
        filtrovane.sort((a, b) => String(a.meno || '').localeCompare(String(b.meno || ''), 'sk'));
    }

    // 2. Štatistiky (počítané z filtrovaných záznamov, ale s celkovým kontextom)
    if (statBox) {
        const pocet = filtrovane.length;
        const celkovyPocet = archiv.length;
        const suma = filtrovane.reduce((s, p) => s + _parsujSumu(p.sumaZobrazena), 0);
        const soSupisom = filtrovane.filter(p => p.obsahujeSupis).length;

        const ozn = (hladaj && pocet !== celkovyPocet)
            ? `<span class="stat-item">📂 Zobrazené: <span class="stat-cislo">${pocet}</span> z ${celkovyPocet}</span>`
            : `<span class="stat-item">📂 Celkom: <span class="stat-cislo">${pocet}</span> ponúk</span>`;

        statBox.innerHTML = `
            ${ozn}
            <span class="stat-item">💰 Spolu: <span class="stat-suma">${suma.toFixed(2)} €</span></span>
            <span class="stat-item">✓ So súpisom: <span class="stat-cislo">${soSupisom}</span></span>
        `;
    }

    // 3. Vykreslenie zoznamu
    if (filtrovane.length === 0) {
        const prazdny = document.createElement('div');
        prazdny.className = 'archiv-prazdny';
        prazdny.innerText = archiv.length === 0
            ? 'Archív je zatiaľ prázdny. Po uložení ponuky sa tu objaví.'
            : 'Žiadna ponuka neodpovedá hľadanému výrazu.';
        zoznam.appendChild(prazdny);
        return;
    }

    filtrovane.forEach(ponuka => {
        const div = document.createElement('div');
        div.className = 'archiv-karta';

        const stitokHtml = ponuka.obsahujeSupis
            ? '<span class="archiv-stitok zeleny">✓ Súpis</span>'
            : '<span class="archiv-stitok neutralny">📝 Iba ponuka</span>';

        // BEZPEČNOSŤ: tlačidlá nemajú inline onclick s ponuka.id — hodnota z dát
        // (aj z cudzej zálohy) sa do HTML vôbec nevkladá. Obsluha sa pripája
        // nižšie cez addEventListener a id sa odovzdá priamo ako hodnota.
        const btnSupisHtml = ponuka.obsahujeSupis
            ? `<button class="btn-success btn-small archiv-btn-supis archiv-btn-supis-otvor">✏️ Otvoriť Súpis prác</button>`
            : `<button class="btn-success btn-small archiv-btn-supis">📝 Vytvoriť Súpis prác</button>`;

        // Suma je suma ponuky; uložený súpis prác má svoju sumu v riadku pod ňou
        const supisSumaHtml = ponuka.supis
            ? `<div class="archiv-karta-suma-supis">Súpis: ${_escapeHtml(ponuka.supis.sumaZobrazena)} €</div>`
            : '';
        // Starý záznam, ktorého ponuku prepísal súpis v staršej verzii appky
        const poznamkaPrepisHtml = jePonukaPrepisanaSupisom(ponuka)
            ? `<div class="archiv-karta-poznamka">Pôvodnú cenovú ponuku prepísal súpis prác v staršej verzii appky.</div>`
            : '';

        div.innerHTML = `
            <div class="archiv-karta-hlavicka">
                <div class="archiv-karta-cislo">
                    ${_escapeHtml(ponuka.cislo || 'Bez-čísla')}
                    ${stitokHtml}
                </div>
                <div class="archiv-karta-sumy">
                    <div class="archiv-karta-suma">${_escapeHtml(ponuka.sumaZobrazena)} €</div>
                    ${supisSumaHtml}
                </div>
            </div>
            <div class="archiv-karta-zakaznik">
                ${_escapeHtml(ponuka.meno || 'Neznámy zákazník')}
                <span class="archiv-karta-datum">(${_escapeHtml(ponuka.datum)})</span>
            </div>
            ${poznamkaPrepisHtml}
            <div class="archiv-karta-tlacidla">
                ${btnSupisHtml}
                <button class="btn-primary btn-small archiv-btn-duplikuj">Duplikovať</button>
                <button class="btn-secondary btn-small archiv-btn-otvor">Otvoriť</button>
                <button class="btn-danger btn-small archiv-btn-zmaz">Zmazať</button>
            </div>
        `;
        div.querySelector('.archiv-btn-supis').addEventListener('click', () => vytvorSupisPrac(ponuka.id));
        div.querySelector('.archiv-btn-duplikuj').addEventListener('click', () => duplikujZArchivu(ponuka.id));
        div.querySelector('.archiv-btn-otvor').addEventListener('click', () => nacitajZArchivu(ponuka.id));
        div.querySelector('.archiv-btn-zmaz').addEventListener('click', () => zmazZArchivu(ponuka.id));
        zoznam.appendChild(div);
    });
}

// ==========================================
// VYHĽADÁVANIE / FILTER / TRIEDENIE V ARCHÍVE
// ==========================================
(function initArchivOvladace() {
    const input = document.getElementById('archiv-hladaj');
    const wrap  = document.getElementById('archiv-search-wrap');
    const clear = document.getElementById('archiv-hladaj-clear');
    const filterBox = document.getElementById('archiv-filter');
    const triedit   = document.getElementById('archiv-triedit');
    if (!input || !wrap || !clear || !filterBox || !triedit) return;

    // --- Search ---
    const refreshSearch = () => {
        archivHladaj = input.value;
        wrap.classList.toggle('has-value', input.value.length > 0);
        vykresliArchiv();
    };
    input.addEventListener('input', refreshSearch);
    clear.addEventListener('click', () => {
        input.value = '';
        archivHladaj = '';
        wrap.classList.remove('has-value');
        input.focus();
        vykresliArchiv();
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && input.value !== '') {
            e.preventDefault();
            input.value = '';
            archivHladaj = '';
            wrap.classList.remove('has-value');
            vykresliArchiv();
        }
    });

    // --- Filter pills (stav so súpisom) ---
    const oznacAktivnyFilter = () => {
        filterBox.querySelectorAll('.archiv-pill').forEach(btn => {
            btn.classList.toggle('aktivny', btn.dataset.filter === archivFilter);
        });
    };
    oznacAktivnyFilter();
    filterBox.addEventListener('click', (e) => {
        const btn = e.target.closest('.archiv-pill');
        if (!btn) return;
        archivFilter = btn.dataset.filter || 'vsetky';
        oznacAktivnyFilter();
        _ulozArchivView();
        vykresliArchiv();
    });

    // --- Triedenie ---
    triedit.value = archivTriedit;
    // Ak localStorage obsahuje neznámu hodnotu (napr. po update), select.value sa nenastaví
    // a vrátime ho na default.
    if (triedit.value === '') {
        triedit.value = 'najnovsie';
        archivTriedit = 'najnovsie';
    }
    triedit.addEventListener('change', () => {
        archivTriedit = triedit.value;
        _ulozArchivView();
        vykresliArchiv();
    });
})();

function zmazZArchivu(id) {
    const zaznam = archiv.find(p => p.id === id);
    // Záznam so súpisom: zmaže sa ponuka aj jej súpis prác
    const otazka = (zaznam && (zaznam.supis || zaznam.obsahujeSupis))
        ? 'Naozaj zmazať z archívu? Zmaže sa cenová ponuka aj jej súpis prác.'
        : 'Naozaj zmazať z archívu?';
    if(confirm(otazka)) {
        archiv = archiv.filter(p => p.id !== id);
        localStorage.setItem('easycena_archiv', JSON.stringify(archiv));
        if (typeof oznacZmeneny === 'function') oznacZmeneny('archiv');
        vykresliArchiv();
    }
}

function nacitajZArchivu(id) {
    if(!confirm('Aktuálne rozpísaná ponuka sa prepíše. Pokračovať?')) return;
    const ponuka = archiv.find(p => p.id === id);
    if(ponuka) {
        // DÔLEŽITÉ: "Otvoriť" znamená otvoriť CENOVÚ PONUKU (vrchnú úroveň
        // záznamu) bez zámkov a bez uloženého súpisu. Pre režim súpisu existuje
        // samostatné tlačidlo "Otvoriť Súpis prác". Kópia — záznam v archíve
        // sa nemení (archivLogika.js).
        const dataNaPlochu = otvorPonukuZoZaznamu(ponuka);
        // Pre istotu vypneme režim aj na úrovni runtime, kým bežíme obnovu
        window.jeRezimSupis = false;

        localStorage.setItem('easycena_rozpracovana', JSON.stringify(dataNaPlochu));
        obnovRozpracovanuPonuku();
        prepocitajSumy();
        document.querySelector('.nav-item').click();
    }
}

function vytvorSupisPrac(id) {
    if(!confirm('Aktuálne rozpísaná ponuka na ploche sa prepíše a otvorí sa Súpis prác k tejto zmluve. Pokračovať?')) return;
    
    const ponuka = archiv.find(p => p.id === id);
    if(ponuka) {
        // Uložený súpis sa otvorí presne tak, ako bol uložený. Inak vznikne
        // nový súpis z ponuky: predvoľby väzby, nadpisu a podpisovej časti
        // z profilu, zamknuté pôvodné položky aj zľavy. Pri väzbe na cenovú
        // ponuku sa predvyplní číslo z CP (appka nepozná číslo zákazky/faktúry).
        // Súpis si pamätá id zdrojového záznamu (archivLogika.js).
        const profilV = JSON.parse(localStorage.getItem('easycena_profil')) || {};
        const supisData = otvorSupisZoZaznamu(ponuka, profilV, _cisteCisloCP(ponuka.cislo));

        localStorage.setItem('easycena_rozpracovana', JSON.stringify(supisData));
        obnovRozpracovanuPonuku();
        prepocitajSumy();
        document.querySelector('.nav-item').click();
    }
}

function duplikujZArchivu(id) {
    const staraPonuka = archiv.find(p => p.id === id);
    if(!staraPonuka) return;
    _zobrazDuplikatDialog(staraPonuka);
}

// Dialóg pri duplikovaní: ponechať pôvodné ceny vs. aktualizovať podľa cenníka.
function _zobrazDuplikatDialog(staraPonuka) {
    const overlay = document.createElement('div');
    overlay.className = 'sync-dialog-overlay';
    overlay.innerHTML = `
        <div class="sync-dialog">
            <h3>📄 Duplikovať ponuku</h3>
            <div class="sync-meta">Vyber, ako sa majú nastaviť ceny položiek v novej kópii. Aktuálna rozpísaná ponuka sa prepíše.</div>
            <button type="button" class="sync-option recommended" data-action="ponechat">
                <div class="sync-option-title">🔒 Ponechať ceny z pôvodnej ponuky (odporúčané)</div>
                <div class="sync-option-desc">Skopíruje ponuku 1:1 vrátane tvojich upravených cien. Vhodné pre špeciálne ponuky s individuálnymi cenami.</div>
            </button>
            <button type="button" class="sync-option" data-action="aktualizovat">
                <div class="sync-option-title">🔄 Aktualizovať ceny podľa cenníka</div>
                <div class="sync-option-desc">Dotiahne aktuálne ceny z katalógu a označí zmenené položky.</div>
            </button>
            <button type="button" class="sync-cancel">Zrušiť</button>
        </div>
    `;
    overlay.querySelector('.sync-cancel').addEventListener('click', () => _zatvorModal(overlay));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) _zatvorModal(overlay); });
    overlay.querySelectorAll('.sync-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const aktualizovat = btn.dataset.action === 'aktualizovat';
            _zatvorModal(overlay);
            _vykonajDuplikat(staraPonuka, aktualizovat);
        });
    });
    document.body.appendChild(overlay);
}

// Vykoná samotné duplikovanie. aktualizovatCeny = true → dotiahne ceny z cenníka.
function _vykonajDuplikat(staraPonuka, aktualizovatCeny) {
    // Vytvoríme hlbokú kópiu, aby sme omylom neprepísali originál v archíve
    // Kópia bez uloženého súpisu prác a súpisových príznakov (archivLogika.js)
    let novaPonuka = odstranSupisoveKluce(staraPonuka);

    // 1. Zmažeme staré identifikátory a dátumy, aby to bola "nová" ponuka
    delete novaPonuka.id;
    delete novaPonuka.datum;
    delete novaPonuka.sumaZobrazena;
    novaPonuka.datumVystavenia = new Date().toISOString().split('T')[0];
    novaPonuka.platnostDo = ''; // Nech sa vypočíta štandardných 30 dní

    // 1b. DÔLEŽITÉ: Ak sa duplikuje ponuka, ktorá bola uložená ako Súpis prác,
    // nesmieme zdediť súpisové flagy — má vzniknúť čistá NOVÁ cenová ponuka.
    // Zároveň vyčistíme staré cenové upozornenia (bubliny) z predošlých duplikovaní.
    novaPonuka.rezimSupisPrac = false;
    delete novaPonuka.obsahujeSupis;
    if (Array.isArray(novaPonuka.polozky)) {
        novaPonuka.polozky.forEach(p => {
            if (p.typRiadku === 'balik' && Array.isArray(p.polozky)) {
                p.polozky.forEach(bp => { delete bp.zamknutaCena; delete bp.upozornenie; });
            } else {
                delete p.zamknutaCena;
                delete p.upozornenie;
            }
        });
    }
    if (Array.isArray(novaPonuka.zlavy)) {
        novaPonuka.zlavy.forEach(z => { delete z.zamknuta; });
    }
    // Pre istotu vypneme režim aj na úrovni runtime, kým sa volá obnovRozpracovanuPonuku()
    window.jeRezimSupis = false;

    // 2. Inteligentná kontrola cien z Katalógu — LEN pri voľbe "Aktualizovať"
    let zmenenePolozky = [];
    if (aktualizovatCeny) {
        const aktualnyKatalog = JSON.parse(localStorage.getItem('easycena_katalog')) || [];
        if (novaPonuka.polozky) {
            novaPonuka.polozky.forEach(p => {
                if (p.typRiadku === 'balik') {
                    p.polozky.forEach(bp => {
                        // Hľadáme presnú zhodu v katalógu podľa názvu (ignorujeme veľké/malé písmená)
                        const vKatalogu = aktualnyKatalog.find(k => k.typ === 'polozka' && k.nazov.trim().toLowerCase() === bp.nazov.trim().toLowerCase());
                        if (vKatalogu && (parseFloat(vKatalogu.cena) !== parseFloat(bp.cena) || parseFloat(vKatalogu.dph) !== parseFloat(bp.dph))) {
                            let rozdiel = parseFloat(vKatalogu.cena) - parseFloat(bp.cena);
                            let znamienko = rozdiel > 0 ? '+' : '';
                            bp.upozornenie = `${znamienko}${rozdiel.toFixed(2)} €`;

                            zmenenePolozky.push(`- ${bp.nazov} (Nová cena: ${vKatalogu.cena} €)`);
                            bp.cena = vKatalogu.cena;
                            bp.dph = vKatalogu.dph;
                        }
                    });
                } else {
                    const vKatalogu = aktualnyKatalog.find(k => k.typ === 'polozka' && k.nazov.trim().toLowerCase() === p.nazov.trim().toLowerCase());
                    if (vKatalogu && (parseFloat(vKatalogu.cena) !== parseFloat(p.cena) || parseFloat(vKatalogu.dph) !== parseFloat(p.dph))) {
                        let rozdiel = parseFloat(vKatalogu.cena) - parseFloat(p.cena);
                        let znamienko = rozdiel > 0 ? '+' : '';
                        p.upozornenie = `${znamienko}${rozdiel.toFixed(2)} €`;

                        zmenenePolozky.push(`- ${p.nazov} (Nová cena: ${vKatalogu.cena} €)`);
                        p.cena = vKatalogu.cena;
                        p.dph = vKatalogu.dph;
                    }
                }
            });
        }
    }

    // 3. Pošleme zaktualizovanú kópiu na pracovnú plochu
    localStorage.setItem('easycena_rozpracovana', JSON.stringify(novaPonuka));

    // 4. Prekreslíme plochu a OBRATOM jej vygenerujeme ÚPLNE NOVÉ číslo
    obnovRozpracovanuPonuku();
    generujNoveCislo();
    prepocitajSumy();
    ulozRozpracovanuPonuku(); // Definitívne uloženie nového stavu

    // 5. Presmerujeme používateľa a dáme mu hlásenie
    document.querySelector('.nav-item').click();

    if (!aktualizovatCeny) {
        alert('Ponuka bola úspešne duplikovaná s NOVÝM číslom.\nCeny ponechané z pôvodnej ponuky.');
    } else if (zmenenePolozky.length > 0) {
        alert('Ponuka bola úspešne duplikovaná s NOVÝM číslom.\n\n⚠️ POZOR: Tieto položky boli zaktualizované podľa aktuálneho cenníka:\n' + zmenenePolozky.join('\n'));
    } else {
        alert('Ponuka bola úspešne duplikovaná s NOVÝM číslom.\nVšetky ceny sú aktuálne.');
    }
}

// ==========================================
// PROFIL A ZÁLOHA
// ==========================================
document.getElementById('som-platca-dph').addEventListener('change', function() {
    document.getElementById('moje-ic-dph').style.display = this.checked ? 'block' : 'none';
    document.getElementById('profil-sadzba-dph').style.display = this.checked ? 'block' : 'none'; // NOVÝ RIADOK
    document.getElementById('katalog-cena').placeholder = this.checked ? 'Cena bez DPH (€)' : 'Cena (€)';
    // Zmena "som platca DPH" → zobraz/skry per‑ponuka prepínač DPH
    if (typeof aktualizujDPHprepinacViditelnost === 'function') aktualizujDPHprepinacViditelnost();
    prepocitajSumy();
});

// --- VÄZBA SÚPISU: profil select → zobraz/skry pole pre vlastný text ---
(function () {
    const pv = document.getElementById('profil-supis-vazba');
    const pvc = document.getElementById('profil-supis-vazba-custom');
    if (pv && pvc) {
        pv.addEventListener('change', function () {
            pvc.style.display = (this.value === 'ine') ? 'block' : 'none';
        });
    }
})();

// --- VÄZBA SÚPISU: hlavička ponuky — typ väzby ---
(function () {
    const typ = document.getElementById('supis-vazba-typ');
    if (!typ) return;
    typ.addEventListener('change', function () {
        const custom = document.getElementById('supis-vazba-custom');
        const cislo  = document.getElementById('supis-vazba-cislo');
        if (custom) custom.style.display = (this.value === 'ine') ? 'block' : 'none';
        // Pri väzbe na cenovú ponuku predvyplň číslo z čísla ponuky (ak je prázdne)
        if (this.value === 'cp' && cislo && !cislo.value.trim()) {
            cislo.value = _cisteCisloCP(document.getElementById('cislo-ponuky').value);
        }
        ulozRozpracovanuPonuku();
    });
})();

document.getElementById('ulozit-profil-btn').addEventListener('click', () => {
    const profil = {
        firma: document.getElementById('moja-firma').value,
        ulica: document.getElementById('moja-ulica').value,
        mesto: document.getElementById('moje-mesto').value,
        ico: document.getElementById('moje-ico').value,
        dic: document.getElementById('moje-dic').value,
        dph: document.getElementById('som-platca-dph').checked,
        icdph: document.getElementById('moje-ic-dph').value,
        telefon: document.getElementById('moj-telefon').value,
        email: document.getElementById('moj-email').value,
        sablonaCisla: document.getElementById('profil-sablona-cisla').value || 'CP-{ROK}-{CISLO}',
        sadzbaDph: document.getElementById('profil-sadzba-dph').value,
        kontaktnaOsoba: document.getElementById('profil-kontaktna-osoba').value,
        miestoVystavenia: document.getElementById('profil-miesto-vystavenia').value,
        zapisRegister: document.getElementById('profil-zapis-register').value,
        poznamka1: document.getElementById('profil-poznamka-1').value,
        informacia2: document.getElementById('profil-informacia-2').value,
        textPodpisu: document.getElementById('profil-text-podpisu').value,
        supisVazbaTyp: document.getElementById('profil-supis-vazba').value,
        supisVazbaCustom: document.getElementById('profil-supis-vazba-custom').value,
        supisNadpis: document.getElementById('profil-supis-nadpis').value,
        supisPodpisRezim: document.getElementById('profil-supis-podpis-rezim').value
    };
    localStorage.setItem('easycena_profil', JSON.stringify(profil));
    if (typeof oznacZmeneny === 'function') oznacZmeneny('profil');

    let noveCislo = parseInt(document.getElementById('profil-pocitadlo').value) || 1;
    let aktualnyRok = new Date().getFullYear();
    let pocitadlo = JSON.parse(localStorage.getItem('pocitadloPonuk')) || { rok: aktualnyRok, pocet: 0 };

    pocitadlo.pocet = noveCislo - 1;
    // Ručne nastavené „Nasledujúce číslo“ platí pre aktuálny rok — inak by ho
    // generujNoveCislo pri starom roku v počítadle hneď vynulovalo.
    pocitadlo.rok = aktualnyRok;
    localStorage.setItem('pocitadloPonuk', JSON.stringify(pocitadlo));

    alert('Profil uložený.');
});

function nacitajProfil() {
    const profil = JSON.parse(localStorage.getItem('easycena_profil'));
    if (profil) {
        document.getElementById('moja-firma').value = profil.firma || '';
        document.getElementById('moja-ulica').value = profil.ulica || '';
        document.getElementById('moje-mesto').value = profil.mesto || '';
        document.getElementById('moje-ico').value = profil.ico || '';
        document.getElementById('moje-dic').value = profil.dic || '';
        document.getElementById('som-platca-dph').checked = profil.dph || false;
        document.getElementById('moje-ic-dph').value = profil.icdph || '';
        document.getElementById('moje-ic-dph').style.display = profil.dph ? 'block' : 'none';
        document.getElementById('profil-sadzba-dph').value = profil.sadzbaDph || ''; 
        document.getElementById('profil-sadzba-dph').style.display = profil.dph ? 'block' : 'none';
        document.getElementById('katalog-cena').placeholder = profil.dph ? 'Cena bez DPH (€)' : 'Cena (€)';
        document.getElementById('moj-telefon').value = profil.telefon || '';
        document.getElementById('moj-email').value = profil.email || '';
        document.getElementById('profil-sablona-cisla').value = profil.sablonaCisla || 'CP-{ROK}-{CISLO}';
        document.getElementById('profil-kontaktna-osoba').value = profil.kontaktnaOsoba || '';
        if(profil.miestoVystavenia !== undefined) document.getElementById('profil-miesto-vystavenia').value = profil.miestoVystavenia;
        document.getElementById('profil-zapis-register').value = profil.zapisRegister || '';
        document.getElementById('profil-poznamka-1').value = profil.poznamka1 || '';
        document.getElementById('profil-informacia-2').value = profil.informacia2 || '';
        document.getElementById('profil-text-podpisu').value = profil.textPodpisu || '';
        const pv  = document.getElementById('profil-supis-vazba');
        const pvc = document.getElementById('profil-supis-vazba-custom');
        if (pv) {
            pv.value = profil.supisVazbaTyp || 'cp';
            if (pvc) {
                pvc.value = profil.supisVazbaCustom || '';
                pvc.style.display = (pv.value === 'ine') ? 'block' : 'none';
            }
        }
        const pn = document.getElementById('profil-supis-nadpis');
        if (pn) pn.value = profil.supisNadpis || '';
        const ppr = document.getElementById('profil-supis-podpis-rezim');
        if (ppr) ppr.value = profil.supisPodpisRezim || 'ciary';
    }
    
    let aktualnyRok = new Date().getFullYear();
    let pocitadlo = JSON.parse(localStorage.getItem('pocitadloPonuk')) || { rok: aktualnyRok, pocet: 0 };
    // Počítadlo z minulého roka sa v novom roku nuluje → ďalšie číslo je 1.
    document.getElementById('profil-pocitadlo').value = (pocitadlo.rok < aktualnyRok) ? 1 : pocitadlo.pocet + 1;

    // Viditeľnosť per‑ponuka DPH prepínača podľa toho, či je firma platca DPH
    if (typeof aktualizujDPHprepinacViditelnost === 'function') aktualizujDPHprepinacViditelnost();
}


// ==========================================
// NAHRÁVANIE A SPRÁVA LOGA
// ==========================================
function vykresliNahladLoga() {
    const logoBase64 = localStorage.getItem('easycena_logo');
    const box = document.getElementById('logo-nahlad-box');
    const img = document.getElementById('logo-preview');
    
    if (logoBase64) {
        img.src = logoBase64;
        box.style.display = 'flex';
    } else {
        box.style.display = 'none';
        document.getElementById('nahrat-logo').value = '';
    }
}

document.getElementById('nahrat-logo').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const vyslednyBase64 = event.target.result;
        localStorage.setItem('easycena_logo', vyslednyBase64);
        vykresliNahladLoga();
        alert('Logo bolo úspešne nahraté.');
    };
    reader.readAsDataURL(file);
});

document.getElementById('zmazat-logo-btn').addEventListener('click', () => {
    if(confirm('Naozaj chceš odstrániť logo?')) {
        localStorage.removeItem('easycena_logo');
        vykresliNahladLoga();
    }
});

document.addEventListener('DOMContentLoaded', vykresliNahladLoga);

// ==========================================
// NAHRÁVANIE A SPRÁVA PODPISU/PEČIATKY
// ==========================================
function vykresliNahladPodpisu() {
    const podpisBase64 = localStorage.getItem('easycena_podpis');
    const box = document.getElementById('podpis-nahlad-box');
    const img = document.getElementById('podpis-preview');
    
    if (podpisBase64) {
        img.src = podpisBase64;
        box.style.display = 'flex';
    } else {
        box.style.display = 'none';
        document.getElementById('nahrat-podpis').value = '';
    }
}

document.getElementById('nahrat-podpis').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            const MAX_SIRKA = 800; 
            let sirka = img.width;
            let vyska = img.height;

            if (sirka > MAX_SIRKA) {
                vyska = Math.round((vyska * MAX_SIRKA) / sirka);
                sirka = MAX_SIRKA;
            }

            canvas.width = sirka;
            canvas.height = vyska;
            ctx.drawImage(img, 0, 0, sirka, vyska);
            
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            
            let minJas = 255;
            let maxJas = 0;
            for (let i = 0; i < data.length; i += 4) {
                let jas = (data[i] + data[i + 1] + data[i + 2]) / 3;
                if (jas < minJas) minJas = jas;
                if (jas > maxJas) maxJas = jas;
            }

            let rozsah = maxJas - minJas;
            let hranicaPapiera = minJas + (rozsah * 0.55); 
            let jadroAtramentu = minJas + (rozsah * 0.30); 

            for (let i = 0; i < data.length; i += 4) {
                let jas = (data[i] + data[i + 1] + data[i + 2]) / 3;
                
                if (jas > hranicaPapiera) { 
                    data[i + 3] = 0; 
                } else {
                    if (jas <= jadroAtramentu) {
                        data[i + 3] = 255; 
                    } else {
                        let pomer = (jas - jadroAtramentu) / (hranicaPapiera - jadroAtramentu);
                        data[i + 3] = Math.round(255 * (1 - pomer));
                    }
                    
                    // Odstránené drastické stmavenie. Nechávame vernú farbu (násobíme 0.95 len kvôli odlesku svetla)
                    data[i] = Math.max(0, data[i] * 0.95);
                    data[i + 1] = Math.max(0, data[i + 1] * 0.95);
                    data[i + 2] = Math.max(0, data[i + 2] * 0.95);
                }
            }
            
            ctx.putImageData(imageData, 0, 0);
            
            try {
                const vyslednyBase64 = canvas.toDataURL('image/png');
                localStorage.setItem('easycena_podpis', vyslednyBase64);
                vykresliNahladPodpisu();
                alert('Podpis bol vyrezaný s verným zachovaním pôvodnej farby.');
            } catch (error) {
                console.error("Chyba pri ukladaní do pamäte:", error);
                alert("Nastal problém pri spracovaní obrázka.");
            }
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

document.getElementById('zmazat-podpis-btn').addEventListener('click', () => {
    if(confirm('Naozaj chceš odstrániť podpis a pečiatku z aplikácie?')) {
        localStorage.removeItem('easycena_podpis');
        vykresliNahladPodpisu();
    }
});

document.addEventListener('DOMContentLoaded', vykresliNahladPodpisu);

// ==========================================
// GENEROVANIE PDF (FINÁLNA OPRAVA FONTU A PÄTIČKY)
// ==========================================
// Spodný limit obsahu na strane: päta začína čiarou na y=275 (firma 282,
// register od 287). Obsah musí skončiť najneskôr tu, inak by pätu prekryl.
const PDF_MAX_Y = 268;

// Vykreslí podpisovú časť dodávateľa: obrázok podpisu/pečiatky (alebo prázdnu
// čiaru, ak podpis nie je nahratý) + popisný text pod ňou. Zdieľané cenovou
// ponukou aj režimom "podpis" v súpise prác.
// Načíta obrázok (logo firmy, logo značky, podpis) a vráti jeho rozmery.
// Na rozdiel od pôvodného čakania len na onload sa VŽDY ukončí: pri chybe
// načítania, pri nulovom rozmere aj po časovom limite vyhodí chybu. Tú zachytí
// try/catch pri danom obrázku, takže PDF vznikne bez neho. Predtým jeden
// nenačítateľný obrázok zablokoval tvorbu PDF natrvalo a bez hlásenia.
function _nacitajRozmeryObrazka(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const casovac = setTimeout(() => reject(new Error('Obrázok sa nenačítal včas')), 5000);
        img.onload = () => {
            clearTimeout(casovac);
            if (!img.width || !img.height) { reject(new Error('Obrázok má nulový rozmer')); return; }
            resolve({ w: img.width, h: img.height });
        };
        img.onerror = () => { clearTimeout(casovac); reject(new Error('Obrázok sa nedá načítať')); };
        img.src = src;
    });
}

async function _pdfPodpisDodavatela(doc, y, ulozenyPodpis, textPodpisuPdf) {
    if (ulozenyPodpis) {
        try {
            const imgPropsP = await _nacitajRozmeryObrazka(ulozenyPodpis);

            const maxSirkaP = 50;
            const maxVyskaP = 20;
            const pomerP = Math.min(maxSirkaP / imgPropsP.w, maxVyskaP / imgPropsP.h);
            const vyslednaSirkaP = imgPropsP.w * pomerP;
            const vyslednaVyskaP = imgPropsP.h * pomerP;

            const poziciaX = 165 - (vyslednaSirkaP / 2);
            const poziciaY = (y + 15) - vyslednaVyskaP;

            doc.addImage(ulozenyPodpis, 'PNG', poziciaX, poziciaY, vyslednaSirkaP, vyslednaVyskaP);
        } catch(e) {
            console.error("Chyba podpisu", e);
            // Namiesto obrázka aspoň čiara na podpis (ako keď podpis nie je nahratý).
            doc.setDrawColor(150, 150, 150);
            doc.line(140, y + 15, 190, y + 15);
            if (typeof ukazToast === 'function') ukazToast('⚠️ Podpis sa nedal načítať – PDF je bez neho', 'error', 5000);
        }
    } else {
        doc.setDrawColor(150, 150, 150);
        doc.line(140, y + 15, 190, y + 15);
    }

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(textPodpisuPdf, 165, y + 20, {align: "center"});
}

async function vygenerujPDF(akcia) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    try {
        doc.addFileToVFS("Roboto-Regular.ttf", robotoFontBase64);
        doc.addFont("Roboto-Regular.ttf", "Roboto", "normal", "Identity-H"); 
        doc.addFileToVFS("Roboto-Bold.ttf", robotoBoldBase64);
        doc.addFont("Roboto-Bold.ttf", "Roboto", "bold", "Identity-H"); 
    } catch(e) {} 
    
    doc.setFont("Roboto", "normal");
    
    let y = 20;
    const cislo = document.getElementById('cislo-ponuky').value;
    let ulozeneLogo = localStorage.getItem('easycena_logo');
    // firmaPlatca = je firma platcom DPH (profil) → riadi zobrazenie IČ DPH.
    // platcaDPH   = efektívna DPH pre VÝPOČTY (profil + prepínač v ponuke).
    const firmaPlatca = document.getElementById('som-platca-dph').checked;
    const platcaDPH = firmaPlatca && jeDPHvPonuke();
    
    // LOGO A NADPIS
    if (ulozeneLogo) {
        try {
            const imgProps = await _nacitajRozmeryObrazka(ulozeneLogo);

            const maxSirka = 50;
            const maxVyska = 18;
            const pomer = Math.min(maxSirka / imgProps.w, maxVyska / imgProps.h);
            const vyslednaSirka = imgProps.w * pomer;
            const vyslednaVyska = imgProps.h * pomer;

            doc.addImage(ulozeneLogo, 'PNG', 20, 10, vyslednaSirka, vyslednaVyska);
        } catch(e) {
            console.error("Chyba loga firmy", e);
            if (typeof ukazToast === 'function') ukazToast('⚠️ Logo firmy sa nedalo načítať – PDF je bez neho', 'error', 5000);
        }
    }

    doc.setFont("Roboto", "bold");
    doc.setFontSize(22);
    doc.setTextColor(0, 86, 179);
    const perPonukaNadpis = document.getElementById('supis-nadpis') ? document.getElementById('supis-nadpis').value : '';
    const hlavnyNadpis = window.jeRezimSupis ? _supisNadpis(perPonukaNadpis) : 'CENOVÁ PONUKA';
    doc.text(hlavnyNadpis, 190, 18, { align: "right" });
    doc.setFont("Roboto", "normal");
    
    // Podnadpis pod hlavným nadpisom:
    //  - Súpis prác: skladá sa z väzby (typ + číslo + vlastný text) z hlavičky
    //  - Cenová ponuka: číslo ponuky tak ako je
    let podnadpis = '';
    if (window.jeRezimSupis) {
        const vTyp    = document.getElementById('supis-vazba-typ')    ? document.getElementById('supis-vazba-typ').value    : 'cp';
        const vCislo  = document.getElementById('supis-vazba-cislo')  ? document.getElementById('supis-vazba-cislo').value  : '';
        const vCustom = document.getElementById('supis-vazba-custom') ? document.getElementById('supis-vazba-custom').value : '';
        podnadpis = _supisPodnadpis(vTyp, vCislo, vCustom);
    } else {
        podnadpis = cislo;
    }
    if (podnadpis) {
        doc.setFontSize(13);
        doc.setTextColor(120, 120, 120);
        doc.text(podnadpis, 190, 25, { align: "right" });
    }

    y = 40; // Základný posun

    // --- NOVÉ: VYKRESLENIE LOGA ZNAČKY VÝROBCU ---
    const znackaId = document.getElementById('ponuka-znacka') ? document.getElementById('ponuka-znacka').value : '';
    if (znackaId) {
        const ulozeneZnackyPDF = JSON.parse(localStorage.getItem('easycena_znacky')) || [];
        // Hľadáme podľa ID (pozor na konverziu typov, lebo value z roletky je string, ID v poli je number)
        const najdenaZnacka = ulozeneZnackyPDF.find(z => String(z.id) === String(znackaId));
        
        if (najdenaZnacka && najdenaZnacka.logoBase64) {
            try {
                const imgPropsZ = await _nacitajRozmeryObrazka(najdenaZnacka.logoBase64);

                // Maximálne rozmery pre logo značky (trochu menšie ako hlavné logo)
                const maxSirkaZ = 35; 
                const maxVyskaZ = 12;
                const pomerZ = Math.min(maxSirkaZ / imgPropsZ.w, maxVyskaZ / imgPropsZ.h);
                const vyslednaSirkaZ = imgPropsZ.w * pomerZ;
                const vyslednaVyskaZ = imgPropsZ.h * pomerZ;

                // Zarovnanie loga doprava, pod číslo ponuky
                const poziciaX = 190 - vyslednaSirkaZ; 
                const poziciaY = 28; // Pod textom čísla (ktoré je na Y=25)

                doc.addImage(najdenaZnacka.logoBase64, 'PNG', poziciaX, poziciaY, vyslednaSirkaZ, vyslednaVyskaZ);
                y = 50; // Zväčšíme odstup pre Dodávateľa a Odberateľa, aby nenarazili do loga značky
            } catch(e) {
                console.error("Chyba loga znacky", e);
                if (typeof ukazToast === 'function') ukazToast('⚠️ Logo značky sa nedalo načítať – PDF je bez neho', 'error', 5000);
            }
        }
    }
    
    // DODÁVATEĽ A ODBERATEĽ
    doc.setFont("Roboto", "bold");
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    doc.text('DODÁVATEĽ:', 20, y);
    doc.text('ODBERATEĽ:', 120, y);
    
    y += 6;
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0); 
    
    doc.text(document.getElementById('moja-firma').value || 'Doplňte si profil', 20, y);
    doc.text(document.getElementById('meno-zakaznika').value || 'Zákazník', 120, y);
    
    doc.setFont("Roboto", "normal");
    y += 6;
    doc.setFontSize(10);
    doc.text(document.getElementById('moja-ulica').value, 20, y);
    doc.text(document.getElementById('ulica-zakaznika').value, 120, y);
    
    y += 6;
    doc.text(document.getElementById('moje-mesto').value, 20, y);
    doc.text(document.getElementById('mesto-zakaznika').value, 120, y);
    
    let riadokDodavatel = y + 8;
    const profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
    
    if(document.getElementById('moje-ico').value) { doc.text('IČO: ' + document.getElementById('moje-ico').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    if(document.getElementById('moje-dic').value) { doc.text('DIČ: ' + document.getElementById('moje-dic').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    if(firmaPlatca && document.getElementById('moje-ic-dph').value) { doc.text('IČ DPH: ' + document.getElementById('moje-ic-dph').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    
    if(profil.kontaktnaOsoba) { doc.text('Vybavuje: ' + profil.kontaktnaOsoba, 20, riadokDodavatel); riadokDodavatel += 6; }
    
    if(document.getElementById('moj-telefon').value) { doc.text('Tel: ' + document.getElementById('moj-telefon').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    if(document.getElementById('moj-email').value) { doc.text('E-mail: ' + document.getElementById('moj-email').value, 20, riadokDodavatel); riadokDodavatel += 6;}
    
    let riadokOdberatel = y + 8;
    if(document.getElementById('ico-zakaznika').value) { doc.text('IČO: ' + document.getElementById('ico-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('dic-zakaznika').value) { doc.text('DIČ: ' + document.getElementById('dic-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('icdph-zakaznika').value) { doc.text('IČ DPH: ' + document.getElementById('icdph-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('telefon-zakaznika').value) { doc.text('Tel: ' + document.getElementById('telefon-zakaznika').value, 120, riadokOdberatel); riadokOdberatel += 6; }
    if(document.getElementById('email-zakaznika').value) { doc.text('E-mail: ' + document.getElementById('email-zakaznika').value, 120, riadokOdberatel); }
    
    y = Math.max(riadokDodavatel, riadokOdberatel) + 15;

    let zlavyPerc = { zariadenie: 0, material: 0, praca: 0, globalna: 0 };
    document.querySelectorAll('.zlava-riadok').forEach(r => {
        const typ = r.querySelector('.zlava-typ').value;
        const hodnota = parseFloat(r.querySelector('.zlava-hodnota').value) || 0;
        if(typ && hodnota > 0) zlavyPerc[typ] += hodnota;
    });

    let celkovaSumaDPHVsetko = 0; 
    let rekapitulaciaDphpdf = {}; 

    function vykresliBlok(nadpis, hlKategoria, zlavaKat) {
        let platneRiadky = [];
        let sumaBloku = 0;
        let dphBlokuKat = 0;
        
        document.querySelectorAll('.polozka-riadok').forEach(r => {
            const kategoria = r.dataset.kategoria || 'material';
            if (kategoria === hlKategoria) {
                const nazov = r.querySelector('.polozka-nazov').value.trim();
                const mnoz = parseFloat(r.querySelector('.polozka-mnozstvo').value) || 0;
                const mj = r.dataset.mj || 'ks';
                const cena = parseFloat(r.querySelector('.polozka-cena').value) || 0;
                const dph = parseFloat(r.dataset.dph) || 23;
                
                if(nazov && mnoz > 0) {
                    let existujuca = platneRiadky.find(p => p.nazov === nazov && p.cena === cena && p.mj === mj && p.dph === dph);
                    if (existujuca) {
                        existujuca.mnoz += mnoz;
                        existujuca.spolu += (mnoz * cena);
                    } else {
                        platneRiadky.push({nazov, mnoz, mj, cena, dph, spolu: mnoz * cena});
                    }
                    sumaBloku += (mnoz * cena);
                }
            }
        });
        
        if(platneRiadky.length === 0) return 0;
        if(y > 240) { doc.addPage(); y = 20; }
        
        doc.setFont("Roboto", "bold");
        doc.setFontSize(11);
        doc.setTextColor(0, 86, 179); 
        doc.text(nadpis.toUpperCase(), 20, y);
        
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text("Cena/MJ", 140, y, { align: "right" });
        if (platcaDPH) doc.text("% DPH", 160, y, { align: "right" });
        doc.text("Spolu", 188, y, { align: "right" });
        
        doc.setFont("Roboto", "normal");
        y += 3;
        doc.setDrawColor(0, 86, 179);
        doc.line(20, y, 190, y);
        doc.setDrawColor(0, 0, 0);
        y += 7;
        
        doc.setFontSize(10);
        platneRiadky.forEach(p => {
            // Zalomenie podľa skutočnej výšky riadku — dlhý názov zaberie
            // viac riadkov a kontrola "y > 255" by ho nechala prejsť do päty.
            const splitNazov = doc.splitTextToSize(p.nazov, 80);
            if (y + (splitNazov.length * 5) + 4 > PDF_MAX_Y) { doc.addPage(); y = 20; }
            doc.setTextColor(0, 0, 0);
            doc.text(splitNazov, 20, y);
            
            doc.setTextColor(120, 120, 120);
            doc.text(`${p.mnoz} ${p.mj}`, 105, y); 
            
            doc.setTextColor(0, 0, 0);
            doc.text(`${p.cena.toFixed(2)} €`, 140, y, { align: "right" });
            
            if (platcaDPH) {
                doc.setTextColor(120, 120, 120);
                doc.text(`${p.dph}%`, 160, y, { align: "right" });
            }
            
            doc.setTextColor(0, 0, 0);
            doc.text(`${p.spolu.toFixed(2)} €`, 188, y, { align: "right" });
            
            y += (splitNazov.length * 5);
            doc.setDrawColor(230, 230, 230);
            doc.line(20, y-2, 190, y-2);
            doc.setDrawColor(0,0,0);
            y += 4;

            let poKatZlave = p.spolu * (1 - (zlavaKat / 100));
            dphBlokuKat += poKatZlave * (p.dph / 100);
            
            let poGlobalnejZlave = poKatZlave * (1 - (zlavyPerc.globalna / 100));
            celkovaSumaDPHVsetko += poGlobalnejZlave * (p.dph / 100);

            if (platcaDPH) {
                if (!rekapitulaciaDphpdf[p.dph]) rekapitulaciaDphpdf[p.dph] = { zaklad: 0, dph: 0 };
                rekapitulaciaDphpdf[p.dph].zaklad += poGlobalnejZlave;
                rekapitulaciaDphpdf[p.dph].dph += poGlobalnejZlave * (p.dph / 100);
            }
        });
        
        // Súhrn kategórie (zľava / bez DPH / DPH / spolu) sa nesmie rozseknúť
        // ani prekryť pätu — ak sa celý nezmestí, ide na novú stranu.
        const vyskaSuhrnu = (zlavaKat > 0 ? 6 : 0) + (platcaDPH ? 18 : 6) + 6;
        if (y + vyskaSuhrnu > PDF_MAX_Y) { doc.addPage(); y = 20; }

        y += 2;
        doc.setDrawColor(0, 86, 179);
        doc.setLineWidth(0.2);
        doc.line(105, y-4, 190, y-4);
        doc.setDrawColor(0, 0, 0);

        if (zlavaKat > 0) {
            const hodnotaZlavy = sumaBloku * (zlavaKat / 100);
            doc.setTextColor(220, 38, 38);
            doc.text(`Zľava ${zlavaKat}%:`, 150, y, { align: "right" });
            doc.text(`-${hodnotaZlavy.toFixed(2)} €`, 188, y, { align: "right" });
            y += 6;
            sumaBloku -= hodnotaZlavy;
            doc.setTextColor(0, 0, 0);
        }
        
        if (platcaDPH) {
            doc.setFontSize(10);
            doc.setTextColor(120, 120, 120);
            doc.text(`Cena bez DPH:`, 150, y, { align: "right" });
            doc.text(`${sumaBloku.toFixed(2)} €`, 188, y, { align: "right" });
            y += 6;

            doc.text(`DPH:`, 150, y, { align: "right" });
            doc.text(`${dphBlokuKat.toFixed(2)} €`, 188, y, { align: "right" });
            y += 6;

            const spoluSDph = sumaBloku + dphBlokuKat;
            doc.setFontSize(11);
            doc.setFont("Roboto", "bold");
            doc.setTextColor(0, 0, 0);
            doc.text(`Spolu s DPH:`, 150, y, { align: "right" });
            doc.text(`${spoluSDph.toFixed(2)} €`, 188, y, { align: "right" });
            doc.setFont("Roboto", "normal");
        } else {
            doc.setFontSize(11);
            doc.setFont("Roboto", "bold");
            doc.setTextColor(50, 50, 50);
            doc.text(`Cena spolu:`, 150, y, { align: "right" });
            doc.text(`${sumaBloku.toFixed(2)} €`, 188, y, { align: "right" });
            doc.setFont("Roboto", "normal");
        }
        y += 15;
        
        return sumaBloku;
    }
    
    let zakladSuma = 0;
    zakladSuma += vykresliBlok('Zariadenia', 'zariadenie', zlavyPerc.zariadenie);
    zakladSuma += vykresliBlok('Inštalačný materiál', 'material', zlavyPerc.material);
    zakladSuma += vykresliBlok('Práca a Služby', 'praca', zlavyPerc.praca);
    
    if(y > 200) { doc.addPage(); y = 20; }
    
    y += 5;
    doc.setDrawColor(150, 150, 150);
    doc.line(100, y-5, 190, y-5); 
    doc.setDrawColor(0, 0, 0);
    
    if(zlavyPerc.globalna > 0) {
        const hodnotaGlo = zakladSuma * (zlavyPerc.globalna / 100);
        doc.setTextColor(220, 38, 38);
        doc.text(`Dodatočná zľava z celku (${zlavyPerc.globalna}%):`, 150, y, { align: "right" });
        doc.text(`-${hodnotaGlo.toFixed(2)} €`, 188, y, { align: "right" });
        zakladSuma -= hodnotaGlo;
        doc.setTextColor(0, 0, 0);
        y += 8;
    }
    
    if (platcaDPH) {
        doc.setTextColor(100, 100, 100);
        doc.text('Celkom bez DPH:', 150, y, { align: "right" });
        doc.text(zakladSuma.toFixed(2) + ' €', 188, y, { align: "right" });
        y += 6;
        
        Object.keys(rekapitulaciaDphpdf).sort((a,b) => b - a).forEach(sadzba => {
            if (rekapitulaciaDphpdf[sadzba].zaklad > 0) {
                doc.setFontSize(9);
                doc.text(`Základ (${sadzba}%): ${rekapitulaciaDphpdf[sadzba].zaklad.toFixed(2)} €`, 150, y, { align: "right" });
                doc.text(`DPH: ${rekapitulaciaDphpdf[sadzba].dph.toFixed(2)} €`, 188, y, { align: "right" });
                y += 5;
            }
        });
        
        doc.setFontSize(10);
        doc.text('Celková DPH:', 150, y, { align: "right" });
        doc.text(celkovaSumaDPHVsetko.toFixed(2) + ' €', 188, y, { align: "right" });
        y += 8;
        zakladSuma += celkovaSumaDPHVsetko;
        
        doc.setDrawColor(200, 200, 200);
        doc.line(120, y-4, 190, y-4); 
        doc.setDrawColor(0, 0, 0);
        y += 8;
    }
    
    doc.setFont("Roboto", "bold");
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    // Posunuté dostatočne doľava, aby sa "KONEČNÁ SUMA:" a suma nikdy nezrazili.
    // Pri vypnutej DPH (prenos DP / neplatca) je suma bez DPH — uvedieme to.
    if (platcaDPH) {
        doc.text('KONEČNÁ SUMA:', 140, y, { align: "right" });
    } else {
        doc.setFontSize(13);
        doc.text('KONEČNÁ SUMA (bez DPH):', 140, y, { align: "right" });
        doc.setFontSize(16);
    }
    doc.setTextColor(0, 86, 179);
    doc.text(zakladSuma.toFixed(2) + ' €', 188, y, { align: "right" });
    doc.setFont("Roboto", "normal");
    
    y += 20; 

    // --- TECHNICKÝ POPIS ZARIADENÍ ---
    if (!window.jeRezimSupis) {
    let technickePopisy = [];
    const aktualnyKatalog = JSON.parse(localStorage.getItem('easycena_katalog')) || [];

    document.querySelectorAll('.polozka-riadok').forEach(r => {
        const kateg = r.dataset.kategoria ? r.dataset.kategoria.toLowerCase().trim() : '';
        
        if (kateg === 'zariadenie') {
            const nazov = r.querySelector('.polozka-nazov').value.trim();
            
            const popisArea = r.querySelector('.polozka-popis');
            let textPopisu = popisArea ? popisArea.value.trim() : '';
            
            // Vytiahneme základný text z katalógu pre porovnanie
            const najdene = aktualnyKatalog.find(p => p.typ === 'polozka' && p.nazov.trim().toLowerCase() === nazov.toLowerCase());
            const defaultPopis = (najdene && najdene.popis) ? najdene.popis.trim() : '';

            // Ak je text na ploche prázdny, natiahneme ten z katalógu
            if (textPopisu === '') {
                textPopisu = defaultPopis;
            }

            if (textPopisu !== '') {
                const existujuci = technickePopisy.find(t => t.nazov === nazov);
                if (!existujuci) {
                    // Ak zariadenie ešte nemáme v zozname, jednoducho ho pridáme
                    technickePopisy.push({ nazov: nazov, text: textPopisu });
                } else {
                    // Ak už zariadenie v zozname je (napr. z balíka), porovnáme texty.
                    // Ak používateľ tento text manuálne upravil, upravený text vyhráva a nahradí ten pôvodný!
                    if (textPopisu !== defaultPopis && textPopisu !== existujuci.text) {
                        existujuci.text = textPopisu;
                    }
                }
            }
        }
    });

    if (technickePopisy.length > 0) {
        doc.addPage(); 
        y = 20;
        
        doc.setFont("Roboto", "bold");
        doc.setFontSize(16);
        doc.setTextColor(0, 86, 179); 
        doc.text('TECHNICKÝ POPIS ZARIADENÍ', 20, y);
        y += 12;

        technickePopisy.forEach(pol => {
            doc.setFont("Roboto", "bold");
            doc.setFontSize(11);
            doc.setTextColor(0, 0, 0);
            doc.text(pol.nazov, 20, y);
            y += 6;

            doc.setFont("Roboto", "normal");
            doc.setFontSize(10);
            doc.setTextColor(80, 80, 80); 
            
            const textyRiadky = pol.text.split('\n');
            textyRiadky.forEach(riadok => {
                const splitPopis = doc.splitTextToSize(riadok, 170);
                
                if (y + (splitPopis.length * 5) > 270) {
                    doc.addPage();
                    y = 20;
                }
                
                doc.text(splitPopis, 20, y);
                y += (splitPopis.length * 5) + 2; 
            });
            y += 8; 
        });
    }
    
    // --- POZNÁMKA 1 (Doplňujúci text pred podmienkami) ---
    const poznamka1 = document.getElementById('ponuka-poznamka-1') ? document.getElementById('ponuka-poznamka-1').value.trim() : '';
    if (poznamka1) {
        if (y > 240) { doc.addPage(); y = 20; }
        doc.setFontSize(10);
        doc.setTextColor(50, 50, 50);
        const splitPoznamka = doc.splitTextToSize(poznamka1, 170);
        doc.text(splitPoznamka, 20, y);
        y += (splitPoznamka.length * 5) + 5;
    }

    // --- OBCHODNÉ PODMIENKY A PLATNOSŤ ---
    if (y > 220) { doc.addPage(); y = 20; }
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    
    const dodacie = document.getElementById('ponuka-dodacie') ? document.getElementById('ponuka-dodacie').value : '';
    const platobne = document.getElementById('ponuka-platobne') ? document.getElementById('ponuka-platobne').value : '';
    const zarukaZar = document.getElementById('ponuka-zaruka-zariadenie') ? document.getElementById('ponuka-zaruka-zariadenie').value : '';
    const zarukaMon = document.getElementById('ponuka-zaruka-montaz') ? document.getElementById('ponuka-zaruka-montaz').value : '';
    
    let datumPlatnostiText = "";
    const zadanyDatumPlatnosti = document.getElementById('platnost-do') ? document.getElementById('platnost-do').value : '';
    if (zadanyDatumPlatnosti) {
        datumPlatnostiText = new Date(zadanyDatumPlatnosti).toLocaleDateString('sk-SK');
    } else {
        const platnost = new Date(); 
        platnost.setDate(platnost.getDate() + 30);
        datumPlatnostiText = platnost.toLocaleDateString('sk-SK');
    }

    // Posunuté hodnoty na X=70 (miesto 60) pre vzdušnejší vzhľad a istotu voči "Platnosť ponuky do"
    doc.setFont("Roboto", "bold");
    if(dodacie) { doc.text('Dodacie podmienky:', 20, y); doc.setFont("Roboto", "normal"); doc.setTextColor(0,0,0); doc.text(dodacie, 70, y); doc.setTextColor(100,100,100); doc.setFont("Roboto", "bold"); y += 5; }
    if(platobne) { doc.text('Platobné podmienky:', 20, y); doc.setFont("Roboto", "normal"); doc.setTextColor(0,0,0); doc.text(platobne, 70, y); doc.setTextColor(100,100,100); doc.setFont("Roboto", "bold"); y += 5; }
    doc.text('Platnosť ponuky do:', 20, y); doc.setFont("Roboto", "normal"); doc.setTextColor(0,0,0); doc.text(datumPlatnostiText, 70, y); doc.setTextColor(100,100,100); doc.setFont("Roboto", "bold"); y += 5;
    if(zarukaZar) { doc.text('Záruka (Zariadenie):', 20, y); doc.setFont("Roboto", "normal"); doc.setTextColor(0,0,0); doc.text(zarukaZar, 70, y); doc.setTextColor(100,100,100); doc.setFont("Roboto", "bold"); y += 5; }
    if(zarukaMon) { doc.text('Záruka (Montáž):', 20, y); doc.setFont("Roboto", "normal"); doc.setTextColor(0,0,0); doc.text(zarukaMon, 70, y); doc.setTextColor(100,100,100); doc.setFont("Roboto", "bold"); y += 10; }
    doc.setFont("Roboto", "normal");

    // --- INFORMÁCIA 2 (Pred podpisom) ---
    const info2 = document.getElementById('ponuka-informacia-2') ? document.getElementById('ponuka-informacia-2').value.trim() : '';
    if (info2) {
        if (y > 240) { doc.addPage(); y = 20; }
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        const splitInfo = doc.splitTextToSize(info2, 170);
        doc.text(splitInfo, 20, y);
        y += (splitInfo.length * 5) + 10;
    }
    }
    // --- DÁTUM VYSTAVENIA, PEČIATKA A PODPIS ---
    if (y > 230) { doc.addPage(); y = 20; }
    
    // Načítanie miesta a dátumu
    const miestoVystavenia = document.getElementById('ponuka-miesto-vystavenia') ? document.getElementById('ponuka-miesto-vystavenia').value.trim() : '';
    const zadanyDatumVystavenia = document.getElementById('ponuka-datum-vystavenia') ? document.getElementById('ponuka-datum-vystavenia').value : '';
    
    // Ak je to Súpis prác, vždy pretlačíme dnešný dátum
    const datumVystaveniaText = window.jeRezimSupis 
        ? new Date().toLocaleDateString('sk-SK') 
        : (zadanyDatumVystavenia ? new Date(zadanyDatumVystavenia).toLocaleDateString('sk-SK') : new Date().toLocaleDateString('sk-SK'));
        
    const textMiestoDatum = `V ${miestoVystavenia ? miestoVystavenia : '..........'}, dňa ${datumVystaveniaText}`;

    // Vykreslenie dátumu naľavo
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(textMiestoDatum, 20, y + 20);

    // Vykreslenie pečiatky napravo
    let ulozenyPodpis = localStorage.getItem('easycena_podpis');
    let textPodpisuPdf = profil.textPodpisu !== undefined && profil.textPodpisu !== '' ? profil.textPodpisu : 'Pečiatka a podpis dodávateľa';

    if (window.jeRezimSupis) {
        // Súpis prác — podpisová časť je voliteľná (per súpis):
        //   'ciary'  = čiary Odovzdal/Prevzal (predvolené, ako doteraz)
        //   'podpis' = podpis dodávateľa po vzore cenovej ponuky
        //   'nic'    = žiadna podpisová časť
        const podpisRezim = document.getElementById('supis-podpis-rezim')
            ? document.getElementById('supis-podpis-rezim').value : 'ciary';

        if (podpisRezim === 'podpis') {
            await _pdfPodpisDodavatela(doc, y, ulozenyPodpis, textPodpisuPdf);
        } else if (podpisRezim !== 'nic') {
            // 'ciary' (default) — priestor pre podpis oboch strán
            doc.setDrawColor(150, 150, 150);
            doc.line(115, y + 15, 150, y + 15); // Čiara Odovzdal
            doc.line(160, y + 15, 195, y + 15); // Čiara Prevzal

            doc.setFontSize(8);
            doc.setTextColor(100, 100, 100);
            doc.text('Odovzdal (Dodávateľ)', 132.5, y + 20, {align: "center"});
            doc.text('Prevzal (Odberateľ)', 177.5, y + 20, {align: "center"});
        }
    } else {
        // Štandardná logika pre Cenovú ponuku (nezmenená)
        await _pdfPodpisDodavatela(doc, y, ulozenyPodpis, textPodpisuPdf);
    }
    
    // --- PÄTIČKA (NA KAŽDÚ STRANU) ---
    const firma = document.getElementById('moja-firma').value || '';
    const ulica = document.getElementById('moja-ulica').value || '';
    const mesto = document.getElementById('moje-mesto').value || '';
    const register = document.getElementById('profil-zapis-register') ? document.getElementById('profil-zapis-register').value.trim() : '';
    
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setDrawColor(200, 200, 200);
        doc.line(20, 275, 190, 275);
        
        doc.setFontSize(10);
        doc.setFont("Roboto", "bold");
        doc.setTextColor(0, 0, 0);
        doc.text(`${firma}, ${ulica}, ${mesto}`, 105, 282, {align: 'center'});
        doc.setFont("Roboto", "normal");
        
        if (register) {
            doc.setFontSize(8);
            doc.setTextColor(120, 120, 120);
            
            // PÄTIČKA: Zalamovanie a správne centrovanie každého riadku zvlášť
            const splitRegister = doc.splitTextToSize(register, 170); 
            let regY = 287;
            splitRegister.forEach(line => {
                doc.text(line, 105, regY, {align: 'center'});
                regY += 3.5;
            });
        }
    }

    let prefix = window.jeRezimSupis ? 'Supis_prac' : 'Ponuka';
    const nazovSuboru = cislo ? `${prefix}_${cislo}.pdf` : `${prefix}.pdf`;
    
    if (akcia === 'stiahnut') {
        doc.save(nazovSuboru);
    } else if (akcia === 'zdielat') {
        const pdfBlob = doc.output('blob');
        const subor = new File([pdfBlob], nazovSuboru, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [subor] })) {
            navigator.share({ files: [subor], title: 'Cenová ponuka' }).catch(console.error);
        } else {
            alert('Zdieľanie nie je podporované. Súbor sa stiahne.');
            doc.save(nazovSuboru);
        }
    }
}

document.getElementById('btn-stiahnut-pdf').addEventListener('click', () => vygenerujPDF('stiahnut'));
document.getElementById('btn-zdielat-pdf').addEventListener('click', () => vygenerujPDF('zdielat'));

// ==========================================
// ZÁLOHA A OBNOVA DÁT
// ==========================================

// K7: čisté kontroly pre zálohu (bez DOM a úložiska) — testy: node testy/zaloha.test.js
// Platná značka = má id, názov je text a logo je obrázok (začína na data:image/).
// Ostatné položky (poškodená alebo ručne upravená záloha) sa vynechajú.
function vyberPlatneZnacky(zoznam) {
    if (!Array.isArray(zoznam)) return [];
    return zoznam.filter(z => z !== null && typeof z === 'object' && !Array.isArray(z) &&
        z.id !== undefined && z.id !== null && z.id !== '' &&
        typeof z.nazov === 'string' &&
        typeof z.logoBase64 === 'string' && z.logoBase64.startsWith('data:image/'));
}

// Platné počítadlo číslovania ponúk = { rok: celé číslo, pocet: celé číslo 0 a viac }.
// Vráti novú kópiu { rok, pocet }, inak null.
function platnePocitadloPonuk(hodnota) {
    if (!hodnota || typeof hodnota !== 'object' || Array.isArray(hodnota)) return null;
    if (!Number.isInteger(hodnota.rok) || !Number.isInteger(hodnota.pocet) || hodnota.pocet < 0) return null;
    return { rok: hodnota.rok, pocet: hodnota.pocet };
}

function vytvorDataZalohy() {
    // Naskladáme celú pamäť do jedného objektu
    const meta = (typeof _nacitajMeta === 'function') ? _nacitajMeta() : { modifiedAt: {} };
    const deviceLabel = (typeof nacitajDeviceLabel === 'function') ? nacitajDeviceLabel() : '';

    // K7: logá značiek výrobcov a skutočné počítadlo číslovania. Poškodený údaj
    // v zariadení nesmie zablokovať celú zálohu: značky sa vtedy vynechajú
    // (obnova takej zálohy nechá značky v zariadení bez zmeny) a počítadlo je null.
    let znacky;
    try { znacky = JSON.parse(localStorage.getItem('easycena_znacky')) || []; } catch (e) { znacky = undefined; }
    let pocitadloPonuk = null;
    try { pocitadloPonuk = platnePocitadloPonuk(JSON.parse(localStorage.getItem('pocitadloPonuk'))); } catch (e) { pocitadloPonuk = null; }

    const zaloha = {
        katalog: localStorage.getItem('easycena_katalog') ? JSON.parse(localStorage.getItem('easycena_katalog')) : [],
        archiv: localStorage.getItem('easycena_archiv') ? JSON.parse(localStorage.getItem('easycena_archiv')) : [],
        profil: localStorage.getItem('easycena_profil') ? JSON.parse(localStorage.getItem('easycena_profil')) : null,
        logo: localStorage.getItem('easycena_logo') || null,

        // Tieto kľúče si tu rovno pripravíme pre Krok 2 a 3, aby sme tento kód už nemuseli neskôr prepisovať
        podpis: localStorage.getItem('easycena_podpis') || null,
        pocitadlo: localStorage.getItem('easycena_pocitadlo') || 1,
        nastavenia: localStorage.getItem('easycena_nastavenia') ? JSON.parse(localStorage.getItem('easycena_nastavenia')) : null,

        // K7: zapisuje ich späť len výslovná obnova zálohy, synchronizácia nie
        // (pozri _aplikujZalohu). Starý kľúč pocitadlo vyššie ostáva kvôli
        // starším verziám appky; číslovanie používa pocitadloPonuk { rok, pocet }.
        znacky: znacky,
        pocitadloPonuk: pocitadloPonuk,

        // _meta pre 3-way merge sync model — pridané v Commit 3.1
        // schemaVersion 2 = záloha so značkami a počítadlom (K7); hodnotu appka nikde nečíta.
        _meta: {
            modifiedAt: meta.modifiedAt || {},
            deviceLabel: deviceLabel,
            exportedAt: Date.now(),
            schemaVersion: 2
        }
    };

    // Skonvertujeme to na text, ktorý sa uloží do .json súboru
    return JSON.stringify(zaloha);
}

function inteligentnaZaloha() {
    const textDat = vytvorDataZalohy();
    const subor = new File([textDat], 'easycena_zaloha.json', { type: 'application/json' });

    // Vytvoríme si pomocnú funkciu na stiahnutie, aby sme nepísali ten istý kód dvakrát
    const stiahniZalohuFallback = () => {
        const blob = new Blob([textDat], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const datum = new Date().toLocaleDateString('sk-SK').replace(/\s/g, '');
        a.download = `easycena_zaloha_${datum}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // 1. Otestujeme, či zariadenie vôbec tvrdí, že podporuje zdieľanie
    if (navigator.canShare && navigator.canShare({ files: [subor] })) {
        navigator.share({
            files: [subor],
            title: 'Záloha EasyCena',
            text: 'Kompletná záloha dát z aplikácie EasyCena'
        }).catch(error => {
            console.log('Zdieľanie zablokované systémom, prepínam na sťahovanie...', error);
            // 2. Ak systém (napr. Windows) zdieľanie na poslednú chvíľu zablokuje, stiahneme súbor
            stiahniZalohuFallback();
        });
    } else {
        // 3. Ak prehliadač rovno povie, že zdieľanie nepodporuje, stiahneme súbor
        stiahniZalohuFallback();
    }
}

// Aplikuje obsah zálohy do localStorage. Volaná z lokálnej obnovy aj z Drive obnovy.
// NEROBÍ confirm/alert/reload — to si rieši volajúci.
// moznosti.obnova === true dávajú LEN dve výslovné obnovy (zo súboru a zo zoznamu
// záloh v Drive): vtedy sa zapíšu aj logá značiek a počítadlo číslovania (K7).
// Synchronizácia volá bez možností a tieto dva údaje v zariadení nemení —
// bezpečné zlučovanie značiek by potrebovalo evidenciu zmazaných.
// Vráti { znackyNeulozene: true }, ak sa logá značiek nepodarilo zapísať
// (plné úložisko); ostatné dáta sú vtedy už obnovené.
function _aplikujZalohu(data, moznosti) {
    const obnova = !!moznosti && moznosti.obnova === true;
    const vysledok = { znackyNeulozene: false };
    if (data.katalog) {
        katalog = data.katalog;
        localStorage.setItem('easycena_katalog', JSON.stringify(data.katalog));
    }
    if (data.archiv) {
        archiv = data.archiv;
        localStorage.setItem('easycena_archiv', JSON.stringify(data.archiv));
    }
    if (data.profil) localStorage.setItem('easycena_profil', JSON.stringify(data.profil));

    // Logo a Podpis (bez stringify, lebo to je čistý text)
    if (data.logo) localStorage.setItem('easycena_logo', data.logo);
    if (data.podpis) localStorage.setItem('easycena_podpis', data.podpis);

    // Ostatné dáta
    if (data.pocitadlo) localStorage.setItem('easycena_pocitadlo', data.pocitadlo);
    if (data.nastavenia) localStorage.setItem('easycena_nastavenia', JSON.stringify(data.nastavenia));

    // K7: počítadlo číslovania — len pri výslovnej obnove a len platné.
    // Inak ostane počítadlo v zariadení.
    if (obnova) {
        const pocitadloZoZalohy = platnePocitadloPonuk(data.pocitadloPonuk);
        if (pocitadloZoZalohy) localStorage.setItem('pocitadloPonuk', JSON.stringify(pocitadloZoZalohy));
    }

    // Sync meta — ak záloha obsahuje _meta, prevezmeme jej timestampy
    // (aby sme po obnove vedeli, "kedy bola táto verzia naposledy zmenená")
    if (data._meta && data._meta.modifiedAt) {
        localStorage.setItem('easycena_meta', JSON.stringify({
            modifiedAt: data._meta.modifiedAt
        }));
    }

    // K7: logá značiek — len pri výslovnej obnove, ako POSLEDNÉ a samostatne:
    // sú najväčšie, a keď sa pre plné úložisko nezmestia, ostatné dáta ostanú
    // obnovené a volajúci to oznámi. Staršia záloha bez kľúča znacky nechá
    // značky v zariadení bez zmeny.
    if (obnova && Array.isArray(data.znacky)) {
        const platneZnacky = vyberPlatneZnacky(data.znacky);
        try {
            localStorage.setItem('easycena_znacky', JSON.stringify(platneZnacky));
            ulozeneZnacky = platneZnacky;
        } catch (e) {
            console.error('Obnova lôg značiek zlyhala:', e);
            vysledok.znackyNeulozene = true;
        }
    }
    return vysledok;
}

function obnovitZalohu(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);

            if (confirm('Naozaj chceš prepísať aktuálne dáta zálohou? Táto akcia sa nedá vrátiť.')) {
                // Výslovná obnova: zapíše aj logá značiek a počítadlo číslovania (K7)
                const vysledok = _aplikujZalohu(data, { obnova: true });
                if (vysledok.znackyNeulozene) {
                    // Úspech sa nehlási — logá značiek sa pre plné úložisko neuložili
                    alert('Pozor: logá značiek výrobcov sa zo zálohy neuložili – v zariadení je málo miesta. Ostatné dáta zo zálohy sú obnovené. Aplikácia sa teraz reštartuje.');
                } else {
                    alert('Dáta boli úspešne obnovené zo zálohy. Aplikácia sa teraz reštartuje.');
                }
                location.reload(); // Reštart pre načítanie profilu a lôg
            }
        } catch (error) {
            console.error('Chyba pri čítaní zálohy:', error);
            alert('Chyba pri čítaní súboru. Uisti sa, že nahrávaš správny záložný súbor.');
        }
    };
    reader.readAsText(file);
    event.target.value = ''; // Reset inputu
}
// Theme switching logic
document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('theme-toggle');
    const currentTheme = localStorage.getItem('theme');

    if (currentTheme === 'light') {
        document.body.setAttribute('data-theme', 'light');
        themeToggle.checked = true;
    }
    // Sync ikony quick toggle podľa skutočného stavu (po načítaní DOM)
    if (typeof aktualizujThemeIkonu === 'function') aktualizujThemeIkonu();

    themeToggle.addEventListener('change', function() {
        if (this.checked) {
            document.body.setAttribute('data-theme', 'light');
            localStorage.setItem('theme', 'light');
        } else {
            document.body.removeAttribute('data-theme');
            localStorage.removeItem('theme');
        }
        // Pri zmene v Nastaveniach tiež aktualizuj ikonu hero quick toggle
        if (typeof aktualizujThemeIkonu === 'function') aktualizujThemeIkonu();
    });
});

// ==========================================
// IMPORT KATALÓGU (CSV)
// ==========================================
let docasneCSVData = [];

document.getElementById('import-csv-input').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const text = event.target.result;
        // Rozdelíme na riadky (pre Windows \r\n aj Mac \n)
        const riadky = text.split(/\r?\n/).filter(r => r.trim() !== '');
        if (riadky.length < 2) {
            alert('Súbor je prázdny alebo neobsahuje hlavičky a dáta.');
            e.target.value = '';
            return;
        }

        // Automatická detekcia oddelovača (čiarka vs bodkočiarka)
        const oddelovac = riadky[0].includes(';') ? ';' : ',';
        const hlavicky = riadky[0].split(oddelovac).map(h => h.trim().replace(/^"|"$/g, ''));
        
        docasneCSVData = riadky.slice(1).map(riadok => {
            return riadok.split(oddelovac).map(bunka => bunka.trim().replace(/^"|"$/g, ''));
        });

        // Naplnenie roletiek na párovanie
        const selects = ['map-nazov', 'map-cena', 'map-dph', 'map-kategoria', 'map-mj'];
        selects.forEach(id => {
            const select = document.getElementById(id);
            while (select.options.length > 1) select.remove(1); // vymaže staré okrem prvej možnosti
            
            hlavicky.forEach((hlavicka, index) => {
                const option = document.createElement('option');
                option.value = index;
                option.text = hlavicka || `Stĺpec ${index + 1}`;
                select.appendChild(option);
            });
        });

        document.getElementById('import-mapovanie-box').style.display = 'block';
    };
    reader.readAsText(file, 'windows-1250'); // Podpora pre slovenský Excel
});

document.getElementById('spustit-import-btn').addEventListener('click', () => {
    const idxNazov = document.getElementById('map-nazov').value;
    const idxCena = document.getElementById('map-cena').value;
    const idxDph = document.getElementById('map-dph').value;
    const idxKat = document.getElementById('map-kategoria').value;
    const idxMj = document.getElementById('map-mj').value;

    if (idxNazov === "" || idxCena === "") {
        alert('Názov položky a Cena bez DPH sú povinné polia. Prosím priraď ich.');
        return;
    }

    const profil = JSON.parse(localStorage.getItem('easycena_profil')) || {};
    const defaultDPH = profil.sadzbaDph || '23';
    let importovanych = 0;
    let sChybou = 0;

    docasneCSVData.forEach(riadok => {
        // Ak chýba názov, preskočíme (prázdne riadky)
        if (!riadok[idxNazov] || riadok[idxNazov].trim() === '') return; 

        let nazov = riadok[idxNazov];
        
        // Ak bunka s cenou úplne chýba alebo je prázdna, podstrčíme text 'NaN', 
        // aby to naša validácia nižšie zachytila a hodila na položku výkričník.
        let textCeny = (riadok[idxCena] !== undefined && riadok[idxCena].trim() !== '') ? riadok[idxCena] : 'NaN';
        let cenaRaw = parseFloat(textCeny.replace(/\s/g, '').replace(',', '.')); 
        let dphRaw = idxDph !== "" && riadok[idxDph] ? parseFloat(riadok[idxDph].replace(',', '.')) : parseFloat(defaultDPH);
        
        let kategoria = idxKat !== "" && riadok[idxKat] ? riadok[idxKat].toLowerCase() : 'material';
        if (!['zariadenie', 'material', 'praca'].includes(kategoria)) kategoria = 'material';
        
        let mj = idxMj !== "" && riadok[idxMj] ? riadok[idxMj] : 'ks';

        let vyzadujeKontrolu = false;

        // Kontrola, či importované dáta nie sú blbosti
        if (isNaN(cenaRaw) || cenaRaw < 0) {
            cenaRaw = 0;
            vyzadujeKontrolu = true;
        }
        if (isNaN(dphRaw) || dphRaw < 0 || dphRaw > 100) {
            dphRaw = defaultDPH;
            vyzadujeKontrolu = true;
        }

        katalog.push({
            typ: 'polozka',
            kategoria: kategoria,
            nazov: nazov,
            mj: mj,
            cena: cenaRaw,
            dph: dphRaw,
            vyzadujeKontrolu: vyzadujeKontrolu
        });

        importovanych++;
        if (vyzadujeKontrolu) sChybou++;
    });

    localStorage.setItem('easycena_katalog', JSON.stringify(katalog));
    if (typeof oznacZmeneny === 'function') oznacZmeneny('katalog');
    vykresliKatalog();
    
    document.getElementById('import-mapovanie-box').style.display = 'none';
    document.getElementById('import-csv-input').value = '';
    docasneCSVData = [];

    if (sChybou > 0) {
        alert(`Import prebehol.\nUložených položiek: ${importovanych}\n⚠️ Pozor, ${sChybou} položiek vyžaduje doplnenie ceny alebo DPH a sú v katalógu označené červenou farbou.`);
    } else {
        alert(`Import úspešný.\nPridaných ${importovanych} nových položiek.`);
    }
});

// ==========================================
// SPRÁVA LÔG ZNAČIEK (VÝROBCOVIA)
// ==========================================
let ulozeneZnacky = JSON.parse(localStorage.getItem('easycena_znacky')) || [];

function vykresliZoznamZnaciek() {
    const kontajner = document.getElementById('zoznam-znaciek');
    if (!kontajner) return;
    kontajner.innerHTML = '';
    
    // ZORADENIE PODĽA ABECEDY
    const zoradeneZnacky = [...ulozeneZnacky].sort((a, b) => a.nazov.localeCompare(b.nazov, 'sk'));
    
    zoradeneZnacky.forEach(znacka => {
        const div = document.createElement('div');
        div.style.display = 'flex';
        div.style.alignItems = 'center';
        div.style.justifyContent = 'space-between';
        div.style.padding = '8px';
        div.style.border = '1px solid var(--border-color, #4b5563)';
        div.style.borderRadius = '4px';
        div.style.backgroundColor = 'var(--input-bg-color, #2d2d2d)';
        
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 15px;">
                <div style="width: 60px; height: 30px; display: flex; align-items: center; justify-content: center; background: white; border-radius: 3px; padding: 2px;">
                    <img src="${_escapeHtml(znacka.logoBase64)}" style="max-height: 100%; max-width: 100%; object-fit: contain;">
                </div>
                <strong style="color: var(--text-color, #ffffff); font-size: 14px;">${_escapeHtml(znacka.nazov)}</strong>
            </div>
            <button type="button" class="btn-danger btn-small znacka-btn-zmaz" style="padding: 4px 8px;">Zmazať</button>
        `;
        // BEZPEČNOSŤ: bez inline onclick — id značky sa do HTML nevkladá.
        div.querySelector('.znacka-btn-zmaz').addEventListener('click', () => zmazatZnacku(znacka.id));
        kontajner.appendChild(div);
    });

    // Po každom prekreslení zoznamu aktualizujeme aj roletku na pracovnej ploche
    aktualizujRoletkuZnaciek(zoradeneZnacky);
}

// NOVÁ FUNKCIA: Naplní roletku na pracovnej ploche
function aktualizujRoletkuZnaciek(zoradeneZnacky) {
    const select = document.getElementById('ponuka-znacka');
    if (!select) return;

    const aktualnaHodnota = select.value; // Zapamätáme si výber
    select.innerHTML = '<option value="">-- Bez loga značky --</option>';

    zoradeneZnacky.forEach(znacka => {
        const option = document.createElement('option');
        option.value = znacka.id;
        option.text = znacka.nazov;
        select.appendChild(option);
    });

    if (aktualnaHodnota) select.value = aktualnaHodnota;
}

document.getElementById('pridat-znacku-btn').addEventListener('click', function() {
    const nazovInput = document.getElementById('nova-znacka-nazov');
    const fileInput = document.getElementById('nova-znacka-logo');
    const nazov = nazovInput.value.trim();
    const file = fileInput.files[0];
    
    if (!nazov) {
        alert('Zadaj názov značky (napr. MDV).');
        return;
    }
    if (!file) {
        alert('Vyber obrázok loga pre túto značku.');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = function() {
            // Bezpečné zmenšenie loga na max 400px šírku pre ochranu pamäte
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            const MAX_SIRKA = 400; 
            let sirka = img.width;
            let vyska = img.height;

            if (sirka > MAX_SIRKA) {
                vyska = Math.round((vyska * MAX_SIRKA) / sirka);
                sirka = MAX_SIRKA;
            }

            canvas.width = sirka;
            canvas.height = vyska;
            ctx.drawImage(img, 0, 0, sirka, vyska);
            
            try {
                const vyslednyBase64 = canvas.toDataURL('image/png');
                
                const novaZnacka = {
                    id: Date.now(),
                    nazov: nazov,
                    logoBase64: vyslednyBase64
                };
                
                ulozeneZnacky.push(novaZnacka);
                localStorage.setItem('easycena_znacky', JSON.stringify(ulozeneZnacky));
                // K7: logá značiek sú v zálohe — naplánovať novú zálohu
                if (typeof oznacZmeneny === 'function') oznacZmeneny('znacky');

                vykresliZoznamZnaciek();
                
                // Vyčistenie políčok po úspešnom pridaní
                nazovInput.value = '';
                fileInput.value = '';
                
            } catch (error) {
                console.error("Chyba pri ukladaní:", error);
                alert("Obrázok je príliš veľký alebo poškodený.");
            }
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

// Funkcia dostupná globálne pre inline tlačidlo "Zmazať"
window.zmazatZnacku = function(id) {
    if(confirm('Naozaj chceš zmazať túto značku?')) {
        ulozeneZnacky = ulozeneZnacky.filter(z => z.id !== id);
        localStorage.setItem('easycena_znacky', JSON.stringify(ulozeneZnacky));
        // K7: logá značiek sú v zálohe — naplánovať novú zálohu
        if (typeof oznacZmeneny === 'function') oznacZmeneny('znacky');
        vykresliZoznamZnaciek();
    }
};

// =====================================================
// CLOUD ZÁLOHA — GOOGLE DRIVE INTEGRÁCIA
// =====================================================
const GOOGLE_CLIENT_ID = '126578330770-s4tv3cr1hmdlb2g3htv182uvmnkloo0k.apps.googleusercontent.com';
// Scope: drive.file = prístup len k súborom ktoré appka sama vytvorí
//        email      = email adresa pre zobrazenie "Prihlásený ako: x@y.com"
//        profile    = (voliteľné) meno, avatar — momentálne nepoužité
const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file email profile';

let driveTokenClient = null;
let driveAccessToken = null;
let driveUserEmail = null;

// Spustí sa po načítaní DOM. Google SDK (gsi/client) sa loaduje async,
// preto čakáme kým bude `google.accounts.oauth2` dostupné.
document.addEventListener('DOMContentLoaded', () => {
    // Pred SDK init vieme načítať uložený token a UI nastaviť
    nacitajUlozenyDriveToken();
    aktualizujDriveUI();

    // Pripojíme handlere na tlačidlá (existujú aj pred SDK init)
    const loginBtn = document.getElementById('drive-login-btn');
    const logoutBtn = document.getElementById('drive-logout-btn');
    const backupBtn = document.getElementById('drive-backup-btn');
    const restoreBtn = document.getElementById('drive-restore-btn');
    if (loginBtn) loginBtn.addEventListener('click', driveLogin);
    if (logoutBtn) logoutBtn.addEventListener('click', driveLogout);
    if (backupBtn) backupBtn.addEventListener('click', driveZalohuj);
    if (restoreBtn) restoreBtn.addEventListener('click', driveZobrazZoznamZaloh);

    // Polling kým sa Google SDK načíta
    function tryInitGoogleSdk() {
        if (typeof google === 'undefined' || !google.accounts || !google.accounts.oauth2) {
            setTimeout(tryInitGoogleSdk, 200);
            return;
        }
        driveTokenClient = google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID,
            scope: GOOGLE_DRIVE_SCOPE,
            callback: handleDriveAuthResponse
        });
        // Po init SDK: ak je platný token → pull-on-open. Ak nie je ale email
        // je uložený → upozorni užívateľa, nech sa prihlási. Automatický
        // silent re-auth pri starte sa nedá — prehliadač blokuje popup,
        // ktorý Google fallback-uje cez prompt:'none' (popup blocker pre
        // skripty bez user gesture). Riešenie ide cez manuálny klik.
        if (driveAccessToken) {
            if (typeof _skusPullOnOpen === 'function') _skusPullOnOpen();
        } else if (localStorage.getItem('easycena_drive_email')) {
            // Token expiroval, ale kedysi bol prihlásený → výrazná výstraha
            // (modál cez celú obrazovku) + trvalý červený indikátor v rohu.
            if (typeof aktualizujCloudStatus === 'function') aktualizujCloudStatus('expired');
            if (typeof zobrazDriveExpiredVystrahu === 'function') zobrazDriveExpiredVystrahu();
        }
    }
    tryInitGoogleSdk();
});

// Spracovanie odpovede z Google OAuth popup-u
function handleDriveAuthResponse(response) {
    if (response.error) {
        console.error('Drive auth error:', response);
        alert('Prihlásenie do Google Drive zlyhalo:\n' + (response.error_description || response.error));
        return;
    }
    driveAccessToken = response.access_token;
    const expiresAt = Date.now() + ((response.expires_in || 3600) * 1000);
    localStorage.setItem('easycena_drive_token', JSON.stringify({
        token: driveAccessToken,
        expiresAt: expiresAt
    }));
    // Načítame email cez userinfo endpoint
    fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: 'Bearer ' + driveAccessToken }
    })
    .then(r => r.json())
    .then(info => {
        driveUserEmail = info.email || null;
        if (driveUserEmail) {
            localStorage.setItem('easycena_drive_email', driveUserEmail);
        }
        aktualizujDriveUI();
        _poPrihlaseniSynchronizuj();
    })
    .catch(err => {
        console.warn('Drive userinfo fetch failed:', err);
        aktualizujDriveUI();
        _poPrihlaseniSynchronizuj();
    });
}

// Po prihlásení: pri prvom prihlásení v relácii pull-on-open. Ak už prebehol
// (opätovné prihlásenie po vypršaní počas práce), odoslať čakajúce zmeny —
// inak by ostali čakať až do ďalšej zmeny alebo otvorenia appky.
function _poPrihlaseniSynchronizuj() {
    const pullUzBezal = _pullOnOpenSpustenyRaz;
    if (typeof _skusPullOnOpen === 'function') _skusPullOnOpen();
    if (pullUzBezal && typeof _lokalCakaNaZalohu === 'function' && _lokalCakaNaZalohu()) _spustiAutoPush();
}

// Tlačidlo "Prihlásiť sa do Google Drive"
function driveLogin() {
    if (!driveTokenClient) {
        alert('Google SDK sa ešte nenačítalo. Skús znovu o pár sekúnd.');
        return;
    }
    // prompt:'consent' zaručí explicitný consent screen pri prvom prihlásení;
    // pri ďalších prihláseniach Google ho preskočí, ak povolenie ešte platí.
    driveTokenClient.requestAccessToken({ prompt: '' });
}

// Tlačidlo "Odhlásiť sa"
function driveLogout() {
    if (!confirm('Naozaj sa odhlásiť z Google Drive? Cloud zálohy budú deaktivované, kým sa znova neprihlásiš.')) return;
    if (driveAccessToken && typeof google !== 'undefined' && google.accounts && google.accounts.oauth2) {
        google.accounts.oauth2.revoke(driveAccessToken, () => { /* tichý revoke */ });
    }
    driveAccessToken = null;
    driveUserEmail = null;
    localStorage.removeItem('easycena_drive_token');
    localStorage.removeItem('easycena_drive_email');
    aktualizujDriveUI();
}

// Načíta uložený token z localStorage (ak je platný)
function nacitajUlozenyDriveToken() {
    try {
        const stored = JSON.parse(localStorage.getItem('easycena_drive_token') || 'null');
        if (stored && stored.expiresAt > Date.now()) {
            driveAccessToken = stored.token;
            driveUserEmail = localStorage.getItem('easycena_drive_email') || null;
        } else if (stored) {
            // Token expiroval — zmažeme len token. E-mail PONECHÁME ako signál,
            // že užívateľ používa Drive (→ zobrazí sa červený indikátor a ponuka
            // obnovy). E-mail sa maže len pri vedomom odhlásení (driveLogout).
            localStorage.removeItem('easycena_drive_token');
        }
    } catch (e) {
        console.warn('Drive token load failed:', e);
    }
}

// Aktualizuje UI v Nastaveniach podľa aktuálneho stavu prihlásenia
function aktualizujDriveUI() {
    const notLoggedIn = document.getElementById('drive-not-logged-in');
    const loggedIn   = document.getElementById('drive-logged-in');
    const emailSpan  = document.getElementById('drive-user-email');
    const accSub     = document.getElementById('drive-acc-sub');
    if (!notLoggedIn || !loggedIn) return;

    if (driveAccessToken) {
        notLoggedIn.style.display = 'none';
        loggedIn.style.display = 'block';
        if (emailSpan) emailSpan.textContent = driveUserEmail || '(prihlásený)';
        if (accSub) {
            accSub.textContent = driveUserEmail
                ? '✅ Prihlásený · ' + driveUserEmail
                : '✅ Prihlásený do Google Drive';
        }
        aktualizujDriveZalohaStatus();
        if (typeof aktualizujCloudStatus === 'function') aktualizujCloudStatus('ok');
    } else {
        notLoggedIn.style.display = 'block';
        loggedIn.style.display = 'none';
        if (accSub) accSub.textContent = 'Prihlás sa pre automatickú zálohu dát';
        if (typeof aktualizujCloudStatus === 'function') aktualizujCloudStatus('logged-out');
    }
}

// =====================================================
// CLOUD ZÁLOHA — UPLOAD JSON DO DRIVE PRIEČINKA
// =====================================================
// Testovacia verzia zálohuje do vlastného priečinka — nikdy nie do ostrého.
const DRIVE_FOLDER_NAME = JE_TESTOVACIA_VERZIA ? 'EasyCena_zalohy_TEST' : 'EasyCena_zalohy';
const DRIVE_API_BASE    = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

// Hlavný handler tlačidla "Zálohovať teraz"
async function driveZalohuj() {
    if (!driveAccessToken) {
        alert('Nie si prihlásený do Google Drive.');
        return;
    }
    // Kým beží automatická záloha (napr. hneď po otvorení appky), druhé
    // nahrávanie by videlo jej súbor ako "cudziu novšiu zálohu" a ukázalo
    // falošný konflikt so sebou samým.
    if (_autopushBezi) {
        if (typeof ukazToast === 'function') ukazToast('☁️ Záloha práve prebieha, chvíľu počkaj…', 'info');
        return;
    }
    _autopushBezi = true;
    const btn = document.getElementById('drive-backup-btn');
    const statusEl = document.getElementById('drive-backup-status');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Zálohujem…'; }
    if (statusEl) statusEl.textContent = 'Kontrolujem cloud…';
    aktualizujCloudStatus('pushing');

    // Pre prípad zlyhania: ak lokál pred pokusom nečakal na zálohu, vrátime
    // značku _sync späť (inak by zariadenie vyzeralo, že má neodoslané zmeny).
    let predoslaZnacka;
    let znackaPosunuta = false;
    let lokalCakalPred = false;
    try {
        lokalCakalPred = _maxModifiedAt((_nacitajMeta() || {}).modifiedAt) > _nacitajLastSync();

        // 0. Pull-pred-push — zmenil sa cloud od posledného sync-u? Ak áno,
        // otvor konflikt dialog namiesto slepého prepísania.
        const najnovsi = await _driveNajdiNajnovsiSubor();

        // Nie je čo zálohovať: najnovší súbor v Drive je ten, s ktorým sme
        // zosynchronizovaní, a lokálne nič nečaká → nevytvárame rovnaký súbor.
        const ls = _nacitajLastSyncSubor();
        if (najnovsi && ls && ls.id === najnovsi.id && !lokalCakalPred) {
            if (btn) { btn.disabled = false; btn.textContent = '📤 Zálohovať teraz'; }
            if (statusEl) statusEl.textContent = '✅ Všetko je už zálohované';
            aktualizujCloudStatus('ok');
            if (typeof ukazToast === 'function') ukazToast('☁️ Všetko je už zálohované', 'success');
            return;
        }

        let cloudMax = 0;
        if (najnovsi) {
            const cloudData = await _driveStiahniSubor(najnovsi.id);
            if (cloudData && cloudData._meta) {
                const cmp = _porovnajMeta(cloudData, najnovsi);
                cloudMax = cmp.cloudMax;
                if (cmp.cloudZmenaOdSync) {
                    if (btn) { btn.disabled = false; btn.textContent = '📤 Zálohovať teraz'; }
                    if (statusEl) statusEl.textContent = 'V Drive sú novšie zmeny — vyber akciu v dialógu';
                    aktualizujCloudStatus('pending');
                    _zobrazKonfliktDialog(cloudData, najnovsi);
                    return;
                }
                // Prvá synchronizácia: najprv bezstratovo zlúčiť, potom nahrať výsledok.
                if (cmp.prvaSynchronizacia) _tichoZlucSCloudom(cloudData, najnovsi);
            }
        }
        if (statusEl) statusEl.textContent = 'Prebieha upload do Google Drive…';

        // 1. Nájdi alebo vytvor priečinok EasyCena_zalohy
        const folderId = await _driveZistiPriecinokId();

        // 2. Značka _sync — nová záloha bude pre ostatné zariadenia rozpoznateľne novšia
        predoslaZnacka = _posunSyncZnacku(cloudMax);
        znackaPosunuta = true;

        // 3. Priprav JSON dáta z localStorage (existujúca funkcia)
        const dataJson = vytvorDataZalohy();

        // 4. Vytvor názov súboru s timestampom: easycena_zaloha_2026-04-28_20-42.json
        const ts = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const filename = `easycena_zaloha_${ts.getFullYear()}-${pad(ts.getMonth() + 1)}-${pad(ts.getDate())}_${pad(ts.getHours())}-${pad(ts.getMinutes())}.json`;

        // 5. Upload
        const localMaxPredPush = _maxModifiedAt((_nacitajMeta() || {}).modifiedAt);
        const nahrany = await _driveUploadJsonSubor(folderId, filename, dataJson);
        znackaPosunuta = false;

        // 6. Ulož timestamp poslednej zálohy, sync timestamp a identitu nahratého súboru
        const teraz = Date.now();
        localStorage.setItem('easycena_drive_last_backup', String(teraz));
        _ulozLastSync(localMaxPredPush);
        _ulozLastSyncSubor(nahrany);

        if (btn) { btn.disabled = false; btn.textContent = '📤 Zálohovať teraz'; }
        aktualizujDriveZalohaStatus();
        aktualizujCloudStatus('ok');
        if (statusEl) statusEl.textContent = '✅ Zálohované práve teraz';
        if (typeof ukazToast === 'function') ukazToast('☁️ Zálohované do Google Drive', 'success');
        // Auto-cleanup starých záloh (na pozadí, ignoruje failures)
        _driveVycistiStareZalohy();
    } catch (err) {
        console.error('Drive zaloha failed:', err);
        if (znackaPosunuta && !lokalCakalPred) _vratSyncZnacku(predoslaZnacka);
        if (btn) { btn.disabled = false; btn.textContent = '📤 Zálohovať teraz'; }
        if (statusEl) statusEl.textContent = '❌ Chyba: ' + (err.message || 'záloha zlyhala');
        aktualizujCloudStatus('error');
        // Pri 401 (token expiroval) ponúkneme znovuprihlásenie
        if (err && err.status === 401) {
            if (confirm('Prihlásenie do Google Drive vypršalo. Chceš sa znova prihlásiť?')) {
                driveLogin();
            }
        }
    } finally {
        _autopushBezi = false;
    }
}

// Aktualizuje status text pod tlačidlom "Zálohovať teraz" — "Posledná záloha: pred X min"
function aktualizujDriveZalohaStatus() {
    const statusEl = document.getElementById('drive-backup-status');
    if (!statusEl) return;
    const lastRaw = localStorage.getItem('easycena_drive_last_backup');
    if (!lastRaw) {
        statusEl.textContent = 'Posledná záloha: nikdy';
        return;
    }
    const last = parseInt(lastRaw, 10);
    if (isNaN(last)) {
        statusEl.textContent = 'Posledná záloha: neznáma';
        return;
    }
    const diff = Math.round((Date.now() - last) / 1000);
    let text;
    if (diff < 60)        text = `Posledná záloha: práve teraz`;
    else if (diff < 3600) text = `Posledná záloha: pred ${Math.round(diff / 60)} min`;
    else if (diff < 86400) text = `Posledná záloha: pred ${Math.round(diff / 3600)} h`;
    else {
        const dt = new Date(last);
        const pad = (n) => String(n).padStart(2, '0');
        text = `Posledná záloha: ${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${dt.getFullYear()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    }
    statusEl.textContent = text;
}

// Nájde priečinok "EasyCena_zalohy" alebo ho vytvorí. Vráti jeho ID.
async function _driveZistiPriecinokId() {
    // Najprv skús cached ID z localStorage (rýchlejšie)
    const cached = localStorage.getItem('easycena_drive_folder_id');
    if (cached) {
        // Overíme, že priečinok stále existuje (user ho mohol zmazať)
        try {
            const verResp = await fetch(`${DRIVE_API_BASE}/files/${cached}?fields=id,trashed`, {
                headers: { Authorization: 'Bearer ' + driveAccessToken }
            });
            if (verResp.ok) {
                const data = await verResp.json();
                if (!data.trashed) return cached;
            }
        } catch (e) { /* fall through */ }
        // Ak overenie zlyhalo, zmažeme cache a hľadáme znova
        localStorage.removeItem('easycena_drive_folder_id');
    }

    // 1. Hľadanie priečinka cez search query
    const q = `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive`;
    const searchResp = await fetch(searchUrl, {
        headers: { Authorization: 'Bearer ' + driveAccessToken }
    });
    if (!searchResp.ok) {
        const err = new Error(`Drive search failed (${searchResp.status})`);
        err.status = searchResp.status;
        throw err;
    }
    const searchData = await searchResp.json();
    if (searchData.files && searchData.files.length > 0) {
        const folderId = searchData.files[0].id;
        localStorage.setItem('easycena_drive_folder_id', folderId);
        return folderId;
    }

    // 2. Priečinok neexistuje — vytvor ho
    const createResp = await fetch(`${DRIVE_API_BASE}/files`, {
        method: 'POST',
        headers: {
            Authorization: 'Bearer ' + driveAccessToken,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            name: DRIVE_FOLDER_NAME,
            mimeType: 'application/vnd.google-apps.folder'
        })
    });
    if (!createResp.ok) {
        const err = new Error(`Drive folder create failed (${createResp.status})`);
        err.status = createResp.status;
        throw err;
    }
    const created = await createResp.json();
    localStorage.setItem('easycena_drive_folder_id', created.id);
    return created.id;
}

// Multipart upload JSON súboru do daného priečinka
async function _driveUploadJsonSubor(folderId, filename, dataJson) {
    const boundary = '-------easycena' + Math.random().toString(36).slice(2);
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelim = `\r\n--${boundary}--`;

    // Device label do popisu Drive súboru — zobrazí sa v zozname záloh bez sťahovania
    const deviceLabel = (typeof nacitajDeviceLabel === 'function') ? nacitajDeviceLabel() : '';
    const metadata = {
        name: filename,
        parents: [folderId],
        mimeType: 'application/json',
        description: deviceLabel ? ('EasyCena záloha · ' + deviceLabel) : 'EasyCena záloha'
    };

    const body =
        delimiter +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        delimiter +
        'Content-Type: application/json\r\n\r\n' +
        dataJson +
        closeDelim;

    // createdTime = čas vytvorenia podľa hodín Googlu — slúži na rozpoznanie,
    // či je súbor v Drive novší než ten, s ktorým sme naposledy synchronizovali.
    const resp = await fetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,createdTime`, {
        method: 'POST',
        headers: {
            Authorization: 'Bearer ' + driveAccessToken,
            'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: body
    });
    if (!resp.ok) {
        const txt = await resp.text().catch(() => '');
        const err = new Error(`Drive upload failed (${resp.status}): ${txt.slice(0, 200)}`);
        err.status = resp.status;
        throw err;
    }
    return await resp.json();
}

// Vykreslenie pri štarte aplikácie
document.addEventListener('DOMContentLoaded', vykresliZoznamZnaciek);

// =====================================================
// TOAST NOTIFIKÁCIE
// =====================================================
// ukazToast('Text', 'success' | 'error' | 'info', durationMs)
function ukazToast(text, typ = 'info', durationMs = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast ' + typ;
    toast.textContent = text;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('fading');
        setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 320);
    }, durationMs);
}

// =====================================================
// DEVICE LABEL — názov tohto zariadenia v Nastaveniach
// =====================================================
function nacitajDeviceLabel() {
    return localStorage.getItem('easycena_device_label') || '';
}
function ulozDeviceLabel(label) {
    const trimmed = String(label || '').trim().slice(0, 40);
    if (trimmed) localStorage.setItem('easycena_device_label', trimmed);
    else        localStorage.removeItem('easycena_device_label');
}
document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('device-label-input');
    if (!input) return;
    input.value = nacitajDeviceLabel();
    input.addEventListener('change', () => ulozDeviceLabel(input.value));
    input.addEventListener('blur',   () => ulozDeviceLabel(input.value));
});

// =====================================================
// SYNC META — modifiedAt timestampy pre katalog/profil/archiv
// =====================================================
// easycena_meta = {
//   modifiedAt: { katalog: ms, profil: ms, archiv: ms, znacky: ms, _sync: ms },
//   deviceLabel: '...'   // duplikát z easycena_device_label, pre zálohu
// }
// _sync nie je typ dát: je to poradová značka poslednej nahratej zálohy.
// Vďaka nej je každá nová záloha pre ostatné zariadenia rozpoznateľne
// novšia (aj staré verzie appky, lebo berú maximum zo všetkých hodnôt).
function _nacitajMeta() {
    try {
        return JSON.parse(localStorage.getItem('easycena_meta')) || { modifiedAt: {} };
    } catch (e) {
        return { modifiedAt: {} };
    }
}
function _ulozMeta(meta) {
    localStorage.setItem('easycena_meta', JSON.stringify(meta));
}
// Označí, že daný typ dát bol zmenený teraz. typ: 'katalog' | 'profil' | 'archiv' | 'znacky'
// 'znacky' (K7) len naplánuje zálohu: synchronizácia značky medzi zariadeniami
// neprenáša a zlúčenie (_zlucData) túto značku času do výsledku neprenesie.
function oznacZmeneny(typ) {
    const meta = _nacitajMeta();
    if (!meta.modifiedAt) meta.modifiedAt = {};
    // Značka zmeny musí byť vždy väčšia než posledná synchronizácia — aj keď
    // hodiny tohto zariadenia meškajú. Inak by sa zmena netvárila ako zmena
    // a pri ďalšom otvorení by ju tiché stiahnutie z Drive prepísalo.
    meta.modifiedAt[typ] = Math.max(Date.now(), _nacitajLastSync() + 1, _maxModifiedAt(meta.modifiedAt) + 1);
    _ulozMeta(meta);
    // Auto-push: ak je užívateľ prihlásený do Drive, naplánuj synchronizáciu
    if (typeof _naplanujAutoPush === 'function') _naplanujAutoPush();
}

// =====================================================
// CLOUD STATUS INDIKÁTOR (hero rohu vedľa autosave-status)
// =====================================================
// Stavy: 'ok' | 'pending' | 'pushing' | 'pulling' | 'error' | 'expired' | 'logged-out'
function aktualizujCloudStatus(stav) {
    const el = document.getElementById('cloud-status');
    if (!el) return;
    // Fajka "synchronizované" len vtedy, keď naozaj nič nečaká na zálohu.
    if (stav === 'ok' && typeof _lokalCakaNaZalohu === 'function' && _lokalCakaNaZalohu()) stav = 'pending';
    el.classList.remove('ok', 'pending', 'busy', 'error', 'expired', 'logged-out');
    if (stav === 'expired') {
        el.textContent = '🔒 Nesync.';
        el.title = 'Prihlásenie do Google Drive vypršalo — zálohy sa NEsynchronizujú. Klikni pre obnovu.';
        el.classList.add('expired');
    } else if (stav === 'pushing') {
        el.textContent = '☁️ ↑';
        el.title = 'Synchronizujem do Drive…';
        el.classList.add('busy');
    } else if (stav === 'pulling') {
        el.textContent = '☁️ ↓';
        el.title = 'Sťahujem novšie zmeny z Drive…';
        el.classList.add('busy');
    } else if (stav === 'pending') {
        el.textContent = '☁️ ⏳';
        el.title = 'Zmeny čakajú na zálohu do Drive. Klikni pre Nastavenia.';
        el.classList.add('pending');
    } else if (stav === 'error') {
        el.textContent = '☁️ ⚠️';
        el.title = 'Chyba synchronizácie. Klikni pre Nastavenia.';
        el.classList.add('error');
    } else if (stav === 'ok') {
        el.textContent = '☁️ ✓';
        const lastBackup = localStorage.getItem('easycena_drive_last_backup');
        if (lastBackup) {
            const dt = new Date(parseInt(lastBackup, 10));
            const pad = n => String(n).padStart(2, '0');
            el.title = `Synchronizované — naposledy ${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}. ${pad(dt.getHours())}:${pad(dt.getMinutes())}. Klikni pre Nastavenia.`;
        } else {
            el.title = 'Synchronizované s Drive. Klikni pre Nastavenia.';
        }
        el.classList.add('ok');
    } else {
        el.textContent = '';
        el.classList.add('logged-out');
    }
}

// =====================================================
// VÝSTRAHA: vypršané Drive prihlásenie (modál pri štarte)
// =====================================================
// Výrazné, neprehliadnuteľné upozornenie cez celú obrazovku. Zobrazí sa
// len Drive používateľom, ktorým prihlásenie vypršalo. Raz za session
// (po "Neskôr" sa nevracia, kým appku nezavrieš a neotvoríš znova).
let _driveExpiredVystrahaZobrazena = false;
function zobrazDriveExpiredVystrahu() {
    if (_driveExpiredVystrahaZobrazena) return;
    if (document.getElementById('drive-expired-overlay')) return;
    _driveExpiredVystrahaZobrazena = true;

    const overlay = document.createElement('div');
    overlay.className = 'sync-dialog-overlay';
    overlay.id = 'drive-expired-overlay';
    overlay.innerHTML = `
        <div class="sync-dialog" style="border: 2px solid var(--danger-btn-bg-color);">
            <h3 style="color: var(--danger-btn-bg-color);">⚠️ Cloud záloha je odpojená</h3>
            <div class="sync-meta">
                Prihlásenie do <strong>Google Drive</strong> vypršalo, takže
                <strong>zálohy sa teraz nesynchronizujú</strong>. Ak si na inom
                zariadení medzitým niečo zmenil, zmeny sa nestiahnu, kým sa
                znova neprihlásiš.
            </div>
            <button type="button" class="sync-option recommended" id="drive-exp-prihlasit">
                <div class="sync-option-title">🔒 Prihlásiť sa do Google Drive</div>
                <div class="sync-option-desc">Obnoví prihlásenie a stiahne najnovšiu zálohu.</div>
            </button>
            <button type="button" class="sync-cancel" id="drive-exp-neskor">Neskôr (pripomenie sa pri ďalšom otvorení)</button>
        </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('drive-exp-prihlasit').addEventListener('click', () => {
        _zatvorModal(overlay);
        if (typeof driveLogin === 'function') driveLogin();
    });
    document.getElementById('drive-exp-neskor').addEventListener('click', () => {
        _zatvorModal(overlay);
    });
}

// =====================================================
// A1: DRŽANIE DRIVE PRIHLÁSENIA NAŽIVE POČAS PRÁCE
// =====================================================
// Pri interakcii užívateľa (klik) ticho predĺži token, KÝM EŠTE PLATÍ.
// Keď už úplne vypršal, zámerne nerobí nič (nečakané Google okná = zlé
// UX) — vtedy nastúpi červený indikátor 'expired' a obnova na 1 klik.
let _poslednaKontrolaTokenu = 0;
function _obnovDriveTokenAkTreba() {
    if (!driveTokenClient) return;
    if (!localStorage.getItem('easycena_drive_email')) return; // nie je Drive používateľ
    const teraz = Date.now();
    if (teraz - _poslednaKontrolaTokenu < 60000) return; // kontrola max 1×/min
    _poslednaKontrolaTokenu = teraz;
    let expiresAt = 0;
    try {
        const stored = JSON.parse(localStorage.getItem('easycena_drive_token') || 'null');
        if (stored) expiresAt = stored.expiresAt || 0;
    } catch (e) {}
    // Predĺž len ak token EŠTE platí, ale vyprší o menej než 10 minút.
    if (driveAccessToken && expiresAt > teraz && (expiresAt - teraz) < 10 * 60 * 1000) {
        try { driveTokenClient.requestAccessToken({ prompt: '' }); } catch (e) {}
    }
}
document.addEventListener('click', _obnovDriveTokenAkTreba, true);

// Klik na cloud status → otvor Nastavenia + Cloud accordion
document.addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById('cloud-status');
    if (!el) return;
    el.addEventListener('click', () => {
        // Ak prihlásenie vypršalo, klik ho rovno obnoví (z user gesture →
        // pri aktívnej Google session väčšinou bez zadávania hesla).
        if (el.classList.contains('expired')) {
            if (typeof driveLogin === 'function') driveLogin();
            return;
        }
        const navItems = document.querySelectorAll('.bottom-nav .nav-item');
        const settingsTab = navItems[navItems.length - 1];
        if (settingsTab) settingsTab.click();
        // Otvor Cloud accordion (6. položka — má id drive-acc-sub)
        setTimeout(() => {
            const cloudAcc = document.getElementById('drive-acc-sub')
                ? document.getElementById('drive-acc-sub').closest('.acc-item')
                : null;
            if (cloudAcc && !cloudAcc.classList.contains('open')) {
                document.querySelectorAll('.acc-item[data-acc]').forEach(i => i.classList.remove('open'));
                cloudAcc.classList.add('open');
                cloudAcc.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 200);
    });
});

// =====================================================
// SMART RELOAD — re-render UI bez full reloadu po pull/merge
// =====================================================
// Volá sa po _aplikujZalohu() namiesto location.reload(). Zachová
// rozrobenú ponuku, scroll, otvorené tabs.
function _aktualizujUiPoSync() {
    try {
        // Rozrobená úprava položky katalógu sa viaže na objekt zo starého poľa.
        // Po výmene poľa by už nesedela, preto ju zrušíme a oznámime.
        const upravaEl = document.getElementById('katalog-uprava-id');
        if (upravaEl && upravaEl.value !== '') {
            document.getElementById('zrusit-upravu-btn').click();
            if (typeof ukazToast === 'function') ukazToast('Katalóg sa aktualizoval z Drive – rozrobená úprava položky bola zrušená.', 'info', 5000);
        }
        katalog = JSON.parse(localStorage.getItem('easycena_katalog')) || [];
        archiv  = JSON.parse(localStorage.getItem('easycena_archiv'))  || [];
        if (typeof nacitajProfil === 'function')        nacitajProfil();
        if (typeof vykresliKatalog === 'function')      vykresliKatalog();
        if (typeof vykresliArchiv === 'function')       vykresliArchiv();
        if (typeof vykresliZoznamZnaciek === 'function') vykresliZoznamZnaciek();
        if (typeof prepocitajSumy === 'function')       prepocitajSumy();
    } catch (e) {
        console.error('UI refresh after sync failed:', e);
        // Fallback na full reload ak refresh zlyhá
        location.reload();
    }
}

// =====================================================
// MANUÁLNA OBNOVA ZO DRIVE (Commit 3.2)
// =====================================================

// Otvorí modal so zoznamom záloh z Drive priečinka EasyCena_zalohy.
// Klik na záznam → confirm → stiahnutie + aplikácia + reload.
async function driveZobrazZoznamZaloh() {
    if (!driveAccessToken) {
        if (typeof ukazToast === 'function') ukazToast('Nie si prihlásený do Google Drive.', 'error');
        return;
    }

    // 1. Otvor modal s loading stavom
    const overlay = _vytvorModalRamec('📥 Obnoviť zo zálohy', 'Načítavam zoznam záloh z Google Drive…');

    try {
        // 2. Nájdi priečinok (use existing helper)
        const folderId = await _driveZistiPriecinokId();

        // 3. Listing — zoradené najnovšie hore
        const q = `'${folderId}' in parents and trashed=false and mimeType='application/json'`;
        const fields = 'files(id,name,modifiedTime,description,size)';
        const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(fields)}&orderBy=modifiedTime desc&pageSize=300`;
        const resp = await fetch(url, {
            headers: { Authorization: 'Bearer ' + driveAccessToken }
        });
        if (!resp.ok) {
            const err = new Error(`Drive listing failed (${resp.status})`);
            err.status = resp.status;
            throw err;
        }
        const data = await resp.json();
        const subory = data.files || [];

        // 4. Render zoznamu
        _renderZoznamZaloh(overlay, subory);

    } catch (err) {
        console.error('Drive zoznam záloh failed:', err);
        const body = overlay.querySelector('.sync-dialog-body');
        if (body) body.textContent = '❌ Chyba: ' + (err.message || 'načítanie zlyhalo');
        if (err && err.status === 401) {
            if (confirm('Prihlásenie do Google Drive vypršalo. Chceš sa znova prihlásiť?')) {
                _zatvorModal(overlay);
                driveLogin();
            }
        }
    }
}

// Vytvorí prázdny modal s nadpisom a body textom. Vráti overlay element.
function _vytvorModalRamec(nadpis, bodyText) {
    const overlay = document.createElement('div');
    overlay.className = 'sync-dialog-overlay';
    overlay.innerHTML = `
        <div class="sync-dialog">
            <h3>${nadpis}</h3>
            <div class="sync-dialog-body">${bodyText || ''}</div>
            <button type="button" class="sync-cancel">Zrušiť</button>
        </div>
    `;
    overlay.querySelector('.sync-cancel').addEventListener('click', () => _zatvorModal(overlay));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) _zatvorModal(overlay); });
    document.body.appendChild(overlay);
    return overlay;
}

function _zatvorModal(overlay) {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
}

// Vyrenderuje zoznam súborov ako klikateľné kartičky.
function _renderZoznamZaloh(overlay, subory) {
    const body = overlay.querySelector('.sync-dialog-body');
    if (!body) return;

    if (subory.length === 0) {
        body.innerHTML = '<div class="sync-meta">V Drive priečinku <strong>' + DRIVE_FOLDER_NAME + '</strong> zatiaľ nie je žiadna záloha.</div>';
        return;
    }

    let html = '<div class="sync-meta">Vyber zálohu, ktorú chceš obnoviť. Aktuálne dáta sa <strong>prepíšu</strong>.</div>';
    html += '<div class="backup-list">';
    subory.forEach((s, idx) => {
        const dt = new Date(s.modifiedTime);
        const pad = (n) => String(n).padStart(2, '0');
        const formatDate = `${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${dt.getFullYear()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
        // description = "EasyCena záloha · <deviceLabel>" — vypreparujeme deviceLabel
        let deviceLabel = '';
        if (s.description && s.description.includes('·')) {
            deviceLabel = s.description.split('·').slice(1).join('·').trim();
        }
        const sizeKB = s.size ? Math.round(parseInt(s.size, 10) / 1024) : null;
        const metaParts = [formatDate];
        // BEZPEČNOSŤ: názov zariadenia pochádza z popisu súboru v Drive — escapovať.
        if (deviceLabel) metaParts.push('📍 ' + _escapeHtml(deviceLabel));
        if (sizeKB) metaParts.push(sizeKB + ' KB');

        html += `
            <div class="backup-item" data-file-id="${_escapeHtml(s.id)}" data-file-name="${_escapeHtml(s.name)}">
                <div>
                    <div class="backup-item-name">${_escapeHtml(s.name)}</div>
                    <div class="backup-item-meta">${metaParts.join(' · ')}</div>
                </div>
                <div style="color: var(--accent-color); font-size: 18px;">›</div>
            </div>
        `;
    });
    html += '</div>';
    body.innerHTML = html;

    // Klik handler
    body.querySelectorAll('.backup-item').forEach(item => {
        item.addEventListener('click', async () => {
            const fileId = item.dataset.fileId;
            const fileName = item.dataset.fileName;
            await _stiahniAObnovZoDrive(overlay, fileId, fileName);
        });
    });
}

// =====================================================
// SILENT RE-AUTH + PULL ON OPEN + AUTO-PUSH (Commit 3.3)
// =====================================================

let _pullOnOpenSpustenyRaz = false;

// Helper: max timestamp z _meta.modifiedAt objektu
function _maxModifiedAt(modifiedAt) {
    if (!modifiedAt) return 0;
    const vals = Object.values(modifiedAt).filter(v => typeof v === 'number');
    return vals.length ? Math.max(...vals) : 0;
}

// lastSync = kedy som ja naposledy plne synchronizoval s cloudom.
// Slúži ako referenčný bod pre detekciu konfliktu: aké zmeny prišli
// na niektorej strane OD POSLEDNÉHO SYNC-u.
function _nacitajLastSync() {
    const v = localStorage.getItem('easycena_last_sync_ms');
    return v ? parseInt(v, 10) || 0 : 0;
}
function _ulozLastSync(ms) {
    localStorage.setItem('easycena_last_sync_ms', String(ms || 0));
}

// Identita súboru v Drive, s ktorým sa toto zariadenie naposledy zosynchronizovalo
// (nahralo ho alebo stiahlo): { id, t: createdTime v ms podľa Googlu, f: id priečinka }.
// Samotné porovnanie časov nestačí: po vyriešení konfliktu na inom zariadení
// nemusí mať nová záloha vyššie maximum značiek, než je tu lastSync (SYNC-1).
// Vráti null, ak záznam chýba, je poškodený alebo patrí inému priečinku/účtu.
function _nacitajLastSyncSubor() {
    try {
        const z = JSON.parse(localStorage.getItem('easycena_last_sync_file'));
        if (!z || !z.id) return null;
        if (z.f !== localStorage.getItem('easycena_drive_folder_id')) return null;
        return z;
    } catch (e) {
        return null;
    }
}
function _ulozLastSyncSubor(subor) {
    if (!subor || !subor.id) return;
    try {
        localStorage.setItem('easycena_last_sync_file', JSON.stringify({
            id: subor.id,
            t: Date.parse(subor.createdTime || '') || 0,
            f: localStorage.getItem('easycena_drive_folder_id')
        }));
    } catch (e) {
        console.warn('Uloženie identity synchronizovaného súboru zlyhalo:', e);
    }
}

// Pred nahratím zálohy posunie pomocnú značku _sync nad všetko, čo poznáme
// (lokálne zmeny, poslednú synchronizáciu aj najnovšiu zálohu v cloude).
// Časy jednotlivých typov sa nemenia, takže pravidlá zlučovania ostávajú presné.
// Vráti predošlú hodnotu (na vrátenie, ak nahratie zlyhá). Pri plnom úložisku
// pokračuje bez značky — zálohu do Drive to nezablokuje.
function _posunSyncZnacku(cloudMax) {
    const meta = _nacitajMeta();
    if (!meta.modifiedAt) meta.modifiedAt = {};
    const predosla = meta.modifiedAt._sync;
    meta.modifiedAt._sync = Math.max(Date.now(), _nacitajLastSync() + 1, (cloudMax || 0) + 1, _maxModifiedAt(meta.modifiedAt) + 1);
    try { _ulozMeta(meta); } catch (e) { console.warn('Značku _sync sa nepodarilo uložiť:', e); }
    return predosla;
}
// Bezstratové zlúčenie lokálu s cloudom bez dialógu — pre prvú synchronizáciu
// zariadenia (nemá zapamätanú identitu). Ponuky aj položky z oboch strán ostanú
// (rovnaké ako odporúčaná voľba "Spojiť oboje"). Výsledok ostane označený ako
// čakajúci na zálohu (značka _sync > cloudMax = lastSync) a odošle sa.
function _tichoZlucSCloudom(cloudData, cloudSubor) {
    const cloudMax = _maxModifiedAt(cloudData && cloudData._meta && cloudData._meta.modifiedAt);
    _aplikujZalohu(_zlucData(cloudData));
    _posunSyncZnacku(cloudMax);
    _ulozLastSync(cloudMax);
    _ulozLastSyncSubor(cloudSubor);
    _aktualizujUiPoSync();
}
// Je najnovšia záloha v Drive podľa značiek ponúk a katalógu staršia než dáta
// v tomto zariadení? (Profil zámerne nie — tam by rozdielne hodiny zariadení
// mohli uprednostniť staršiu verziu.)
function _cloudStarsiPodlaDat(cloudData) {
    const l = (_nacitajMeta() || {}).modifiedAt || {};
    const c = (cloudData && cloudData._meta && cloudData._meta.modifiedAt) || {};
    return Math.max(c.archiv || 0, c.katalog || 0) < Math.max(l.archiv || 0, l.katalog || 0);
}

// Pred prvým čistým stiahnutím po aktualizácii appky odložiť lokálny archív
// a katalóg (len raz, len lokálne). Poistka pre ponuky, ktoré stará verzia
// nechala len na jednom zariadení — dajú sa potom ručne dohľadať.
function _ulozPoistnuKopiuPredPrvouSync() {
    try {
        if (localStorage.getItem('easycena_pred_prvou_sync')) return;
        localStorage.setItem('easycena_pred_prvou_sync', JSON.stringify({
            cas: Date.now(),
            archiv: archiv,
            katalog: katalog
        }));
    } catch (e) {
        console.warn('Poistnú kópiu pred prvou synchronizáciou sa nepodarilo uložiť:', e);
    }
}

function _vratSyncZnacku(predosla) {
    try {
        const meta = _nacitajMeta();
        if (!meta.modifiedAt) return;
        if (predosla === undefined) delete meta.modifiedAt._sync;
        else meta.modifiedAt._sync = predosla;
        _ulozMeta(meta);
    } catch (e) { /* bez značky sa správanie len vráti k pôvodnému */ }
}

// Porovnanie cloud vs lokálne meta voči lastSync timestampu.
//   cloudZmenaOdSync = cloud má novšie zmeny než som naposledy synchronizoval
//   localZmenaOdSync = lokál má novšie zmeny než som naposledy synchronizoval
//   oboje true       = konflikt (každá strana sa zmenila od sync-u)
//   len cloud true   = sync zaostal, treba pull-nuť cloud
//   len local true   = treba push-nuť do cloudu
//   ani jedno        = nič netreba
// Bez lastSync (po inštalácii / clear cache, lastSync=0) sa porovnáva
// voči "od počiatku" — čokoľvek > 0 je zmena.
// cloudSubor (záznam súboru z Drive) pridáva porovnanie podľa identity:
//   - iný a podľa hodín Googlu NESKÔR vytvorený súbor než ten, s ktorým sme
//     naposledy synchronizovali = cloud sa zmenil (aj keď značky nie sú vyššie);
//   - starší súbor (napr. po ručnom zmazaní najnovšieho) zmenu nespustí;
//   - zariadenie, ktoré si identitu ešte nikdy nezapamätalo (prvá synchronizácia
//     po aktualizácii appky, iný účet, staré dáta bez značiek), dostane
//     prvaSynchronizacia = true: volajúci vtedy NEprepíše lokál cloudom naslepo,
//     ale bezstratovo zlúči (pozri _tichoZlucSCloudom). Dialóg len ak sa podľa
//     značiek zmenili obe strany.
function _porovnajMeta(cloudData, cloudSubor) {
    const localMA = (_nacitajMeta() || {}).modifiedAt || {};
    const cloudMA = (cloudData && cloudData._meta && cloudData._meta.modifiedAt) || {};
    const localMax = _maxModifiedAt(localMA);
    const cloudMax = _maxModifiedAt(cloudMA);
    const lastSync = _nacitajLastSync();
    let cloudZmena = cloudMax > lastSync;
    let prvaSynchronizacia = false;
    if (cloudSubor && cloudSubor.id) {
        const ls = _nacitajLastSyncSubor();
        if (!ls) {
            prvaSynchronizacia = true;
        } else if (!cloudZmena && ls.id !== cloudSubor.id) {
            const ct = Date.parse(cloudSubor.createdTime || '') || 0;
            if (!ls.t || !ct || ct > ls.t) cloudZmena = true;
        }
    }
    return {
        cloudZmenaOdSync: cloudZmena,
        prvaSynchronizacia: prvaSynchronizacia,
        localZmenaOdSync: localMax > lastSync,
        localMax: localMax,
        cloudMax: cloudMax,
        lastSync: lastSync
    };
}

// Pri prvom otvorení appky (a po prihlásení) porovná lokál s najnovšou
// zálohou v Drive:
//   - zmenil sa len cloud → ticho stiahne (toast + prekreslenie),
//   - zmenili sa obe strany → dialóg o konflikte,
//   - zmenil sa len lokál (napr. appka sa zavrela skôr, než prebehla záloha)
//     → hneď odošle cez _spustiAutoPush (s kontrolou cloudu),
//   - nič → hotovo.
async function _skusPullOnOpen() {
    if (_pullOnOpenSpustenyRaz) return;
    _pullOnOpenSpustenyRaz = true;
    if (!driveAccessToken) return;

    try {
        aktualizujCloudStatus('pulling');
        const najnovsi = await _driveNajdiNajnovsiSubor();
        if (!najnovsi) {
            // Drive je prázdny: ak sú tu dáta, prvá záloha sa vytvorí hneď.
            if (_lokalCakaNaZalohu() || katalog.length || archiv.length) _spustiAutoPush(true);
            else aktualizujCloudStatus('ok');
            return;
        }

        // Najnovší súbor je ten, s ktorým sme zosynchronizovaní → cloud sa
        // nezmenil; netreba ho sťahovať (šetrí dáta pri každom otvorení).
        const ls = _nacitajLastSyncSubor();
        if (ls && ls.id === najnovsi.id) {
            if (_lokalCakaNaZalohu()) _spustiAutoPush();
            else aktualizujCloudStatus('ok');
            return;
        }

        const cloudData = await _driveStiahniSubor(najnovsi.id);
        if (!cloudData || !cloudData._meta) {
            if (_lokalCakaNaZalohu()) _spustiAutoPush();
            else aktualizujCloudStatus('ok');
            return;
        }

        const cmp = _porovnajMeta(cloudData, najnovsi);

        if (cmp.cloudZmenaOdSync && cmp.localZmenaOdSync) {
            // KONFLIKT — obe strany sa zmenili od posledného sync-u.
            aktualizujCloudStatus('pending');
            _zobrazKonfliktDialog(cloudData, najnovsi);
        } else if (cmp.prvaSynchronizacia && (
                cmp.localZmenaOdSync ||
                (cmp.lastSync === 0 && (katalog.length || archiv.length)) ||
                _cloudStarsiPodlaDat(cloudData))) {
            // Prvá synchronizácia tohto zariadenia a:
            //  - má vlastné neodoslané zmeny, alebo
            //  - staré dáta bez značiek, ktoré nikdy neboli v tomto Drive, alebo
            //  - najnovšia záloha v Drive je podľa značiek ponúk/katalógu STARŠIA
            //    než dáta tu (napr. najnovšiu niekto v Drive zmazal).
            // Bezstratovo zlúčiť a výsledok odoslať — nič sa neprepíše naslepo
            // a nevznikne dialóg, v ktorom by sa dalo omylom zvoliť "Stiahnuť".
            _tichoZlucSCloudom(cloudData, najnovsi);
            ukazToast('☁️ Zosúladené so zálohou v Drive', 'info', 3000);
            _spustiAutoPush();
        } else if (cmp.cloudZmenaOdSync || cmp.prvaSynchronizacia) {
            // Cloud sa zmenil (alebo prvá synchronizácia bez vlastných zmien),
            // lokál nie → čisté stiahnutie: rešpektuje zmazania aj profil z
            // iných zariadení a nič zbytočne nenahráva.
            if (cmp.prvaSynchronizacia) _ulozPoistnuKopiuPredPrvouSync();
            // Poistka súpisu: súpis prác, ktorý v zálohe z iného zariadenia chýba
            // (napr. ho zahodila staršia verzia appky), sa v tomto zariadení
            // nezahodí (archivLogika.js). Bez doplnenia ostáva všetko ako doteraz.
            const doplnenie = doplnSupisyZLokalu(cloudData.archiv, archiv);
            _aplikujZalohu(doplnenie.doplnene > 0 ? Object.assign({}, cloudData, { archiv: doplnenie.archiv }) : cloudData);
            _ulozLastSync(cmp.cloudMax);
            _ulozLastSyncSubor(najnovsi);
            // Doplnený súpis sa musí dostať aj do Drive — ostane ako čakajúca zmena.
            if (doplnenie.doplnene > 0) oznacZmeneny('archiv');
            const odKoho = (cloudData._meta.deviceLabel) ? ('zo zariadenia ' + cloudData._meta.deviceLabel) : 'z cloudu';
            // Smart reload: re-render UI bez stratiti rozrobenej ponuky/scrollu
            _aktualizujUiPoSync();
            ukazToast('☁️ Stiahnuté novšie zmeny ' + odKoho, 'info', 3000);
            if (doplnenie.doplnene > 0) ukazToast(_textZachovanySupis(doplnenie.doplnene), 'info', 6000);
            aktualizujCloudStatus(doplnenie.doplnene > 0 ? 'pending' : 'ok');
        } else if (cmp.localZmenaOdSync) {
            // Zmenil sa len lokál — odoslať hneď, nečakať na ďalšiu zmenu.
            _spustiAutoPush();
        } else {
            aktualizujCloudStatus('ok');
        }
    } catch (err) {
        console.warn('Pull on open failed:', err);
        aktualizujCloudStatus('error');
    }
}

// Hlásenie poistky súpisu (čisté stiahnutie aj „Stiahnuť cloud verziu“).
function _textZachovanySupis(pocet) {
    return 'Súpis prác pri ' + pocet + (pocet === 1 ? ' ponuke' : ' ponukách') +
        ' ostal zachovaný; v zálohe z iného zariadenia chýbal.';
}

// Vráti metadata najnovšieho JSON súboru v priečinku EasyCena_zalohy, alebo null.
async function _driveNajdiNajnovsiSubor() {
    const folderId = await _driveZistiPriecinokId();
    const q = `'${folderId}' in parents and trashed=false and mimeType='application/json'`;
    // Poradie podľa času vytvorenia: zálohy sa nikdy neprepisujú, takže je to
    // poradie nahratí; ručná úprava/premenovanie staršieho súboru v Drive
    // (mení modifiedTime) ho tak nevydá za najnovší.
    const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime,createdTime)&orderBy=createdTime desc&pageSize=1`;
    const resp = await fetch(url, { headers: { Authorization: 'Bearer ' + driveAccessToken } });
    if (!resp.ok) {
        const err = new Error(`Drive search failed (${resp.status})`); err.status = resp.status; throw err;
    }
    const data = await resp.json();
    return (data.files && data.files.length > 0) ? data.files[0] : null;
}

// Stiahne JSON obsah daného súboru a vráti parsed objekt.
async function _driveStiahniSubor(fileId) {
    const resp = await fetch(`${DRIVE_API_BASE}/files/${fileId}?alt=media`, {
        headers: { Authorization: 'Bearer ' + driveAccessToken }
    });
    if (!resp.ok) {
        const err = new Error(`Drive download failed (${resp.status})`); err.status = resp.status; throw err;
    }
    return await resp.json();
}

// Auto-cleanup starých záloh v Drive priečinku — volá sa po každom úspešnom push.
// POZOR: mazanie cez Drive API je TRVALÉ (súbory nejdú do koša).
// Zmaže súbor len vtedy, keď je ZÁROVEŇ za hranicou počtu (keepCount najnovších
// ostáva vždy) A starší než ZALOHY_MIN_VEK_MS. História tak pokrýva aspoň
// posledné 2 dni bez ohľadu na to, koľko záloh medzitým vzniklo (predtým len
// 20 súborov — pri častom zálohovaní menej než deň).
// Failsafe: pri chybe len zaloguje a tiché vráti — nikdy nezhodí push flow.
const ZALOHY_PONECHAT_MIN = 100;
const ZALOHY_MIN_VEK_MS = 2 * 24 * 60 * 60 * 1000;
async function _driveVycistiStareZalohy(keepCount = ZALOHY_PONECHAT_MIN) {
    if (!driveAccessToken) return;
    try {
        const folderId = await _driveZistiPriecinokId();
        const q = `'${folderId}' in parents and trashed=false and mimeType='application/json'`;
        const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc&pageSize=1000`;
        const resp = await fetch(url, { headers: { Authorization: 'Bearer ' + driveAccessToken } });
        if (!resp.ok) return;
        const data = await resp.json();
        const files = data.files || [];
        if (files.length <= keepCount) return;
        // Vek sa meria voči najnovšej zálohe v tom istom zozname — oboje sú
        // časy Googlu, takže zle nastavené hodiny zariadenia nič nezmažú.
        const najnovsiCas = Date.parse(files[0].modifiedTime || '');
        if (!najnovsiCas) return;
        const hranica = najnovsiCas - ZALOHY_MIN_VEK_MS;
        const naMazanie = files.slice(keepCount).filter(f => {
            const t = Date.parse(f.modifiedTime || '');
            return t && t < hranica;
        });
        if (naMazanie.length === 0) return;
        // Mažeme paralelne, ale ignorujeme zlyhania jednotlivých súborov
        await Promise.allSettled(naMazanie.map(f =>
            fetch(`${DRIVE_API_BASE}/files/${f.id}`, {
                method: 'DELETE',
                headers: { Authorization: 'Bearer ' + driveAccessToken }
            })
        ));
        console.log(`Drive cleanup: zmazaných ${naMazanie.length} starých záloh, ponechaných ${files.length - naMazanie.length}.`);
    } catch (err) {
        console.warn('Drive cleanup failed (ignorované):', err);
    }
}

// === AUTO-PUSH ===
// Tieto hodnoty sú zladené s 1-používateľským workflow:
// po normálnej práci (uloženie ponuky / pridanie položky) sa záloha
// vytvorí až keď je 10 minút ticho — predíde sa zbytočným uploadom
// pri viacerých rýchlych zmenách za sebou. Max-wait 1h chráni pred
// uviaznutím pri nepretržitej činnosti. Pre okamžitú zálohu je manuálne
// tlačidlo "Zálohovať teraz" v Nastaveniach.
const AUTOPUSH_DEBOUNCE_MS = 10 * 60 * 1000;  // 10 min ticha = upload
const AUTOPUSH_MAX_WAIT_MS = 60 * 60 * 1000;  // 1h poistka pri trvalej činnosti
let _autopushDebounceTimer = null;
let _autopushMaxWaitTimer = null;
let _autopushBezi = false;

// Čaká niečo na zálohu? Odvodené z uložených značiek (nie z pamäte stránky),
// takže to prežije zavretie appky: lokálne zmeny sú novšie než posledná
// synchronizácia. "Zmaže" sa samo až úspešným nahratím (posunie lastSync).
function _lokalCakaNaZalohu() {
    return _maxModifiedAt((_nacitajMeta() || {}).modifiedAt) > _nacitajLastSync();
}

// Volaná z oznacZmeneny() — naštartuje debounce timer.
function _naplanujAutoPush() {
    if (!driveAccessToken) return; // neprihlásený — zmena čaká, odošle sa po prihlásení/otvorení
    clearTimeout(_autopushDebounceTimer);
    _autopushDebounceTimer = setTimeout(_spustiAutoPush, AUTOPUSH_DEBOUNCE_MS);
    if (!_autopushMaxWaitTimer) {
        _autopushMaxWaitTimer = setTimeout(_spustiAutoPush, AUTOPUSH_MAX_WAIT_MS);
    }
    aktualizujCloudStatus('pending');
}

// Spustí sa keď debounce alebo max-wait timer vyprší, a pri otvorení appky,
// ak lokálne niečo čaká. vynutit = nahrať aj bez lokálnej zmeny (prvé
// prihlásenie do prázdneho Drive s dátami, ktoré ešte nemajú značky).
// Nahráva sa VŽDY cez kontrolu cloudu nižšie — nikdy naslepo.
async function _spustiAutoPush(vynutit) {
    clearTimeout(_autopushDebounceTimer);
    clearTimeout(_autopushMaxWaitTimer);
    _autopushDebounceTimer = null;
    _autopushMaxWaitTimer = null;
    if (!vynutit && !_lokalCakaNaZalohu()) return;
    if (!driveAccessToken) return;
    if (_autopushBezi) return;
    _autopushBezi = true;
    aktualizujCloudStatus('pushing');

    try {
        // 1. Najprv pull — má cloud novšie zmeny než my máme známe?
        const najnovsi = await _driveNajdiNajnovsiSubor();
        let cloudData = null;
        // Najnovší súbor je ten, s ktorým sme zosynchronizovaní (súbory sa
        // nikdy neprepisujú) → cloud sa nezmenil, netreba ho sťahovať.
        const ls = _nacitajLastSyncSubor();
        const cloudBezZmeny = najnovsi && ls && ls.id === najnovsi.id;
        if (najnovsi && !cloudBezZmeny) {
            cloudData = await _driveStiahniSubor(najnovsi.id);
        }

        let cloudMax = 0;
        if (cloudData && cloudData._meta) {
            const cmp = _porovnajMeta(cloudData, najnovsi);
            cloudMax = cmp.cloudMax;
            if (cmp.cloudZmenaOdSync) {
                // Cloud sa zmenil od posledného sync-u — push by ho prepísal.
                aktualizujCloudStatus('pending');
                _zobrazKonfliktDialog(cloudData, najnovsi);
                _autopushBezi = false;
                return;
            }
            // Prvá synchronizácia: najprv bezstratovo zlúčiť, potom nahrať výsledok.
            if (cmp.prvaSynchronizacia) _tichoZlucSCloudom(cloudData, najnovsi);
        }

        // 2. Žiaden konflikt → silent push
        const folderId = await _driveZistiPriecinokId();
        _posunSyncZnacku(cloudMax);
        const dataJson = vytvorDataZalohy();
        const localMaxPredPush = _maxModifiedAt((_nacitajMeta() || {}).modifiedAt);
        const ts = new Date(); const pad = (n) => String(n).padStart(2, '0');
        const filename = `easycena_zaloha_${ts.getFullYear()}-${pad(ts.getMonth() + 1)}-${pad(ts.getDate())}_${pad(ts.getHours())}-${pad(ts.getMinutes())}.json`;
        const nahrany = await _driveUploadJsonSubor(folderId, filename, dataJson);
        _ulozLastSync(localMaxPredPush);
        _ulozLastSyncSubor(nahrany);
        localStorage.setItem('easycena_drive_last_backup', String(Date.now()));
        aktualizujDriveZalohaStatus();
        aktualizujCloudStatus('ok');
        ukazToast('☁️ Synchronizované', 'success', 2000);
        // Auto-cleanup na pozadí (ignoruje failures)
        _driveVycistiStareZalohy();
    } catch (err) {
        console.warn('Auto-push failed:', err);
        // Zmeny ostávajú označené ako čakajúce — odošlú sa pri ďalšej zmene
        // alebo pri ďalšom otvorení appky.
        if (err && err.status === 401) {
            aktualizujCloudStatus('expired');
            ukazToast('🔒 Prihlásenie do Google Drive vypršalo — zmeny čakajú na zálohu. Klikni na „Nesync.“ hore.', 'error', 6000);
        } else {
            aktualizujCloudStatus('error');
            ukazToast('⚠️ Auto-záloha zlyhala — zmeny čakajú, skúsim znova. Hneď: „Zálohovať teraz“.', 'error', 4000);
        }
    } finally {
        _autopushBezi = false;
    }
}

// === KONFLIKT DIALOG ===
function _zobrazKonfliktDialog(cloudData, cloudSubor) {
    // Nikdy dva konfliktné dialógy cez seba (napr. časovač auto-zálohy pri
    // už otvorenom dialógu).
    if (document.getElementById('sync-konflikt-overlay')) return;
    const localMeta = _nacitajMeta();
    const cloudDevLabel = (cloudData._meta && cloudData._meta.deviceLabel) || 'iné zariadenie';
    const localDevLabel = (typeof nacitajDeviceLabel === 'function' && nacitajDeviceLabel()) || 'toto zariadenie';

    const cloudExpMs = (cloudData._meta && cloudData._meta.exportedAt) || _maxModifiedAt(cloudData._meta && cloudData._meta.modifiedAt);
    const localMax = _maxModifiedAt(localMeta.modifiedAt);
    const localPrazdny = !localMax;

    const fmt = (ms) => {
        if (!ms) return '?';
        const d = new Date(ms);
        const pad = n => String(n).padStart(2, '0');
        return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    // Default: prázdne lokál → "Stiahnuť cloud", inak "Spojiť oboje"
    const defaultVoluba = localPrazdny ? 'cloud' : 'merge';

    const overlay = document.createElement('div');
    overlay.className = 'sync-dialog-overlay';
    overlay.id = 'sync-konflikt-overlay';
    overlay.innerHTML = `
        <div class="sync-dialog">
            <h3>⚠️ Synchronizácia — konflikt</h3>
            <div class="sync-meta">
                ☁️ <strong>Cloud (${_escapeHtml(cloudDevLabel)})</strong>: ${fmt(cloudExpMs)}<br>
                💻 <strong>Lokálne (${_escapeHtml(localDevLabel)})</strong>: ${localPrazdny ? 'žiadne lokálne zmeny' : fmt(localMax)}
            </div>
            <button type="button" class="sync-option ${defaultVoluba === 'merge' ? 'recommended' : ''}" data-action="merge">
                <div class="sync-option-title">🔄 Spojiť oboje${defaultVoluba === 'merge' ? ' (odporúčané)' : ''}</div>
                <div class="sync-option-desc">Zachová ponuky aj položky katalógu z oboch zariadení (žiadna sa nestratí). Pri zhodnom názve položky vyhrá novšia verzia. Profil = novšia verzia.</div>
            </button>
            <button type="button" class="sync-option ${defaultVoluba === 'cloud' ? 'recommended' : ''}" data-action="cloud">
                <div class="sync-option-title">☁️ Stiahnuť cloud verziu${defaultVoluba === 'cloud' ? ' (odporúčané)' : ''}</div>
                <div class="sync-option-desc">Lokálne zmeny budú stratené.${localPrazdny ? ' Toto zariadenie zatiaľ nemá vlastné dáta.' : ''}</div>
            </button>
            <button type="button" class="sync-option" data-action="local">
                <div class="sync-option-title">💻 Použiť lokálne</div>
                <div class="sync-option-desc">Cloud sa prepíše dátami z tohto zariadenia. Zmeny z iných zariadení, ktoré tu nie sú, sa odstránia zo VŠETKÝCH zariadení (ostanú len v starších zálohách v Drive).</div>
            </button>
            <button type="button" class="sync-cancel">Rozhodnúť neskôr</button>
        </div>
    `;
    overlay.querySelector('.sync-cancel').addEventListener('click', () => _zatvorModal(overlay));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) _zatvorModal(overlay); });
    overlay.querySelectorAll('.sync-option').forEach(btn => {
        btn.addEventListener('click', () => _vyriesKonflikt(btn.dataset.action, cloudData, overlay, cloudSubor));
    });
    document.body.appendChild(overlay);
}

async function _vyriesKonflikt(action, cloudData, overlay, cloudSubor) {
    // "Použiť lokálne" naozaj odstráni zmeny z iných zariadení zo všetkých
    // zariadení — preto výslovné potvrdenie. Pri "Zrušiť" okno ostáva otvorené.
    if (action === 'local' && !confirm('Použiť lokálne dáta?\n\nZmeny z iných zariadení, ktoré na tomto zariadení nie sú, sa odstránia zo VŠETKÝCH zariadení. Ostanú len v starších zálohách v Drive.\n\nAk si nie si istý, zvoľ radšej „Spojiť oboje“.')) {
        return;
    }

    const dialog = overlay.querySelector('.sync-dialog');
    dialog.innerHTML = '<h3>Synchronizujem…</h3><div class="sync-meta">Prosím počkaj.</div>';

    // Počas riešenia konfliktu nesmie paralelne bežať automatická záloha
    // (nahrala by zbytočný duplicitný súbor).
    const zablokovalSomAutoPush = !_autopushBezi;
    if (zablokovalSomAutoPush) _autopushBezi = true;

    let aplikovanieZacate = false;
    let aplikovane = false;
    try {
        // Pred vykonaním voľby overiť, či v Drive medzitým nepribudla novšia
        // záloha (dialóg mohol byť otvorený dlho). Prvá sieťová operácia je len
        // čítanie — výpadok siete sa prejaví skôr, než sa lokálne niečo zmení.
        if (cloudSubor && cloudSubor.id) {
            const teraz = await _driveNajdiNajnovsiSubor();
            if (teraz && teraz.id !== cloudSubor.id) {
                const tTeraz = Date.parse(teraz.createdTime || '') || 0;
                const tPovodny = Date.parse(cloudSubor.createdTime || '') || 0;
                if (!tTeraz || !tPovodny || tTeraz > tPovodny) {
                    const novsie = await _driveStiahniSubor(teraz.id);
                    if (!novsie || !novsie._meta) {
                        throw new Error('V Drive pribudla novšia záloha, ktorú sa nepodarilo prečítať. Skús to znova neskôr.');
                    }
                    _zatvorModal(overlay);
                    ukazToast('V Drive medzitým pribudla novšia záloha — vyber prosím znova', 'info', 4000);
                    _zobrazKonfliktDialog(novsie, teraz);
                    return;
                }
            }
        }

        const cloudMax = _maxModifiedAt(cloudData && cloudData._meta && cloudData._meta.modifiedAt);

        if (action === 'local') {
            // Push lokálnu verziu späť do cloudu, lokál sa nemení
            const folderId = await _driveZistiPriecinokId();
            _posunSyncZnacku(cloudMax);
            const dataJson = vytvorDataZalohy();
            const localMaxPredPush = _maxModifiedAt((_nacitajMeta() || {}).modifiedAt);
            const ts = new Date(); const pad = (n) => String(n).padStart(2, '0');
            const filename = `easycena_zaloha_${ts.getFullYear()}-${pad(ts.getMonth() + 1)}-${pad(ts.getDate())}_${pad(ts.getHours())}-${pad(ts.getMinutes())}.json`;
            const nahrany = await _driveUploadJsonSubor(folderId, filename, dataJson);
            localStorage.setItem('easycena_drive_last_backup', String(Date.now()));
            _ulozLastSync(localMaxPredPush);
            _ulozLastSyncSubor(nahrany);
            aktualizujDriveZalohaStatus();
            aktualizujCloudStatus('ok');
            _zatvorModal(overlay);
            ukazToast('☁️ Lokálne zmeny pushnuté do cloudu', 'success');
            _driveVycistiStareZalohy();
            return;
        }

        let finalData;
        let doplnene = 0;
        if (action === 'merge') finalData = _zlucData(cloudData);
        else if (action === 'cloud') {
            // Poistka súpisu: súpis prác, ktorý v cloudovej verzii chýba (alebo je
            // starší), sa v tomto zariadení nezahodí (archivLogika.js).
            const doplnenie = doplnSupisyZLokalu(cloudData.archiv, archiv);
            doplnene = doplnenie.doplnene;
            finalData = doplnene > 0 ? Object.assign({}, cloudData, { archiv: doplnenie.archiv }) : cloudData;
        }
        else throw new Error('Neznáma akcia: ' + action);

        // Aplikuj výsledok lokálne
        aplikovanieZacate = true;
        _aplikujZalohu(finalData);
        aplikovane = true;

        if (action === 'cloud') {
            // Lokál je teraz presne cloudová verzia — nie je čo nahrávať
            // (predtým sa nahral zbytočný rovnaký súbor). Výnimka: poistka
            // súpisu doplnila súpis prác (pozri nižšie).
            _ulozLastSync(cloudMax);
            _ulozLastSyncSubor(cloudSubor);
            // Poistka súpisu: doplnený súpis sa musí dostať aj do Drive — ostane
            // ako čakajúca zmena (odošle sa po reštarte pri otvorení appky).
            if (doplnene > 0) oznacZmeneny('archiv');
            aktualizujCloudStatus(doplnene > 0 ? 'pending' : 'ok');
            _zatvorModal(overlay);
            // Pri doplnenom súpise dlhšia pauza pred reštartom, aby sa hlásenie dalo prečítať.
            const pauza = doplnene > 0 ? 6000 : 1500;
            ukazToast('☁️ Stiahnuté z cloudu — reštartujem', 'success', pauza);
            if (doplnene > 0) ukazToast(_textZachovanySupis(doplnene), 'info', pauza);
            setTimeout(() => location.reload(), pauza);
            return;
        }

        // Zlúčený stav nahrať späť (aby všetky zariadenia konvergovali na rovnakú
        // verziu). Značka _sync zaručí, že ho ostatné zariadenia spoznajú ako novší.
        // Poradie je dôležité: najprv značka, potom "cloud videný". Zlúčený stav
        // už obsahuje všetko z cloudu; ak nahratie nižšie zlyhá, ostane len
        // "čakajúca" lokálna zmena a odošle sa pri ďalšom otvorení bez dialógu.
        _posunSyncZnacku(cloudMax);
        _ulozLastSync(cloudMax);
        _ulozLastSyncSubor(cloudSubor);
        const folderId = await _driveZistiPriecinokId();
        const ts = new Date(); const pad = (n) => String(n).padStart(2, '0');
        const filename = `easycena_zaloha_${ts.getFullYear()}-${pad(ts.getMonth() + 1)}-${pad(ts.getDate())}_${pad(ts.getHours())}-${pad(ts.getMinutes())}.json`;
        const novyJson = vytvorDataZalohy(); // už beží nad merged dátami v localStorage
        const localMaxPoApply = _maxModifiedAt((_nacitajMeta() || {}).modifiedAt);
        const nahrany = await _driveUploadJsonSubor(folderId, filename, novyJson);
        localStorage.setItem('easycena_drive_last_backup', String(Date.now()));
        _ulozLastSync(localMaxPoApply);
        _ulozLastSyncSubor(nahrany);
        aktualizujCloudStatus('ok');

        _zatvorModal(overlay);
        const txt = action === 'merge' ? '☁️ Zlúčené — reštartujem' : '☁️ Stiahnuté z cloudu — reštartujem';
        ukazToast(txt, 'success', 1500);
        _driveVycistiStareZalohy();
        setTimeout(() => location.reload(), 1500);
    } catch (err) {
        console.error('Konflikt resolution failed:', err);
        // Ak sa dáta už (aj čiastočne) zapísali, prekresliť zoznamy podľa
        // skutočného stavu — inak by tlačidlá mierili na staré poradie.
        if (aplikovanieZacate) {
            try { _aktualizujUiPoSync(); } catch (e) { /* _aktualizujUiPoSync má vlastnú poistku */ }
        }
        let text;
        if (aplikovane) {
            text = 'Zlúčené na tomto zariadení. Nahratie do Drive zlyhalo — dokončí sa pri ďalšej synchronizácii (napr. pri ďalšom otvorení appky).';
            aktualizujCloudStatus('pending');
        } else if (aplikovanieZacate) {
            text = 'Zápis do zariadenia sa nepodaril celý (možno je plná pamäť prehliadača). Nič nenahrávaj a obnov stránku. Detail: ' + (err.message || '');
        } else {
            text = err.message || 'sync zlyhal';
        }
        dialog.innerHTML = '<h3>❌ Chyba</h3><div class="sync-meta">' + _escapeHtml(text) + '</div><button type="button" class="sync-cancel">Zavrieť</button>';
        dialog.querySelector('.sync-cancel').addEventListener('click', () => _zatvorModal(overlay));
    } finally {
        if (zablokovalSomAutoPush) _autopushBezi = false;
    }
}

// === MERGE LOGIKA ===
function _zlucData(cloudData) {
    const localMetaRaw = _nacitajMeta();
    const local = {
        katalog: katalog,
        archiv: archiv,
        profil: localStorage.getItem('easycena_profil') ? JSON.parse(localStorage.getItem('easycena_profil')) : null,
        logo: localStorage.getItem('easycena_logo') || null,
        podpis: localStorage.getItem('easycena_podpis') || null,
        pocitadlo: localStorage.getItem('easycena_pocitadlo') || 1,
        nastavenia: localStorage.getItem('easycena_nastavenia') ? JSON.parse(localStorage.getItem('easycena_nastavenia')) : null,
        _meta: { modifiedAt: (localMetaRaw && localMetaRaw.modifiedAt) || {} }
    };
    const cloudMA = (cloudData._meta && cloudData._meta.modifiedAt) || {};
    const localMA = local._meta.modifiedAt;

    const merged = { ...local };

    // Katalog: per-record union cez identifikátor (kategória+názov+mj alebo balik|názov).
    // Pri konflikte rovnakého id vyhrá strana s novším _meta.modifiedAt.katalog.
    const lkat = localMA.katalog || 0, ckat = cloudMA.katalog || 0;
    merged.katalog = _zlucKatalog(local.katalog || [], cloudData.katalog || [], lkat, ckat);

    // Profil: meta-level (logo + podpis idú spolu)
    const lpro = localMA.profil || 0, cpro = cloudMA.profil || 0;
    if (cpro > lpro) {
        merged.profil = cloudData.profil;
        if (cloudData.logo)   merged.logo   = cloudData.logo;
        if (cloudData.podpis) merged.podpis = cloudData.podpis;
    }
    // Čo lokál vôbec nemá (napr. nové zariadenie), prevezmeme z cloudu bez
    // ohľadu na značky — inak by zlúčenie nechalo zariadenie bez profilu.
    if (!merged.profil && cloudData.profil) merged.profil = cloudData.profil;
    if (!merged.logo && cloudData.logo)     merged.logo   = cloudData.logo;
    if (!merged.podpis && cloudData.podpis) merged.podpis = cloudData.podpis;

    // Archív: per-record podľa modifiedAt (s fallback na _meta.modifiedAt.archiv pre staré záznamy)
    merged.archiv = _zlucArchiv(
        local.archiv || [],
        cloudData.archiv || [],
        localMA.archiv || 0,
        cloudMA.archiv || 0
    );

    // _meta: vezme max() z oboch
    merged._meta = {
        modifiedAt: {
            katalog: Math.max(lkat, ckat),
            profil:  Math.max(lpro, cpro),
            archiv:  Math.max(localMA.archiv || 0, cloudMA.archiv || 0)
        }
    };

    return merged;
}

function _zlucArchiv(localArr, cloudArr, localFallback, cloudFallback) {
    // Kľúč = id ponuky. Pri konflikte (rovnaké id) vyhrá vyšší modifiedAt.
    const map = new Map();
    localArr.forEach(p => {
        const ts = (typeof p.modifiedAt === 'number') ? p.modifiedAt : localFallback;
        map.set(p.id, { ponuka: p, ts: ts });
    });
    cloudArr.forEach(p => {
        const ts = (typeof p.modifiedAt === 'number') ? p.modifiedAt : cloudFallback;
        const existing = map.get(p.id);
        if (!existing) {
            map.set(p.id, { ponuka: p, ts: ts });
        } else if (ts > existing.ts) {
            // Vyhrá cloud — uložený súpis prác z lokálnej verzie sa nestratí
            // (zariadenie so starou verziou appky ho pri uložení ponuky zahodí)
            map.set(p.id, { ponuka: zlucZaznamSoSupisom(p, existing.ponuka), ts: ts });
        } else {
            // Vyhrá lokálna verzia — uložený súpis prác z cloudu sa nestratí
            map.set(p.id, { ponuka: zlucZaznamSoSupisom(existing.ponuka, p), ts: existing.ts });
        }
    });
    // Zoradenie podľa id desc (chronologicky najnovšie hore — ako v existujúcom UI)
    return Array.from(map.values()).map(x => x.ponuka).sort((a, b) => (b.id || 0) - (a.id || 0));
}

// Stable identifikátor položky katalógu pre merge účely.
// Položka: kategória + názov + merná jednotka (zmena ktoréhokoľvek = "iná položka").
// Balíček:  názov.
function _idKatalogPolozky(p) {
    if (!p) return '';
    if (p.typ === 'balik') return 'balik|' + (p.nazov || '');
    return 'polozka|' + (p.kategoria || 'material') + '|' + (p.nazov || '') + '|' + (p.mj || '');
}

// Per-record union katalógu cez stable identifikátor.
// - Položky existujúce len v jednom poli sa zachovajú (žiadna sa nestratí).
// - Pri zhodnom id (rovnaký kategória+názov+mj) vyhrá strana s vyšším
//   _meta.modifiedAt.katalog (novšie data majú prednosť).
function _zlucKatalog(localArr, cloudArr, localCas, cloudCas) {
    const map = new Map();
    // Vlož staršiu stranu prvú, novšiu druhú — Map.set prepíše hodnotu pri zhode.
    if (localCas >= cloudCas) {
        cloudArr.forEach(p => map.set(_idKatalogPolozky(p), p));
        localArr.forEach(p => map.set(_idKatalogPolozky(p), p));
    } else {
        localArr.forEach(p => map.set(_idKatalogPolozky(p), p));
        cloudArr.forEach(p => map.set(_idKatalogPolozky(p), p));
    }
    return Array.from(map.values());
}

// Escapovanie užívateľských hodnôt pred vložením do innerHTML (XSS ochrana).
// ?? namiesto || — aby číselná 0 ostala "0" a nezmizla z inputov.
function _escapeHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Stiahne JSON obsah zo zvoleného Drive súboru, opýta sa na potvrdenie a aplikuje.
async function _stiahniAObnovZoDrive(overlay, fileId, fileName) {
    if (!confirm(`Naozaj obnoviť zo zálohy "${fileName}"?\nAktuálne dáta sa prepíšu. Akcia sa nedá vrátiť.`)) {
        return;
    }
    const body = overlay.querySelector('.sync-dialog-body');
    if (body) body.innerHTML = '<div class="sync-meta">Sťahujem zálohu zo Google Drive…</div>';

    try {
        const resp = await fetch(`${DRIVE_API_BASE}/files/${fileId}?alt=media`, {
            headers: { Authorization: 'Bearer ' + driveAccessToken }
        });
        if (!resp.ok) {
            const err = new Error(`Drive download failed (${resp.status})`);
            err.status = resp.status;
            throw err;
        }
        const data = await resp.json();

        // Aplikuj zálohu cez zdieľaný helper (rovnaký ako pre lokálny obnovitZalohu).
        // Výslovná obnova: zapíše aj logá značiek a počítadlo číslovania (K7).
        const vysledok = _aplikujZalohu(data, { obnova: true });
        // Sync sa stal — od teraz lokál reflektuje cloud verziu
        _ulozLastSync(_maxModifiedAt((_nacitajMeta() || {}).modifiedAt));
        // Identitu zabudnúť: správanie po obnove ostáva rovnaké ako doteraz
        // (pri ďalšom otvorení sa porovná s najnovšou zálohou). Trvalú obnovu
        // staršej zálohy rieši samostatná oprava (kolo 4).
        localStorage.removeItem('easycena_last_sync_file');

        if (vysledok.znackyNeulozene) {
            // Úspech sa nehlási — upozornenie musí byť vidieť ešte pred reštartom
            _zatvorModal(overlay);
            alert('Pozor: logá značiek výrobcov sa zo zálohy neuložili – v zariadení je málo miesta. Ostatné dáta zo zálohy sú obnovené. Aplikácia sa teraz reštartuje.');
            location.reload();
            return;
        }

        if (typeof ukazToast === 'function') ukazToast('☁️ Záloha obnovená — aplikácia sa reštartuje', 'success');
        _zatvorModal(overlay);

        // Krátka pauza aby toast zazrel + reload
        setTimeout(() => location.reload(), 800);
    } catch (err) {
        console.error('Drive download/apply failed:', err);
        if (body) body.innerHTML = '<div class="sync-meta" style="border: 1px solid var(--danger-btn-bg-color);">❌ Chyba: ' + _escapeHtml(err.message || 'sťahovanie zlyhalo') + '</div>';
        if (err && err.status === 401) {
            if (confirm('Prihlásenie do Google Drive vypršalo. Chceš sa znova prihlásiť?')) {
                _zatvorModal(overlay);
                driveLogin();
            }
        }
    }
}