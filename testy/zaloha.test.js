// Testy zálohy a obnovy (K7): logá značiek a počítadlo číslovania — bez knižníc.
// Spustenie: node testy/zaloha.test.js
// app.js sa v Node celý načítať nedá (potrebuje stránku). Potrebné funkcie z neho
// vyberieme ako text a spustíme v oddelenom prostredí s napodobeným úložiskom
// (localStorage) a napodobenými oknami (confirm, alert, súbor, Drive). Skúša sa
// teda skutočný kód appky, nie jeho kópia. Skutočný prehliadač a Disk Google
// tento test nenahrádza.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

// Text funkcie z app.js (od „function meno(“ po prvú zátvorku } na začiatku riadku).
function vyberFunkciu(meno) {
    const m = app.match(new RegExp('(?:async\\s+)?function ' + meno + '\\([\\s\\S]*?\\r?\\n\\}(?:\\r?\\n|$)'));
    if (!m) throw new Error('V app.js sa nenašla funkcia ' + meno);
    return m[0];
}
// Časť app.js so správou lôg značiek (zoznam, pridanie, zmazanie).
function vyberUsek(od, po) {
    const a = app.indexOf(od);
    const b = app.indexOf(po, a);
    if (a < 0 || b < 0) throw new Error('V app.js sa nenašiel úsek od: ' + od);
    return app.slice(a, b);
}

const FUNKCIE = ['vyberPlatneZnacky', 'platnePocitadloPonuk', 'vytvorDataZalohy', '_aplikujZalohu',
    'obnovitZalohu', '_stiahniAObnovZoDrive', '_nacitajMeta', '_ulozMeta', 'nacitajDeviceLabel',
    'oznacZmeneny', '_maxModifiedAt', '_nacitajLastSync', '_ulozLastSync', '_escapeHtml'];
const KOD = 'let katalog = []; let archiv = [];\n' +
    FUNKCIE.map(vyberFunkciu).join('\n') + '\n' +
    vyberUsek('let ulozeneZnacky = ', '// CLOUD ZÁLOHA — GOOGLE DRIVE INTEGRÁCIA');

// Oddelené prostredie: vlastné úložisko, záznam hlásení, napodobený súbor a Drive.
// plneNa = kľúče, pri ktorých zápis zlyhá ako pri plnom úložisku.
function prostredie(pociatocne, plneNa) {
    const data = new Map(Object.entries(pociatocne || {}));
    const localStorage = {
        getItem: k => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => {
            if ((plneNa || []).includes(k)) {
                const e = new Error('Úložisko je plné (napodobené)'); e.name = 'QuotaExceededError'; throw e;
            }
            data.set(k, String(v));
        },
        removeItem: k => { data.delete(k); },
        clear: () => { data.clear(); }
    };
    const log = { alerty: [], toasty: [], reload: 0, casovace: [], pridajZnacku: null, driveText: null };
    const prvky = {
        'nova-znacka-nazov': { value: '' },
        'nova-znacka-logo': { files: [], value: '' },
        'pridat-znacku-btn': { addEventListener: (typ, fn) => { log.pridajZnacku = fn; } }
    };
    const ctx = {
        console: { log() {}, warn() {}, error() {} },
        localStorage,
        document: {
            getElementById: id => prvky[id] || null,   // zoznam značiek na stránke nie je → nič sa nekreslí
            createElement: () => ({ getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/png;base64,Tk9WRQ==' })
        },
        FileReader: class {
            readAsDataURL(subor) { this.onload({ target: { result: subor.obsah } }); }
            readAsText(subor) { this.onload({ target: { result: subor.obsah } }); }
        },
        Image: class { set src(v) { this.width = 800; this.height = 400; this.onload(); } },
        confirm: () => true,
        alert: t => { log.alerty.push(t); },
        location: { reload: () => { log.reload++; } },
        setTimeout: (fn, ms) => { log.casovace.push({ fn, ms }); },
        fetch: async () => ({ ok: true, json: async () => JSON.parse(log.driveText) }),
        ukazToast: t => { log.toasty.push(t); },
        _zatvorModal: () => {},
        DRIVE_API_BASE: 'https://drive.invalid',
        driveAccessToken: 'TOKEN-TEST'
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(KOD, ctx);
    const spusti = kod => vm.runInContext(kod, ctx);
    return {
        ctx, data, log, prvky, spusti,
        // Výslovná obnova zo súboru presne ako po výbere súboru v Nastaveniach
        obnovZoSuboru(text) {
            ctx.__udalost = { target: { files: [{ obsah: text }], value: 'zaloha.json' } };
            spusti('obnovitZalohu(__udalost)');
        },
        // Výslovná obnova zo zoznamu záloh v Drive (klik na zálohu + potvrdenie)
        async obnovZDrive(text) {
            log.driveText = text;
            ctx.__overlay = { querySelector: () => ({ innerHTML: '' }) };
            await spusti('_stiahniAObnovZoDrive(__overlay, "ID-SUBORU", "easycena_zaloha.json")');
        }
    };
}

// Objekty z iného prostredia porovnávame cez JSON (iné prototypy).
const zJson = o => JSON.parse(JSON.stringify(o));
function zmraz(o) {
    if (o && typeof o === 'object') { Object.values(o).forEach(zmraz); Object.freeze(o); }
    return o;
}

// --- Testovacie dáta -------------------------------------------------------------
const ZNACKA_A = { id: 1764000000001, nazov: 'MDV', logoBase64: 'data:image/png;base64,QUFB' };
const ZNACKA_B = { id: 1764000000002, nazov: 'Daikin', logoBase64: 'data:image/jpeg;base64,QkJC' };
const ZAZNAM_SO_SUPISOM = {
    id: 1001, cislo: 'CP-2026-001', meno: 'Ján Testovací', znackaId: String(ZNACKA_A.id), datum: '1. 11. 2026',
    sumaZobrazena: '20.00', modifiedAt: 2000,
    polozky: [{ typRiadku: 'polozka', nazov: 'Montáž', cena: '10', mnozstvo: '2' }],
    obsahujeSupis: true,
    supis: { rezimSupisPrac: true, cislo: 'CP-2026-001', polozky: [{ typRiadku: 'polozka', nazov: 'Montáž', cena: '10', mnozstvo: '5' }],
             datum: '2. 11. 2026', sumaZobrazena: '50.00', modifiedAt: 2000 }
};
const ZAZNAM_BEZ = { id: 1002, cislo: 'CP-2026-002', meno: 'Eva', polozky: [], modifiedAt: 1500 };
const SEDEM = ['easycena_katalog', 'easycena_archiv', 'easycena_profil', 'easycena_logo', 'easycena_podpis',
    'easycena_znacky', 'pocitadloPonuk'];

function plneUlozisko() {
    return {
        easycena_katalog: JSON.stringify([{ kategoria: 'praca', nazov: 'Montáž', mj: 'hod', cena: 10 }]),
        easycena_archiv: JSON.stringify([ZAZNAM_SO_SUPISOM, ZAZNAM_BEZ]),
        easycena_profil: JSON.stringify({ firma: 'Firma s.r.o.', sablonaCisla: 'CP-{ROK}-{CISLO}' }),
        easycena_logo: 'data:image/png;base64,TE9HTw==',
        easycena_podpis: 'data:image/png;base64,UE9EUElT',
        easycena_znacky: JSON.stringify([ZNACKA_A, ZNACKA_B]),
        pocitadloPonuk: JSON.stringify({ rok: 2026, pocet: 41 }),
        easycena_meta: JSON.stringify({ modifiedAt: { archiv: 5000, katalog: 4000, profil: 3000 } })
    };
}
// Záloha z plne naplneného zariadenia (text ako v súbore / v Drive)
function zalohaZPlnehoZariadenia() {
    return prostredie(plneUlozisko()).spusti('vytvorDataZalohy()');
}
const sedemKlucov = env => SEDEM.map(k => [k, env.data.get(k)]);
const USPECH_SUBOR = 'Dáta boli úspešne obnovené zo zálohy. Aplikácia sa teraz reštartuje.';

// --- Testy -------------------------------------------------------------------------
const testy = [];
function test(nazov, fn) { testy.push([nazov, fn]); }

test('Z1 Obeh: záloha → vymazanie → výslovná obnova (súbor aj Drive) vráti všetkých 7 kľúčov', async () => {
    for (const cesta of ['súbor', 'Drive']) {
        const env = prostredie(plneUlozisko());
        const pred = sedemKlucov(env);
        const text = env.spusti('vytvorDataZalohy()');
        const zaloha = JSON.parse(text);
        assert.deepStrictEqual(zaloha.znacky, [ZNACKA_A, ZNACKA_B], 'záloha obsahuje značky');
        assert.deepStrictEqual(zaloha.pocitadloPonuk, { rok: 2026, pocet: 41 }, 'záloha obsahuje skutočné počítadlo');
        assert.ok('pocitadlo' in zaloha, 'starý kľúč pocitadlo ostal');
        assert.strictEqual(zaloha._meta.schemaVersion, 2);

        env.data.clear();                                         // vymazané zariadenie
        if (cesta === 'súbor') {
            env.obnovZoSuboru(text);
            assert.deepStrictEqual(env.log.alerty, [USPECH_SUBOR], 'hlásenie o úspechu (súbor)');
            assert.strictEqual(env.log.reload, 1, 'reštart po obnove zo súboru');
        } else {
            await env.obnovZDrive(text);
            assert.deepStrictEqual(env.log.alerty, [], 'žiadne upozornenie (Drive)');
            assert.ok(env.log.toasty.some(t => t.includes('Záloha obnovená')), 'hlásenie o úspechu (Drive)');
            assert.ok(env.log.casovace.length === 1, 'reštart naplánovaný (Drive)');
        }
        assert.deepStrictEqual(sedemKlucov(env), pred, `po obnove (${cesta}) je všetkých 7 kľúčov rovnakých`);
        const zaznam = JSON.parse(env.data.get('easycena_archiv'))[0];
        assert.strictEqual(zaznam.supis.polozky[0].mnozstvo, '5', 'súpis v archíve ostal');
    }
});

test('Z2 Záloha bez kľúča znacky (staršia verzia): lokálne značky aj počítadlo ostanú', () => {
    const stara = JSON.parse(zalohaZPlnehoZariadenia());
    delete stara.znacky;
    delete stara.pocitadloPonuk;
    stara._meta.schemaVersion = 1;
    const env = prostredie({ easycena_znacky: JSON.stringify([ZNACKA_B]), pocitadloPonuk: JSON.stringify({ rok: 2026, pocet: 7 }) });
    env.obnovZoSuboru(JSON.stringify(stara));
    assert.strictEqual(env.data.get('easycena_znacky'), JSON.stringify([ZNACKA_B]));
    assert.strictEqual(env.data.get('pocitadloPonuk'), JSON.stringify({ rok: 2026, pocet: 7 }));
    assert.deepStrictEqual(env.log.alerty, [USPECH_SUBOR]);
});

test('Z3 Záloha s prázdnym poľom znacky: po výslovnej obnove sú značky prázdne', () => {
    const zaloha = JSON.parse(zalohaZPlnehoZariadenia());
    zaloha.znacky = [];
    const env = prostredie({ easycena_znacky: JSON.stringify([ZNACKA_A, ZNACKA_B]) });
    const v = env.ctx._aplikujZalohu(zaloha, { obnova: true });
    assert.strictEqual(v.znackyNeulozene, false);
    assert.strictEqual(env.data.get('easycena_znacky'), '[]');
    assert.deepStrictEqual(zJson(env.spusti('ulozeneZnacky')), [], 'aj zoznam v pamäti');
});

test('Z4 Synchronizácia (bez obnova: true) značky ani počítadlo nemení', () => {
    const zaloha = JSON.parse(zalohaZPlnehoZariadenia());     // má A+B a {2026, 41}
    const lokalneZnacky = JSON.stringify([{ id: 9, nazov: 'Lokálna', logoBase64: 'data:image/png;base64,TE9L' }]);
    const lokalnePocitadlo = JSON.stringify({ rok: 2026, pocet: 3 });
    for (const moznosti of [undefined, {}, { obnova: 'true' }, { obnova: 1 }]) {
        const env = prostredie({ easycena_znacky: lokalneZnacky, pocitadloPonuk: lokalnePocitadlo });
        env.ctx._aplikujZalohu(zaloha, moznosti);
        assert.strictEqual(env.data.get('easycena_znacky'), lokalneZnacky, 'značky ostali: ' + JSON.stringify(moznosti));
        assert.strictEqual(env.data.get('pocitadloPonuk'), lokalnePocitadlo, 'počítadlo ostalo: ' + JSON.stringify(moznosti));
        assert.strictEqual(env.data.get('easycena_archiv'), JSON.stringify(zaloha.archiv), 'archív sa zapísal ako doteraz');
    }
    // V app.js: obnova: true LEN pri dvoch výslovných obnovách, tri synchronizačné volania bez nej.
    // Komentáre sa nerátajú (rovnako ako v testy/poistka.test.js).
    const kod = app.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
    const volania = kod.match(/_aplikujZalohu\(/g).length - 1;          // bez samotnej definície
    assert.strictEqual(volania, 5, '_aplikujZalohu sa volá na piatich miestach');
    assert.strictEqual((kod.match(/obnova: true/g) || []).length, 2, 'obnova: true je v app.js presne dvakrát');
    for (const meno of ['obnovitZalohu', '_stiahniAObnovZoDrive']) {
        assert.ok(/_aplikujZalohu\(data, \{ obnova: true \}\)/.test(vyberFunkciu(meno)), meno + ' volá výslovnú obnovu');
    }
    for (const meno of ['_tichoZlucSCloudom', '_skusPullOnOpen', '_vyriesKonflikt']) {
        const text = vyberFunkciu(meno);
        assert.ok(text.includes('_aplikujZalohu('), meno + ' volá _aplikujZalohu');
        assert.ok(!text.includes('obnova'), meno + ' nesmie volať výslovnú obnovu');
    }
});

test('Z5 Poškodené položky značiek sa vynechajú, platné ostanú', () => {
    const vstup = zmraz([
        { nazov: 'Bez id', logoBase64: 'data:image/png;base64,AA' },
        { id: '', nazov: 'Prázdne id', logoBase64: 'data:image/png;base64,AA' },
        { id: 2, nazov: 123, logoBase64: 'data:image/png;base64,AA' },
        { id: 3, nazov: 'Zlé logo', logoBase64: 'javascript:alert(1)' },
        { id: 4, nazov: 'Bez loga' },
        { id: 5, nazov: 'Logo nie je text', logoBase64: { a: 1 } },
        null, 'text', 42, [1, 2],
        ZNACKA_A, ZNACKA_B
    ]);
    const env = prostredie({});
    assert.deepStrictEqual(zJson(env.ctx.vyberPlatneZnacky(vstup)), [ZNACKA_A, ZNACKA_B]);
    assert.deepStrictEqual(zJson(env.ctx.vyberPlatneZnacky('nie je pole')), []);
    assert.deepStrictEqual(zJson(env.ctx.vyberPlatneZnacky(undefined)), []);
    // aj cez výslovnú obnovu
    const zaloha = JSON.parse(zalohaZPlnehoZariadenia());
    zaloha.znacky = JSON.parse(JSON.stringify(vstup));
    env.ctx._aplikujZalohu(zaloha, { obnova: true });
    assert.strictEqual(env.data.get('easycena_znacky'), JSON.stringify([ZNACKA_A, ZNACKA_B]));
});

test('Z6 Neplatné pocitadloPonuk sa nezapíše, platné áno', () => {
    const lokalne = JSON.stringify({ rok: 2026, pocet: 41 });
    const neplatne = ['text', 12, null, [2026, 3], {}, { pocet: 3 }, { rok: 2026 }, { rok: 2026, pocet: -1 },
        { rok: '2026', pocet: 3 }, { rok: 2026, pocet: '3' }, { rok: 2026.5, pocet: 1 }, { rok: 2026, pocet: 1.5 }];
    for (const hodnota of neplatne) {
        const env = prostredie({ pocitadloPonuk: lokalne });
        assert.strictEqual(env.ctx.platnePocitadloPonuk(hodnota), null, 'neplatné: ' + JSON.stringify(hodnota));
        env.ctx._aplikujZalohu({ pocitadloPonuk: hodnota }, { obnova: true });
        assert.strictEqual(env.data.get('pocitadloPonuk'), lokalne, 'ostalo lokálne pri: ' + JSON.stringify(hodnota));
    }
    const env = prostredie({ pocitadloPonuk: lokalne });
    env.ctx._aplikujZalohu({ pocitadloPonuk: { rok: 2027, pocet: 0, navyse: 'x' } }, { obnova: true });
    assert.strictEqual(env.data.get('pocitadloPonuk'), JSON.stringify({ rok: 2027, pocet: 0 }), 'platné sa zapíše (len rok a pocet)');
});

test('Z7 V zálohe nie je nič z prihlásenia a synchronizácie (ani hodnota tokenu)', () => {
    const tajne = {
        easycena_drive_token: JSON.stringify({ access_token: 'TAJNY-TOKEN-123', expiresAt: 1764999999999 }),
        easycena_drive_email: 'niekto@example.com',
        easycena_drive_folder_id: 'PRIECINOK-XYZ',
        easycena_drive_last_backup: '1764000000111',
        easycena_last_sync_ms: '1764000000222',
        easycena_last_sync_file: JSON.stringify({ id: 'SUBOR-ABC', t: 1, f: 'PRIECINOK-XYZ' }),
        easycena_pred_prvou_sync: JSON.stringify({ cas: 1, archiv: [{ id: 'POISTNA-KOPIA' }], katalog: [] }),
        // A7: rozpracovaná ponuka a vzhľad do zálohy nejdú
        easycena_rozpracovana: JSON.stringify({ cislo: 'ROZPRACOVANA-XYZ' }),
        theme: 'light'
    };
    const env = prostredie(Object.assign(plneUlozisko(), tajne));
    const text = env.spusti('vytvorDataZalohy()');
    for (const kluc of Object.keys(tajne)) assert.ok(!text.includes(kluc), 'v zálohe je kľúč ' + kluc);
    for (const hodnota of ['TAJNY-TOKEN-123', 'niekto@example.com', 'PRIECINOK-XYZ', 'SUBOR-ABC', '1764000000111',
        '1764000000222', 'POISTNA-KOPIA', 'ROZPRACOVANA-XYZ']) {
        assert.ok(!text.includes(hodnota), 'v zálohe je hodnota ' + hodnota);
    }
    assert.deepStrictEqual(Object.keys(JSON.parse(text)).sort(),
        ['_meta', 'archiv', 'katalog', 'logo', 'nastavenia', 'pocitadlo', 'pocitadloPonuk', 'podpis', 'profil', 'znacky'],
        'záloha má len tieto kľúče');
});

test('Z8 Pridanie aj zmazanie značky posunie _meta.modifiedAt.znacky (naplánuje zálohu)', () => {
    const env = prostredie({
        easycena_meta: JSON.stringify({ modifiedAt: { archiv: 5000 } }),
        easycena_last_sync_ms: '5000'
    });
    const znacky = () => JSON.parse(env.data.get('easycena_znacky') || '[]');
    const casZnacky = () => JSON.parse(env.data.get('easycena_meta')).modifiedAt.znacky;
    assert.strictEqual(casZnacky(), undefined);

    // Pridanie: skutočná obsluha tlačidla „Pridať značku“ z app.js
    env.prvky['nova-znacka-nazov'].value = 'MDV';
    env.prvky['nova-znacka-logo'].files = [{ obsah: 'data:image/png;base64,UE9WT0RORQ==' }];
    assert.strictEqual(typeof env.log.pridajZnacku, 'function', 'tlačidlo Pridať značku má obsluhu');
    env.log.pridajZnacku();
    assert.strictEqual(znacky().length, 1, 'značka pribudla');
    assert.strictEqual(znacky()[0].nazov, 'MDV');
    const poPridani = casZnacky();
    assert.ok(typeof poPridani === 'number' && poPridani > 5000, 'pridanie posunulo modifiedAt.znacky nad poslednú synchronizáciu');

    // Zmazanie: skutočné window.zmazatZnacku z app.js (confirm = áno)
    env.spusti('zmazatZnacku(' + znacky()[0].id + ')');
    assert.strictEqual(znacky().length, 0, 'značka zmizla');
    assert.ok(casZnacky() > poPridani, 'zmazanie posunulo modifiedAt.znacky ešte vyššie');
    assert.deepStrictEqual(env.log.alerty, [], 'bez chybových hlásení');
});

test('Z9 Plné úložisko pri značkách: ostatné kľúče obnovené, volajúci aj používateľ sa to dozvedia', async () => {
    const text = zalohaZPlnehoZariadenia();
    const pred = new Map(sedemKlucov(prostredie(plneUlozisko())));
    const stare = JSON.stringify([{ id: 7, nazov: 'Staré', logoBase64: 'data:image/png;base64,U1RBUkU=' }]);
    const overOstatne = env => {
        for (const k of SEDEM.filter(k => k !== 'easycena_znacky')) {
            assert.strictEqual(env.data.get(k), pred.get(k), 'obnovený kľúč ' + k);
        }
        assert.strictEqual(env.data.get('easycena_znacky'), stare, 'značky v zariadení ostali pôvodné');
    };

    // a) priamo: návratová hodnota
    let env = prostredie({ easycena_znacky: stare }, ['easycena_znacky']);
    const v = env.ctx._aplikujZalohu(JSON.parse(text), { obnova: true });
    assert.strictEqual(v.znackyNeulozene, true, 'volajúci dostane znackyNeulozene: true');
    overOstatne(env);

    // b) obnova zo súboru: upozornenie namiesto hlásenia o úspechu
    env = prostredie({ easycena_znacky: stare }, ['easycena_znacky']);
    env.obnovZoSuboru(text);
    assert.strictEqual(env.log.alerty.length, 1);
    assert.ok(env.log.alerty[0].includes('logá značiek výrobcov sa zo zálohy neuložili'), 'súbor: upozornenie na logá');
    assert.ok(!env.log.alerty[0].includes('úspešne'), 'súbor: úspech sa nehlási');
    assert.strictEqual(env.log.reload, 1);
    overOstatne(env);

    // c) obnova zo zoznamu záloh v Drive: upozornenie, žiadny toast o úspechu
    env = prostredie({ easycena_znacky: stare }, ['easycena_znacky']);
    await env.obnovZDrive(text);
    assert.strictEqual(env.log.alerty.length, 1);
    assert.ok(env.log.alerty[0].includes('logá značiek výrobcov sa zo zálohy neuložili'), 'Drive: upozornenie na logá');
    assert.deepStrictEqual(env.log.toasty, [], 'Drive: úspech sa nehlási');
    assert.strictEqual(env.log.reload, 1);
    overOstatne(env);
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
