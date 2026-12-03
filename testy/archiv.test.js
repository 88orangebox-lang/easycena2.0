// Testy archívu: ponuka a súpis prác v jednom zázname (archivLogika.js) — bez knižníc.
// Spustenie: node testy/archiv.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const L = require('../archivLogika.js');

// Skutočná funkcia _zlucArchiv z app.js (app.js sa v Node načítať nedá — potrebuje DOM).
// Vyberieme jej text a spustíme ho so zlucZaznamSoSupisom z archivLogika.js.
const appJs = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const zhodaZluc = appJs.match(/function _zlucArchiv\([\s\S]*?\r?\n\}\r?\n/);
if (!zhodaZluc) throw new Error('V app.js sa nenašla funkcia _zlucArchiv');
const _zlucArchiv = new Function('zlucZaznamSoSupisom', zhodaZluc[0] + '\nreturn _zlucArchiv;')(L.zlucZaznamSoSupisom);

// --- Pomocné funkcie ---------------------------------------------------------

// Zmrazený vstup: ak by funkcia vstup menila, v 'use strict' to spadne.
function zmraz(o) {
    if (o && typeof o === 'object') { Object.values(o).forEach(zmraz); Object.freeze(o); }
    return o;
}
function kopia(o) { return JSON.parse(JSON.stringify(o)); }
function bez(o, kluce) { const k = kopia(o); kluce.forEach(x => delete k[x]); return k; }

// Napodobenie automatického ukladania ulozRozpracovanuPonuku(): rovnaké kľúče
// v rovnakom poradí; zámok zľavy len keď je zamknutá (P5); supisZdrojId len v súpise.
const KLUCE_ROZPRACOVANYCH = ['rezimSupisPrac', 'cislo', 'supisVazbaTyp', 'supisVazbaCislo',
    'supisVazbaCustom', 'supisNadpis', 'supisPodpisRezim', 'dphZapnute', 'meno', 'ulica', 'mesto',
    'ico', 'dic', 'icdph', 'telefon', 'email', 'znackaId', 'platnostDo', 'miestoVystavenia',
    'datumVystavenia', 'poznamka1', 'informacia2', 'dodacie', 'platobne', 'zarukaZariadenie',
    'zarukaMontaz', 'polozky', 'zlavy'];
function autosave(plocha) {
    const d = {};
    KLUCE_ROZPRACOVANYCH.forEach(k => { d[k] = kopia(plocha[k] === undefined ? '' : plocha[k]); });
    d.zlavy = (plocha.zlavy || []).map(z => {
        const zl = { typ: z.typ, hodnota: z.hodnota };
        if (z.zamknuta === 'ano') zl.zamknuta = 'ano';
        return zl;
    });
    if (d.rezimSupisPrac && plocha.supisZdrojId != null) d.supisZdrojId = plocha.supisZdrojId;
    return d;
}

function novaPonukaNaPloche() {
    return autosave({
        rezimSupisPrac: false, cislo: 'CP-2026-001',
        supisVazbaTyp: 'cp', supisVazbaCislo: '', supisVazbaCustom: '', supisNadpis: '', supisPodpisRezim: 'ciary',
        dphZapnute: true, meno: 'Ján Testovací', ulica: 'Hlavná 1', mesto: 'Bratislava',
        ico: '', dic: '', icdph: '', telefon: '', email: '', znackaId: '',
        platnostDo: '2026-12-12', miestoVystavenia: 'Bratislava', datumVystavenia: '2026-11-12',
        poznamka1: '', informacia2: '', dodacie: 'dohodou', platobne: 'zálohová platba',
        zarukaZariadenie: '36 mesiacov na dodané zariadenia', zarukaMontaz: '36 mesiacov na montáž',
        polozky: [
            { typRiadku: 'polozka', kategoria: 'praca', mj: 'hod', dph: '23', nazov: 'Montáž klimatizácie',
              cena: '10', mnozstvo: '2', popis: '', upozornenie: '', zamknutaCena: '' },
            { typRiadku: 'balik', nazovBalika: 'Montážny balík', nasobic: '1', polozky: [
                { kategoria: 'material', mj: 'ks', dph: '23', zakladneMnozstvo: 1, nazov: 'Konzola',
                  cena: '5', mnozstvo: '1', popis: '', upozornenie: '', zamknutaCena: '' }
            ] }
        ],
        zlavy: [{ typ: 'globalna', hodnota: '5' }]
    });
}

const PROFIL = zmraz({ supisVazbaTyp: 'cp', supisVazbaCustom: '', supisNadpis: '', supisPodpisRezim: 'ciary' });
const PROFIL_INY = zmraz({ supisVazbaTyp: 'faktura', supisVazbaCustom: 'z profilu', supisNadpis: 'NADPIS Z PROFILU', supisPodpisRezim: 'nic' });

function uloz(archiv, plocha, rezimSupis, teraz, suma) {
    return L.pripravUlozenieDoArchivu(zmraz(archiv), zmraz(plocha), {
        rezimSupis: rezimSupis, datum: '12. 11. 2026', sumaZobrazena: suma, teraz: teraz
    });
}

// Scenár: ponuka (množstvo 2) → súpis (množstvo 5, pridaný riadok, vlastná hlavička)
function scenarPonukaASupis() {
    const r1 = uloz([], novaPonukaNaPloche(), false, 1000, '19.00');
    const povodny = kopia(r1.zaznam);
    const plochaSupis = L.otvorSupisZoZaznamu(zmraz(kopia(r1.zaznam)), PROFIL, 'CP-2026-001');
    plochaSupis.polozky[0].mnozstvo = '5';
    plochaSupis.polozky.push({ typRiadku: 'polozka', kategoria: 'praca', mj: 'hod', dph: '23',
        nazov: 'Práca naviac', cena: '20', mnozstvo: '1', popis: '', upozornenie: '', zamknutaCena: '' });
    plochaSupis.supisNadpis = 'SÚPIS VYKONANÝCH PRÁC';
    plochaSupis.supisVazbaTyp = 'zakazka';
    plochaSupis.supisVazbaCislo = 'Z-77';
    plochaSupis.supisPodpisRezim = 'podpis';
    const r2 = uloz(r1.archiv, autosave(plochaSupis), true, 2000, '76.00');
    return { r1, r2, povodny };
}

// --- Testy ---------------------------------------------------------------------
const testy = [];
function test(nazov, fn) { testy.push([nazov, fn]); }

test('A1 súpis nezmení vrchnú úroveň záznamu (okrem obsahujeSupis, supis, modifiedAt)', () => {
    const { r2, povodny } = scenarPonukaASupis();
    assert.strictEqual(r2.vysledok, 'supis-ulozeny');
    assert.strictEqual(r2.archiv.length, 1);
    const zaznam = r2.archiv[0];
    assert.deepStrictEqual(bez(zaznam, ['obsahujeSupis', 'supis', 'modifiedAt']), bez(povodny, ['modifiedAt']));
    assert.strictEqual(zaznam.datum, povodny.datum);
    assert.strictEqual(zaznam.sumaZobrazena, '19.00');
    assert.strictEqual(zaznam.polozky[0].mnozstvo, '2');
    assert.strictEqual(zaznam.obsahujeSupis, true);
    assert.strictEqual(zaznam.modifiedAt, 2000);
    assert.strictEqual(zaznam.supis.rezimSupisPrac, true);
    assert.strictEqual(zaznam.supis.sumaZobrazena, '76.00');
    assert.strictEqual(zaznam.supis.datum, '12. 11. 2026');
    assert.strictEqual(zaznam.supis.modifiedAt, 2000);
    assert.strictEqual(zaznam.supis.polozky[0].mnozstvo, '5');
    assert.strictEqual(zaznam.supis.polozky.length, 3);
    assert.ok(!('supisZdrojId' in zaznam.supis), 'súpis v zázname nemá väzbu supisZdrojId');
    assert.ok(!('id' in zaznam.supis), 'súpis v zázname nemá vlastné id');
    assert.ok(!('ponukaPrepisanaSupisom' in zaznam), 'nový záznam nie je označený ako prepísaný');
    assert.strictEqual(L.jePonukaPrepisanaSupisom(zaznam), false);
});

test('A2 Otvoriť po uložení súpisu: pôvodné množstvá, bez kľúča supis', () => {
    const { r2 } = scenarPonukaASupis();
    const plocha = L.otvorPonukuZoZaznamu(zmraz(r2.archiv[0]));
    assert.strictEqual(plocha.rezimSupisPrac, false);
    assert.strictEqual(plocha.polozky.length, 2);
    assert.strictEqual(plocha.polozky[0].mnozstvo, '2');
    ['supis', 'obsahujeSupis', 'ponukaPrepisanaSupisom', 'supisZdrojId'].forEach(k =>
        assert.ok(!(k in plocha), `v dátach ponuky nie je kľúč ${k}`));
    assert.ok(!('zamknutaCena' in plocha.polozky[0]));
    assert.ok(!('zamknuta' in plocha.zlavy[0]));
});

test('A3 Opätovné otvorenie súpisu: uložená hlavička, zámky riadkov a zľavy', () => {
    const { r2 } = scenarPonukaASupis();
    const zaznam = r2.archiv[0];
    const plocha = L.otvorSupisZoZaznamu(zmraz(zaznam), PROFIL_INY, 'CP-2026-001');
    assert.strictEqual(plocha.rezimSupisPrac, true);
    assert.strictEqual(plocha.supisZdrojId, zaznam.id);
    assert.strictEqual(plocha.supisNadpis, 'SÚPIS VYKONANÝCH PRÁC');
    assert.strictEqual(plocha.supisVazbaTyp, 'zakazka');
    assert.strictEqual(plocha.supisVazbaCislo, 'Z-77');
    assert.strictEqual(plocha.supisPodpisRezim, 'podpis');
    assert.strictEqual(plocha.polozky[0].mnozstvo, '5');
    assert.strictEqual(plocha.polozky[0].zamknutaCena, 'ano', 'pôvodný riadok zamknutý');
    assert.strictEqual(plocha.polozky[1].polozky[0].zamknutaCena, 'ano', 'pôvodný riadok balíka zamknutý');
    assert.strictEqual(plocha.polozky[2].zamknutaCena, '', 'pridaný riadok odomknutý');
    assert.strictEqual(plocha.zlavy[0].zamknuta, 'ano', 'pôvodná zľava zamknutá');
    ['supis', 'obsahujeSupis', 'ponukaPrepisanaSupisom'].forEach(k => assert.ok(!(k in plocha)));
    // po automatickom uložení ostáva väzba aj zámok zľavy
    const poAutosave = autosave(plocha);
    assert.strictEqual(poAutosave.supisZdrojId, zaznam.id);
    assert.strictEqual(poAutosave.zlavy[0].zamknuta, 'ano');
});

test('A3b Vytvorenie nového súpisu z ponuky: predvoľby z profilu, všetko zamknuté', () => {
    const r1 = uloz([], novaPonukaNaPloche(), false, 1000, '19.00');
    const plocha = L.otvorSupisZoZaznamu(zmraz(r1.zaznam), PROFIL_INY, 'CP-2026-001');
    assert.strictEqual(plocha.supisZdrojId, r1.zaznam.id);
    assert.strictEqual(plocha.supisVazbaTyp, 'faktura');
    assert.strictEqual(plocha.supisVazbaCislo, '', 'pri inej väzbe ako CP sa číslo nepredvypĺňa');
    assert.strictEqual(plocha.supisNadpis, 'NADPIS Z PROFILU');
    assert.strictEqual(plocha.supisPodpisRezim, 'nic');
    assert.strictEqual(plocha.polozky[0].zamknutaCena, 'ano');
    assert.strictEqual(plocha.polozky[1].polozky[0].zamknutaCena, 'ano');
    assert.strictEqual(plocha.zlavy[0].zamknuta, 'ano');
    const sCp = L.otvorSupisZoZaznamu(zmraz(r1.zaznam), PROFIL, 'CP-2026-001');
    assert.strictEqual(sCp.supisVazbaCislo, 'CP-2026-001');
});

test('A4 Opätovné uloženie ponuky s rovnakým číslom: súpis ostane', () => {
    const { r2 } = scenarPonukaASupis();
    const supisPred = kopia(r2.archiv[0].supis);
    const plocha = autosave(L.otvorPonukuZoZaznamu(zmraz(r2.archiv[0])));
    plocha.polozky[0].mnozstvo = '3';
    const r3 = uloz(r2.archiv, plocha, false, 3000, '29.00');
    assert.strictEqual(r3.vysledok, 'ponuka-prepis');
    assert.strictEqual(r3.archiv.length, 1);
    const zaznam = r3.archiv[0];
    assert.strictEqual(zaznam.id, r2.archiv[0].id);
    assert.strictEqual(zaznam.polozky[0].mnozstvo, '3');
    assert.strictEqual(zaznam.sumaZobrazena, '29.00');
    assert.strictEqual(zaznam.obsahujeSupis, true);
    assert.deepStrictEqual(zaznam.supis, supisPred);
    assert.ok(!('supis' in r3.rozpracovane), 'do rozpracovaných dát sa súpis nekopíruje');
    assert.ok(!('obsahujeSupis' in r3.rozpracovane));
    // príznak prepísania sa pri uložení ponuky tiež zachová (P6)
    const sPriznakom = kopia(r3.archiv); sPriznakom[0].ponukaPrepisanaSupisom = true;
    const r4 = uloz(sPriznakom, plocha, false, 4000, '29.00');
    assert.strictEqual(r4.archiv[0].ponukaPrepisanaSupisom, true);
});

test('A5 Zmenené číslo dokladu v súpise: uloží sa do zdrojového záznamu', () => {
    const { r2 } = scenarPonukaASupis();
    const plocha = L.otvorSupisZoZaznamu(zmraz(r2.archiv[0]), PROFIL, 'CP-2026-001');
    plocha.cislo = 'SP-2026-099';
    const r3 = uloz(r2.archiv, autosave(plocha), true, 3000, '76.00');
    assert.strictEqual(r3.vysledok, 'supis-ulozeny');
    assert.strictEqual(r3.archiv.length, 1, 'nový záznam nevznikol');
    assert.strictEqual(r3.archiv[0].id, r2.archiv[0].id);
    assert.strictEqual(r3.archiv[0].cislo, 'CP-2026-001', 'číslo ponuky ostalo');
    assert.strictEqual(r3.archiv[0].supis.cislo, 'SP-2026-099');
    assert.strictEqual(r3.rozpracovane.supisZdrojId, r2.archiv[0].id);
});

test('A6 Rozpracovaný súpis bez supisZdrojId: nájde záznam podľa čísla', () => {
    const r1 = uloz([], novaPonukaNaPloche(), false, 1000, '19.00');
    const druha = novaPonukaNaPloche(); druha.cislo = 'CP-2026-002';
    const r1b = uloz(r1.archiv, druha, false, 1500, '19.00');
    // rozpracovaný súpis spred aktualizácie: celý záznam na ploche, bez väzby
    const staraPlocha = kopia(r1.zaznam);
    staraPlocha.rezimSupisPrac = true;
    staraPlocha.polozky[0].mnozstvo = '5';
    const plocha = autosave(staraPlocha);
    assert.ok(!('supisZdrojId' in plocha));
    const r2 = uloz(r1b.archiv, plocha, true, 2000, '52.25');
    assert.strictEqual(r2.vysledok, 'supis-ulozeny');
    assert.strictEqual(r2.archiv.length, 2);
    const ciel = r2.archiv.find(z => z.cislo === 'CP-2026-001');
    assert.strictEqual(ciel.supis.polozky[0].mnozstvo, '5');
    assert.strictEqual(ciel.polozky[0].mnozstvo, '2');
    assert.deepStrictEqual(r2.archiv.find(z => z.cislo === 'CP-2026-002'), r1b.archiv.find(z => z.cislo === 'CP-2026-002'));
    assert.strictEqual(r2.rozpracovane.supisZdrojId, r1.zaznam.id, 'od teraz si súpis pamätá id');
});

test('A6b Zdroj sa nenašiel: nič sa neprepíše, súpis je nový záznam', () => {
    const r1 = uloz([], novaPonukaNaPloche(), false, 1000, '19.00');
    // a) väzba na zmazaný záznam
    const plocha = autosave(L.otvorSupisZoZaznamu(zmraz(kopia(r1.zaznam)), PROFIL, 'CP-2026-001'));
    plocha.supisZdrojId = 424242;
    const r2 = uloz(r1.archiv, plocha, true, 2000, '19.00');
    assert.strictEqual(r2.vysledok, 'supis-novy-zaznam');
    assert.strictEqual(r2.archiv.length, 2);
    assert.deepStrictEqual(r2.archiv[1], r1.archiv[0], 'pôvodný záznam sa nezmenil');
    const novy = r2.archiv[0];
    assert.strictEqual(novy.id, 2000);
    assert.strictEqual(novy.obsahujeSupis, true);
    assert.strictEqual(novy.supis.rezimSupisPrac, true);
    assert.strictEqual(novy.rezimSupisPrac, false);
    assert.strictEqual(r2.rozpracovane.supisZdrojId, 2000);
    // b) bez väzby a bez zhodného čísla
    const bezVazby = autosave(Object.assign(kopia(plocha), { cislo: 'XY-1' }));
    delete bezVazby.supisZdrojId;
    const r3 = uloz(r1.archiv, bezVazby, true, 3000, '19.00');
    assert.strictEqual(r3.vysledok, 'supis-novy-zaznam');
    assert.deepStrictEqual(r3.archiv[1], r1.archiv[0]);
});

test('A7 Starý prepísaný záznam: otvorenie aj uloženie súpisu', () => {
    // Záznam zo staršej verzie: súpis prepísal vrchnú úroveň, kľúč supis chýba
    const stary = kopia(uloz([], novaPonukaNaPloche(), false, 1000, '19.00').zaznam);
    stary.rezimSupisPrac = true;
    stary.obsahujeSupis = true;
    stary.supisNadpis = 'STARÝ NADPIS';
    stary.supisVazbaTyp = 'ine';
    stary.supisVazbaCustom = 'k zmluve č. 7';
    stary.supisVazbaCislo = '';
    stary.supisPodpisRezim = 'nic';
    stary.polozky[0].mnozstvo = '5';
    stary.polozky[0].zamknutaCena = 'ano';
    stary.polozky[1].polozky[0].zamknutaCena = 'ano';
    stary.polozky.push({ typRiadku: 'polozka', kategoria: 'praca', mj: 'hod', dph: '23',
        nazov: 'Práca naviac', cena: '20', mnozstvo: '1', popis: '', upozornenie: '', zamknutaCena: '' });
    stary.sumaZobrazena = '76.00';
    zmraz(stary);
    assert.strictEqual(L.jePonukaPrepisanaSupisom(stary), true, 'karta ukáže poznámku');

    const plocha = L.otvorSupisZoZaznamu(stary, PROFIL_INY, 'CP-2026-001');
    assert.strictEqual(plocha.supisNadpis, 'STARÝ NADPIS', 'nie predvoľba z profilu');
    assert.strictEqual(plocha.supisVazbaTyp, 'ine');
    assert.strictEqual(plocha.supisVazbaCustom, 'k zmluve č. 7');
    assert.strictEqual(plocha.supisPodpisRezim, 'nic');
    assert.strictEqual(plocha.polozky[0].zamknutaCena, 'ano');
    assert.strictEqual(plocha.polozky[1].polozky[0].zamknutaCena, 'ano');
    assert.strictEqual(plocha.polozky[2].zamknutaCena, '', 'uložený odomknutý riadok ostane odomknutý');
    assert.strictEqual(plocha.zlavy[0].zamknuta, 'ano', 'zľavy sa zamknú všetky');
    assert.strictEqual(plocha.supisZdrojId, stary.id);

    const r = uloz([stary], autosave(plocha), true, 5000, '76.00');
    assert.strictEqual(r.vysledok, 'supis-ulozeny');
    const zaznam = r.archiv[0];
    assert.ok(zaznam.supis, 'vznikol kľúč supis');
    assert.strictEqual(zaznam.ponukaPrepisanaSupisom, true);
    assert.deepStrictEqual(bez(zaznam, ['supis', 'ponukaPrepisanaSupisom', 'modifiedAt']), bez(stary, ['modifiedAt']),
        'vrchná úroveň sa nezmenila');
    assert.strictEqual(L.jePonukaPrepisanaSupisom(zaznam), true, 'poznámka ostáva');
    // ďalšie otvorenie súpisu už ide z kľúča supis
    const znova = L.otvorSupisZoZaznamu(zmraz(zaznam), PROFIL_INY, 'CP-2026-001');
    assert.strictEqual(znova.supisNadpis, 'STARÝ NADPIS');
    assert.strictEqual(znova.zlavy[0].zamknuta, 'ano');
});

test('A8 Duplikát: bez supis, obsahujeSupis a ponukaPrepisanaSupisom', () => {
    const { r2 } = scenarPonukaASupis();
    const zdroj = kopia(r2.archiv[0]);
    zdroj.ponukaPrepisanaSupisom = true;
    zmraz(zdroj);
    const dup = L.odstranSupisoveKluce(zdroj);
    ['supis', 'obsahujeSupis', 'ponukaPrepisanaSupisom', 'supisZdrojId'].forEach(k =>
        assert.ok(!(k in dup), `duplikát nemá ${k}`));
    assert.strictEqual(dup.polozky[0].mnozstvo, '2', 'duplikuje sa ponuka');
    assert.ok(zdroj.supis && zdroj.obsahujeSupis, 'zdroj ostal bez zmeny');
});

test('A9 Zlúčenie pri synchronizácii (_zlucArchiv z app.js)', () => {
    const { r2 } = scenarPonukaASupis();
    const soSupisom = zmraz(kopia(r2.archiv[0]));                    // modifiedAt 2000
    const novsiBezSupisu = zmraz(Object.assign(L.odstranSupisoveKluce(soSupisom), { modifiedAt: 9000, meno: 'Nové meno' }));

    // a) novší bez súpisu (lokálne), starší so súpisom (cloud) → výsledok so súpisom
    let v = _zlucArchiv([novsiBezSupisu], [soSupisom], 0, 0);
    assert.strictEqual(v.length, 1);
    assert.strictEqual(v[0].meno, 'Nové meno', 'vyhral novší záznam');
    assert.deepStrictEqual(v[0].supis, soSupisom.supis);
    assert.strictEqual(v[0].obsahujeSupis, true);
    // b) to isté opačne (novší je v cloude)
    v = _zlucArchiv([soSupisom], [novsiBezSupisu], 0, 0);
    assert.strictEqual(v[0].meno, 'Nové meno');
    assert.deepStrictEqual(v[0].supis, soSupisom.supis);
    // c) prenesie sa aj príznak prepísania
    const sPriznakom = zmraz(Object.assign(kopia(soSupisom), { ponukaPrepisanaSupisom: true }));
    v = _zlucArchiv([novsiBezSupisu], [sPriznakom], 0, 0);
    assert.strictEqual(v[0].ponukaPrepisanaSupisom, true);

    // d) oba so súpisom → ostane súpis s novším supis.modifiedAt (aj keď je záznam starší)
    const zaznamNovsi = kopia(soSupisom); zaznamNovsi.modifiedAt = 9000; zaznamNovsi.supis.modifiedAt = 3000; zaznamNovsi.supis.cislo = 'STARŠÍ SÚPIS';
    const zaznamStarsi = kopia(soSupisom); zaznamStarsi.modifiedAt = 8000; zaznamStarsi.supis.modifiedAt = 7000; zaznamStarsi.supis.cislo = 'NOVŠÍ SÚPIS';
    zmraz(zaznamNovsi); zmraz(zaznamStarsi);
    v = _zlucArchiv([zaznamNovsi], [zaznamStarsi], 0, 0);
    assert.strictEqual(v[0].modifiedAt, 9000, 'vrchná úroveň z novšieho záznamu');
    assert.strictEqual(v[0].supis.cislo, 'NOVŠÍ SÚPIS');
    v = _zlucArchiv([zaznamStarsi], [zaznamNovsi], 0, 0);
    assert.strictEqual(v[0].modifiedAt, 9000);
    assert.strictEqual(v[0].supis.cislo, 'NOVŠÍ SÚPIS');

    // e) záznam len na jednej strane ostáva (aj so súpisom)
    const lenLokal = zmraz(Object.assign(kopia(soSupisom), { id: 111 }));
    const lenCloud = zmraz(Object.assign(L.odstranSupisoveKluce(soSupisom), { id: 222 }));
    v = _zlucArchiv([lenLokal], [lenCloud], 0, 0);
    assert.strictEqual(v.length, 2);
    assert.deepStrictEqual(v.find(z => z.id === 111), lenLokal);
    assert.deepStrictEqual(v.find(z => z.id === 222), lenCloud);

    // f) bez súpisu na oboch stranách: ako doteraz (víťaz bez zmeny)
    const a = zmraz({ id: 5, modifiedAt: 10, cislo: 'A' });
    const b = zmraz({ id: 5, modifiedAt: 20, cislo: 'B' });
    v = _zlucArchiv([a], [b], 0, 0);
    assert.strictEqual(v[0], b);
    v = _zlucArchiv([b], [a], 0, 0);
    assert.strictEqual(v[0], b);
});

test('Zmrazené vstupy: funkcie nemenia vstup', () => {
    const { r2 } = scenarPonukaASupis();
    const z = zmraz(kopia(r2.archiv[0]));
    L.otvorPonukuZoZaznamu(z);
    L.otvorSupisZoZaznamu(z, PROFIL, 'CP');
    L.odstranSupisoveKluce(z);
    L.zlucZaznamSoSupisom(z, z);
    uloz([z], autosave(L.otvorSupisZoZaznamu(z, PROFIL, 'CP')), true, 1, '0');
    uloz([z], autosave(L.otvorPonukuZoZaznamu(z)), false, 1, '0');
});

// --- Poistka súpisu pri čistom stiahnutí z Drive (A10–A14) -----------------------

// Napodobenie verzie 2026-11-09.2 (commit a35eeb7) — tak sa správa aj ostrá verzia
// 2026-10-04.1: „Uložiť do archívu“ prepíše celý záznam rozpracovanými dátami
// a zlúčenie pri rovnakom id berie celý novší záznam.
function staraUlozDoArchivu(archiv, rozpracovane, teraz) {
    const pole = kopia(archiv);
    const data = kopia(rozpracovane);
    data.modifiedAt = teraz;
    const i = pole.findIndex(p => p.cislo === data.cislo);
    if (i !== -1) { data.id = pole[i].id; pole[i] = data; } else { data.id = teraz; pole.unshift(data); }
    return pole;
}
function staraZlucArchiv(localArr, cloudArr, localFallback, cloudFallback) {
    const map = new Map();
    localArr.forEach(p => {
        const ts = (typeof p.modifiedAt === 'number') ? p.modifiedAt : localFallback;
        map.set(p.id, { ponuka: p, ts: ts });
    });
    cloudArr.forEach(p => {
        const ts = (typeof p.modifiedAt === 'number') ? p.modifiedAt : cloudFallback;
        const existing = map.get(p.id);
        if (!existing || ts > existing.ts) {
            map.set(p.id, { ponuka: p, ts: ts });
        }
    });
    return Array.from(map.values()).map(x => x.ponuka).sort((a, b) => (b.id || 0) - (a.id || 0));
}

// Scenár T7: telefón (nová verzia) uloží k ponuke X súpis (množstvo 5), tablet
// (stará verzia) má X bez súpisu, uloží ho znova a zlúči starou funkciou →
// v cloude je X bez súpisu.
function scenarT7() {
    const r1 = uloz([], novaPonukaNaPloche(), false, 1000, '19.00');
    const tablet = kopia(r1.archiv);                                    // tablet pozná X len bez súpisu
    const plochaSupis = L.otvorSupisZoZaznamu(zmraz(kopia(r1.zaznam)), PROFIL, 'CP-2026-001');
    plochaSupis.polozky[0].mnozstvo = '5';
    const r2 = uloz(r1.archiv, autosave(plochaSupis), true, 2000, '52.25');
    const telefon = kopia(r2.archiv);                                   // 1. telefón: X má súpis, je aj v cloude
    assert.strictEqual(telefon[0].supis.polozky[0].mnozstvo, '5');
    const plochaTablet = kopia(tablet[0]);                              // 2. tablet otvorí X a uloží ho znova
    plochaTablet.meno = 'Ján Testovací (opravené na tablete)';
    const tabletPoUlozeni = staraUlozDoArchivu(tablet, plochaTablet, 3000);
    const cloud = staraZlucArchiv(tabletPoUlozeni, kopia(telefon), 0, 0); // 3. staré zlúčenie → do cloudu
    assert.ok(!cloud[0].supis, 'scenár: v cloude je X bez súpisu');
    return { telefon, cloud };
}

// Skutočné _skusPullOnOpen a _vyriesKonflikt z app.js v oddelenom prostredí:
// napodobené úložisko, Drive, hlásenia a indikátor stavu cloudu.
function syncProstredie(telefonArchiv, cloudData, lokalnaZmena) {
    const data = new Map(Object.entries({
        easycena_archiv: JSON.stringify(telefonArchiv),
        easycena_katalog: '[]',
        easycena_meta: JSON.stringify({ modifiedAt: lokalnaZmena ? { archiv: 2500, _sync: 2001 } : { archiv: 2000, _sync: 2001 } }),
        easycena_last_sync_ms: '2001',
        easycena_drive_folder_id: 'PRIECINOK',
        easycena_last_sync_file: JSON.stringify({ id: 'subor-telefon', t: Date.parse('2026-11-02T10:00:00Z'), f: 'PRIECINOK' })
    }));
    const log = { toasty: [], stavy: [], vetvy: [], naplanovane: 0, casovace: [], zavrete: 0 };
    const cloudSubor = { id: 'subor-tablet', createdTime: '2026-11-03T10:00:00Z' };
    const stavEl = { textContent: '', title: '', classList: { remove() {}, add(c) { log.stavy.push(c); } } };
    const ctx = {
        console: { log() {}, warn() {}, error() {} },
        localStorage: { getItem: k => (data.has(k) ? data.get(k) : null), setItem: (k, v) => { data.set(k, String(v)); }, removeItem: k => { data.delete(k); } },
        document: { getElementById: id => (id === 'cloud-status' ? stavEl : null) },
        confirm: () => true,
        setTimeout: (fn, ms) => { log.casovace.push(ms); },
        location: { reload() {} },
        _driveNajdiNajnovsiSubor: async () => cloudSubor,
        _driveStiahniSubor: async () => JSON.parse(JSON.stringify(cloudData)),
        _aktualizujUiPoSync: () => { log.vetvy.push('prekreslenie'); },
        ukazToast: t => { log.toasty.push(t); },
        _spustiAutoPush: () => { log.vetvy.push('push'); },
        _zobrazKonfliktDialog: () => { log.vetvy.push('konflikt'); },
        _tichoZlucSCloudom: () => { log.vetvy.push('tiche-zlucenie'); },
        _naplanujAutoPush: () => { log.naplanovane++; },
        _zatvorModal: () => { log.zavrete++; }
    };
    vm.createContext(ctx);
    const mena = ['_skusPullOnOpen', '_vyriesKonflikt', '_porovnajMeta', '_nacitajLastSyncSubor', '_ulozLastSyncSubor',
        '_cloudStarsiPodlaDat', '_ulozPoistnuKopiuPredPrvouSync', '_lokalCakaNaZalohu', '_maxModifiedAt', '_nacitajLastSync',
        '_ulozLastSync', '_nacitajMeta', '_ulozMeta', '_aplikujZalohu', 'oznacZmeneny', 'aktualizujCloudStatus',
        '_textZachovanySupis'];
    const zApp = meno => {
        const m = appJs.match(new RegExp('(?:async\\s+)?function ' + meno + '\\([\\s\\S]*?\\r?\\n\\}(?:\\r?\\n|$)'));
        if (!m) throw new Error('V app.js sa nenašla funkcia ' + meno);
        return m[0];
    };
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'archivLogika.js'), 'utf8'), ctx);
    vm.runInContext('let katalog = []; let archiv = JSON.parse(localStorage.getItem("easycena_archiv"));\n' +
        'let driveAccessToken = "TOKEN"; let _pullOnOpenSpustenyRaz = false; let _autopushBezi = false;\n' +
        mena.map(zApp).join('\n'), ctx);
    return {
        log, cloudSubor,
        archiv: () => JSON.parse(data.get('easycena_archiv')),
        meta: () => JSON.parse(data.get('easycena_meta')).modifiedAt,
        lastSync: () => Number(data.get('easycena_last_sync_ms')),
        pullPriOtvoreni: () => vm.runInContext('_skusPullOnOpen()', ctx),
        stiahnutCloud: () => {
            ctx.__cloud = JSON.parse(JSON.stringify(cloudData)); ctx.__subor = cloudSubor;
            ctx.__overlay = { querySelector: () => ({ innerHTML: '' }) };
            return vm.runInContext('_vyriesKonflikt("cloud", __cloud, __overlay, __subor)', ctx);
        }
    };
}
const cloudZaloha = cloudArchiv => ({ katalog: [], archiv: cloudArchiv, profil: null,
    _meta: { modifiedAt: { archiv: 3000, _sync: 3001 }, deviceLabel: 'Tablet' } });
const TEXT_ZACHOVANY = 'Súpis prác pri 1 ponuke ostal zachovaný; v zálohe z iného zariadenia chýbal.';

test('A10 Scenár T7: po poistke má záznam X súpis s množstvom zo súpisu', async () => {
    const { telefon, cloud } = scenarT7();
    // a) čistá funkcia
    const v = L.doplnSupisyZLokalu(zmraz(kopia(cloud)), zmraz(kopia(telefon)));
    assert.strictEqual(v.doplnene, 1);
    assert.strictEqual(v.archiv.length, 1);
    assert.strictEqual(v.archiv[0].supis.polozky[0].mnozstvo, '5', 'súpis s množstvom 5 ostal');
    assert.strictEqual(v.archiv[0].polozky[0].mnozstvo, '2', 'ponuka ostala z cloudu');
    assert.strictEqual(v.archiv[0].meno, 'Ján Testovací (opravené na tablete)', 'zmena z tabletu platí');
    assert.strictEqual(v.archiv[0].obsahujeSupis, true);

    // b) telefón bez vlastných zmien otvorí appku: čisté stiahnutie cez skutočné _skusPullOnOpen
    let t = syncProstredie(telefon, cloudZaloha(cloud), false);
    await t.pullPriOtvoreni();
    assert.deepStrictEqual(t.log.vetvy, ['prekreslenie'], 'išlo o čisté stiahnutie (bez konfliktu a zlúčenia)');
    assert.strictEqual(t.archiv()[0].supis.polozky[0].mnozstvo, '5', 'po stiahnutí má X na telefóne súpis');
    assert.strictEqual(t.archiv()[0].meno, 'Ján Testovací (opravené na tablete)');
    assert.ok(t.meta().archiv > t.lastSync(), 'doplnený stav čaká na odoslanie do Drive');
    assert.strictEqual(t.log.naplanovane, 1, 'odoslanie do Drive je naplánované');
    assert.ok(t.log.toasty.includes(TEXT_ZACHOVANY), 'hlásenie o zachovanom súpise');
    assert.notStrictEqual(t.log.stavy[t.log.stavy.length - 1], 'ok', 'stav cloudu nesmie ostať „ok“');

    // c) okno konfliktu → „Stiahnuť cloud verziu“ cez skutočné _vyriesKonflikt
    t = syncProstredie(telefon, cloudZaloha(cloud), true);
    await t.stiahnutCloud();
    assert.strictEqual(t.archiv()[0].supis.polozky[0].mnozstvo, '5', 'po voľbe cloudu má X súpis');
    assert.ok(t.meta().archiv > t.lastSync(), 'doplnený stav čaká na odoslanie do Drive');
    assert.strictEqual(t.log.naplanovane, 1);
    assert.ok(t.log.toasty.includes(TEXT_ZACHOVANY), 'hlásenie o zachovanom súpise');
    assert.notStrictEqual(t.log.stavy[t.log.stavy.length - 1], 'ok', 'stav cloudu nesmie ostať „ok“');
    assert.deepStrictEqual(t.log.casovace, [6000], 'reštart až po 6 s, aby sa hlásenie dalo prečítať');
});

test('A11 Záznam zmazaný v cloude sa lokálne nevráti', () => {
    const { telefon, cloud } = scenarT7();
    const lenLokal = Object.assign(kopia(telefon[0]), { id: 777, cislo: 'CP-2026-777' }); // má súpis, v cloude zmazaný
    const v = L.doplnSupisyZLokalu(zmraz(kopia(cloud)), zmraz([kopia(telefon[0]), lenLokal]));
    assert.strictEqual(v.archiv.length, 1, 'záznam len v lokále sa nepridal');
    assert.ok(!v.archiv.some(z => z.id === 777));
    assert.strictEqual(v.doplnene, 1);
    // záznam len v cloude ostane bez zmeny
    const lenCloud = zmraz({ id: 888, cislo: 'CP-2026-888', modifiedAt: 10 });
    const w = L.doplnSupisyZLokalu([lenCloud], zmraz(kopia(telefon)));
    assert.deepStrictEqual(w.archiv, [lenCloud]);
    assert.strictEqual(w.doplnene, 0);
});

test('A12 Oba záznamy majú súpis: ostane ten s novším supis.modifiedAt', () => {
    const { telefon } = scenarT7();
    const lokalny = kopia(telefon[0]); lokalny.supis.modifiedAt = 7000; lokalny.supis.cislo = 'LOKÁLNY SÚPIS';
    const cloudovy = kopia(telefon[0]); cloudovy.supis.modifiedAt = 4000; cloudovy.supis.cislo = 'CLOUDOVÝ SÚPIS';
    cloudovy.meno = 'Meno z cloudu';
    zmraz(lokalny); zmraz(cloudovy);
    let v = L.doplnSupisyZLokalu([cloudovy], [lokalny]);           // lokálny súpis je novší
    assert.strictEqual(v.archiv[0].supis.cislo, 'LOKÁLNY SÚPIS');
    assert.strictEqual(v.archiv[0].meno, 'Meno z cloudu', 'ponuka ostala z cloudu');
    assert.strictEqual(v.doplnene, 1, 'súpis vymenený za novší');
    v = L.doplnSupisyZLokalu([lokalny], [cloudovy]);               // cloudový súpis je novší
    assert.strictEqual(v.archiv[0].supis.cislo, 'LOKÁLNY SÚPIS');
    assert.strictEqual(v.doplnene, 0, 'novší súpis už v cloude je — nič sa nedopĺňa');
});

test('A13 Cloud aj lokál bez súpisu: doplnene 0, pole rovnaké, správanie ako doteraz', async () => {
    const lokal = zmraz([{ id: 1, cislo: 'A', modifiedAt: 10 }, { id: 2, cislo: 'B', modifiedAt: 20 }]);
    const cloudArr = zmraz([{ id: 2, cislo: 'B2', modifiedAt: 30 }, { id: 3, cislo: 'C', modifiedAt: 40 }]);
    const v = L.doplnSupisyZLokalu(cloudArr, lokal);
    assert.strictEqual(v.doplnene, 0);
    assert.deepStrictEqual(v.archiv, cloudArr);
    assert.deepStrictEqual(L.doplnSupisyZLokalu(undefined, lokal), { archiv: [], doplnene: 0 });

    // Celý tok bez súpisu: zapíše sa presne cloudová záloha, bez novej zmeny a s „ok“
    const { telefon, cloud } = scenarT7();
    const telefonBezSupisu = [L.odstranSupisoveKluce(telefon[0])];
    const cloudData = cloudZaloha(cloud);
    let t = syncProstredie(telefonBezSupisu, cloudData, false);
    await t.pullPriOtvoreni();
    assert.deepStrictEqual(t.archiv(), cloud, 'archív = presne cloud');
    assert.deepStrictEqual(t.meta(), cloudData._meta.modifiedAt, 'žiadna nová zmena');
    assert.strictEqual(t.log.naplanovane, 0);
    assert.deepStrictEqual(t.log.toasty, ['☁️ Stiahnuté novšie zmeny zo zariadenia Tablet']);
    assert.strictEqual(t.log.stavy[t.log.stavy.length - 1], 'ok');

    t = syncProstredie(telefonBezSupisu, cloudData, true);
    await t.stiahnutCloud();
    assert.deepStrictEqual(t.archiv(), cloud);
    assert.deepStrictEqual(t.meta(), cloudData._meta.modifiedAt);
    assert.strictEqual(t.log.naplanovane, 0);
    assert.deepStrictEqual(t.log.toasty, ['☁️ Stiahnuté z cloudu — reštartujem']);
    assert.strictEqual(t.log.stavy[t.log.stavy.length - 1], 'ok');
    assert.deepStrictEqual(t.log.casovace, [1500], 'reštart po 1,5 s ako doteraz');
});

test('A14 doplnSupisyZLokalu nemení vstupy (zmrazené objekty)', () => {
    const { telefon, cloud } = scenarT7();
    const c = zmraz(kopia(cloud));
    const l = zmraz(kopia(telefon));
    const cPred = kopia(c), lPred = kopia(l);
    const v = L.doplnSupisyZLokalu(c, l);
    assert.deepStrictEqual(c, cPred);
    assert.deepStrictEqual(l, lPred);
    assert.notStrictEqual(v.archiv, c, 'vracia nové pole');
    assert.ok(!c[0].supis, 'cloudový záznam ostal bez súpisu');
    // archivLogika.js nebeží v 'use strict' — zápis do zmrazeného objektu by sa
    // potichu ignoroval. Preto aj nezmrazené kópie: po volaní musia byť rovnaké.
    const c2 = kopia(cPred), l2 = kopia(lPred);
    L.doplnSupisyZLokalu(c2, l2);
    assert.deepStrictEqual(c2, cPred, 'cloudový vstup sa nezmenil');
    assert.deepStrictEqual(l2, lPred, 'lokálny vstup sa nezmenil');
});

(async () => {
    let preslo = 0;
    const chyby = [];
    for (const [nazov, fn] of testy) {
        try { await fn(); preslo++; console.log(`OK    ${nazov}`); }
        catch (e) { chyby.push(nazov); console.log(`CHYBA ${nazov}\n      ${e.message}`); }
    }
    console.log(`\nVýsledok: ${preslo} prešlo, ${chyby.length} zlyhalo.`);
    if (chyby.length) process.exit(1);
})();
