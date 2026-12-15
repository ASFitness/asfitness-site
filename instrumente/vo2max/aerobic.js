// ASFitness · VO2MAX — GENERAT de asfitness-app/scripts/build-calculator.mjs (2026-12-15 14:45) din src/fitness/aerobic.ts. NU edita aici.
(function (root) {
// ASFitness — VO2MAX ȘI CONDIȚIA AEROBĂ (15 dec 2026). RN-free: același cod rulează în aplicație și pe site
// (scripts/build-calculator.mjs îl transformă în asfitness-site/instrumente/vo2max/aerobic.js).
//
// Formule — fiecare verificată cu publicația originală:
//   [COOPER]   Cooper KH. JAMA 1968;203:201–204 — 12 min: VO2max = (m − 504,9) / 44,73; 1,5 mile: 3,5 + 483 / minute
//   [BANGSBO]  Bangsbo J, Iaia FM, Krustrup P. Sports Med 2008;38:37–51 — Yo-Yo IR1: 36,4 + 0,0084·m; IR2: 45,3 + 0,0136·m
//              (regresii obținute pe bărbați; la femei: estimare orientativă)
//   [LEGER]    Léger L, Mercier D. Sports Med 1984;1:13–24 — costul alergării ≈ 3,5 ml/kg/min pentru fiecare km/h → VO2max ≈ 3,5 × VAM;
//              VAMEVAL: Cazorla G, Léger L 1993 (palier final = viteza aerobă maximă, VAM / MAS)
//   [BUCHHEIT] Buchheit M. J Strength Cond Res 2008;22:365–374 — 30-15 IFT:
//              VO2max = 28,3 − 2,15·G − 0,741·A − 0,0357·G_kg + 0,0586·A·VIFT + 1,03·VIFT (G = 1 bărbat, 2 femeie)
//              (VIFT ≠ VAM: VIFT e de obicei cu 2–5 km/h mai mare)
//   [KLINE]    Kline GM et al. Med Sci Sports Exerc 1987;19:253–259 — Rockport 1 milă mers:
//              132,853 − 0,0769·lb − 0,3877·ani + 6,315·sex − 3,2649·minute − 0,1565·puls (sex 1 = bărbat, 0 = femeie)
//   [EBBELING] Ebbeling CB et al. Med Sci Sports Exerc 1991;23:966–973 — mers pe bandă 4 min la 5% pantă:
//              15,1 + 21,8·mph − 0,327·puls − 0,263·mph·ani + 0,00504·puls·ani + 5,98·sex
//   [MCARDLE]  McArdle WD et al. Med Sci Sports 1972;4:182–186 — Queens College step test (41,3 cm, 3 min):
//              bărbați 111,33 − 0,42·puls; femei 65,81 − 0,1847·puls
//   [FRIEND]   Kaminsky LA et al. Mayo Clin Proc 2022;97:285–293, Tabelul 2 (bandă, 16.278 de teste de laborator, adulți sănătoși
//              20–89 ani) — percentilele de mai jos. Valorile estimate pe teren se compară orientativ.
//   [STOLEN]   Stølen T et al. Sports Med 2005;35:501–536 — fotbaliști de elită (jucători de câmp): VO2max ≈ 50–75 ml/kg/min.
const FIELD_LIMITS = {
    distance: { min: 40, max: 5000, step: 10, label: { ro: 'Distanța', en: 'Distance' }, unit: 'm' },
    speed: { min: 8, max: 25, step: 0.5, label: { ro: 'Viteza ultimului palier terminat', en: 'Last completed stage speed' }, unit: 'km/h' },
    walkSpeed: { min: 3.2, max: 7.2, step: 0.1, label: { ro: 'Viteza de mers', en: 'Walking speed' }, unit: 'km/h' },
    min: { min: 5, max: 30, step: 1, label: { ro: 'Timp — minute', en: 'Time — minutes' }, unit: 'min' },
    sec: { min: 0, max: 59, step: 1, label: { ro: 'secunde', en: 'seconds' }, unit: 's' },
    hr: { min: 40, max: 220, step: 1, label: { ro: 'Pulsul la final', en: 'Heart rate at the end' }, unit: 'bpm' },
    kg: { min: 35, max: 250, step: 0.1, label: { ro: 'Greutatea', en: 'Body weight' }, unit: 'kg' },
    vo2: { min: 10, max: 95, step: 0.1, label: { ro: 'VO2max / VO2peak din raportul de laborator', en: 'Lab VO2max / VO2peak' }, unit: 'ml/kg/min' },
};
const DIST_LIMITS = { cooper: [800, 5000], ir1: [40, 4000], ir2: [40, 2500] };
const PROTOCOLS = [
    {
        id: 'cooper', groups: ['athlete', 'general'], kind: 'estimated',
        name: { ro: 'Testul Cooper (12 minute)', en: 'Cooper test (12 minutes)' },
        how: { ro: 'După încălzire, alergi 12 minute cât de mult poți, pe o pistă măsurată și plată. Notezi metrii.', en: 'After a warm-up, run as far as you can in 12 minutes on a flat, measured track. Record the metres.' },
        note: { ro: 'Efort maxim: doar pentru oameni sănătoși, obișnuiți cu alergarea.', en: 'Maximal effort: only for healthy people used to running.' },
        fields: ['distance'], formula: 'VO2max = (metri − 504,9) / 44,73', source: 'Cooper KH. JAMA 1968;203:201–204',
    },
    {
        id: 'ir1', groups: ['athlete'], kind: 'estimated',
        name: { ro: 'Yo-Yo IR1 (recuperare intermitentă, nivel 1)', en: 'Yo-Yo IR1 (intermittent recovery, level 1)' },
        how: { ro: 'Navete 2 × 20 m cu 10 s de recuperare activă (2 × 5 m), pe audio oficial. Testul se oprește la a doua ratare a liniei. Notezi distanța totală.', en: '2 × 20 m shuttles with 10 s active recovery (2 × 5 m) on the official audio. Stop at the second missed line. Record total distance.' },
        note: { ro: 'Măsoară în primul rând capacitatea de efort intermitent. VO2max e o estimare (formulă obținută pe bărbați).', en: 'Primarily measures intermittent capacity. VO2max is an estimate (equation derived in men).' },
        fields: ['distance'], formula: 'VO2max = 36,4 + 0,0084 × metri', source: 'Bangsbo J, Iaia FM, Krustrup P. Sports Med 2008;38:37–51',
    },
    {
        id: 'ir2', groups: ['athlete'], kind: 'estimated',
        name: { ro: 'Yo-Yo IR2 (recuperare intermitentă, nivel 2)', en: 'Yo-Yo IR2 (intermittent recovery, level 2)' },
        how: { ro: 'Ca IR1, dar pornește de la viteză mai mare (audio oficial IR2). Notezi distanța totală.', en: 'Like IR1 but starting faster (official IR2 audio). Record total distance.' },
        note: { ro: 'Pentru sportivi antrenați. Măsoară efortul intermitent de intensitate mare; VO2max e o estimare (formulă obținută pe bărbați).', en: 'For trained athletes. High-intensity intermittent capacity; VO2max is an estimate (equation derived in men).' },
        fields: ['distance'], formula: 'VO2max = 45,3 + 0,0136 × metri', source: 'Bangsbo J, Iaia FM, Krustrup P. Sports Med 2008;38:37–51',
    },
    {
        id: 'vameval', groups: ['athlete'], kind: 'estimated',
        name: { ro: 'VAMEVAL (viteza aerobă maximă)', en: 'VAMEVAL (maximal aerobic speed)' },
        how: { ro: 'Alergare continuă pe pistă, jaloane la 20 m, audio standard: start 8,5 km/h, +0,5 km/h la fiecare minut. Notezi viteza ultimului palier terminat.', en: 'Continuous track running, cones every 20 m, standard audio: start 8.5 km/h, +0.5 km/h every minute. Record the last completed stage speed.' },
        note: { ro: 'Rezultatul principal e VAM (MAS), folosită la dozarea alergărilor. VO2max e o aproximare (costul alergării diferă de la om la om).', en: 'The main result is MAS, used to prescribe running. VO2max is an approximation (running economy varies).' },
        fields: ['speed'], formula: 'VO2max ≈ 3,5 × VAM (km/h)', source: 'Léger L, Mercier D. Sports Med 1984;1:13–24; protocol VAMEVAL Cazorla & Léger 1993',
    },
    {
        id: 'ift', groups: ['athlete'], kind: 'estimated',
        name: { ro: '30-15 IFT (testul intermitent 30-15)', en: '30-15 Intermittent Fitness Test' },
        how: { ro: '30 s alergare pe navetă de 40 m / 15 s pauză, audio oficial, start 8 km/h, +0,5 km/h la fiecare palier. Notezi viteza ultimului palier terminat (VIFT).', en: '30 s shuttle running over 40 m / 15 s rest, official audio, start 8 km/h, +0.5 km/h each stage. Record the last completed stage speed (VIFT).' },
        note: { ro: 'VIFT nu e același lucru cu VAM (de obicei e cu 2–5 km/h mai mare). Formula a fost făcută pe sportivi tineri; la adulți e orientativă.', en: 'VIFT is not MAS (usually 2–5 km/h higher). Equation derived in young athletes; indicative in adults.' },
        fields: ['speed', 'kg'], formula: 'VO2max = 28,3 − 2,15·S − 0,741·V − 0,0357·G + 0,0586·V·VIFT + 1,03·VIFT  (S = 1 bărbat, 2 femeie; V = vârsta; G = kg)',
        source: 'Buchheit M. J Strength Cond Res 2008;22:365–374',
    },
    {
        id: 'rockport', groups: ['general'], kind: 'estimated',
        name: { ro: 'Testul Rockport (1,6 km mers)', en: 'Rockport test (1 mile walk)' },
        how: { ro: 'Mergi 1.609 m cât de repede poți, fără să alergi. La final notezi timpul și pulsul (ceas sau 15 s × 4).', en: 'Walk 1,609 m as fast as you can without running. Record time and heart rate at the finish.' },
        note: { ro: 'Bun pentru începători. Studiul original: 30–69 de ani. Medicamentele care schimbă pulsul (ex. betablocante) strică estimarea.', en: 'Good for beginners. Original study: ages 30–69. Heart-rate medication (e.g. beta-blockers) invalidates it.' },
        fields: ['min', 'sec', 'hr', 'kg'], ages: [30, 69],
        formula: 'VO2max = 132,853 − 0,0769·livre − 0,3877·vârsta + 6,315·sex − 3,2649·minute − 0,1565·puls  (sex 1 = bărbat, 0 = femeie)',
        source: 'Kline GM et al. Med Sci Sports Exerc 1987;19:253–259',
    },
    {
        id: 'ebbeling', groups: ['general'], kind: 'estimated',
        name: { ro: 'Mers pe bandă (Ebbeling)', en: 'Treadmill walk (Ebbeling)' },
        how: { ro: 'Bandă: 4 min la 0% pantă cu o viteză confortabilă (3,2–7,2 km/h), apoi 4 min la 5% pantă, aceeași viteză. Notezi pulsul stabil din ultimul minut.', en: 'Treadmill: 4 min at 0% grade at a comfortable speed (3.2–7.2 km/h), then 4 min at 5% grade, same speed. Record steady heart rate in the last minute.' },
        note: { ro: 'Test submaximal (nu te epuizează). Studiul original: 20–59 de ani.', en: 'Submaximal test. Original study: ages 20–59.' },
        fields: ['walkSpeed', 'hr'], ages: [20, 59],
        formula: 'VO2max = 15,1 + 21,8·mph − 0,327·puls − 0,263·mph·vârsta + 0,00504·puls·vârsta + 5,98·sex  (sex 1 = bărbat, 0 = femeie)',
        source: 'Ebbeling CB et al. Med Sci Sports Exerc 1991;23:966–973',
    },
    {
        id: 'step', groups: ['general'], kind: 'estimated',
        name: { ro: 'Step test Queens College (3 minute)', en: 'Queens College step test (3 minutes)' },
        how: { ro: 'Treaptă de 41,3 cm, 3 minute: 24 de urcări pe minut la bărbați, 22 la femei (metronom). La 5 s după oprire numeri pulsul 15 s și înmulțești cu 4.', en: '41.3 cm step for 3 minutes: 24 steps/min (men), 22 (women). 5 s after stopping, count pulse for 15 s and multiply by 4.' },
        note: { ro: 'Făcut pe tineri adulți (studenți). Nu-l face dacă te dor genunchii sau ai probleme de echilibru.', en: 'Developed in young adults (students). Avoid with knee pain or balance problems.' },
        fields: ['hr'], ages: [18, 30],
        formula: 'bărbați: VO2max = 111,33 − 0,42·puls; femei: 65,81 − 0,1847·puls', source: 'McArdle WD et al. Med Sci Sports 1972;4:182–186',
    },
    {
        id: 'run24', groups: ['general'], kind: 'estimated',
        name: { ro: 'Alergare 2,4 km (1,5 mile)', en: '2.4 km run (1.5 miles)' },
        how: { ro: 'Alergi 2.414 m cât de repede poți, pe o pistă măsurată. Notezi timpul.', en: 'Run 2,414 m as fast as you can on a measured track. Record the time.' },
        note: { ro: 'Efort maxim: doar pentru oameni sănătoși, obișnuiți cu alergarea.', en: 'Maximal effort: only for healthy people used to running.' },
        fields: ['min', 'sec'], formula: 'VO2max = 3,5 + 483 / minute', source: 'Cooper KH. JAMA 1968;203:201–204',
    },
    {
        id: 'lab', groups: ['athlete', 'general'], kind: 'measured',
        name: { ro: 'Am un rezultat de laborator (test de efort cu analiza gazelor)', en: 'I have a lab result (CPET)' },
        how: { ro: 'Scrii valoarea din raportul de laborator (VO2max sau VO2peak, în ml/kg/min).', en: 'Enter the value from the lab report (VO2max or VO2peak, ml/kg/min).' },
        note: { ro: 'Măsurare directă, cea mai precisă. Dacă raportul spune VO2peak, e vârful atins în test, nu neapărat maximul.', en: 'Direct measurement, the most accurate. VO2peak is the highest value reached, not necessarily the maximum.' },
        fields: ['vo2'], formula: 'valoare măsurată, fără formulă', source: 'raportul laboratorului',
    },
];
const protocolById = (id) => { var _a; return (_a = PROTOCOLS.find((p) => p.id === id)) !== null && _a !== void 0 ? _a : null; };
// ---------- clasificare (FRIEND 2022, bandă, Tabelul 2) ----------
const PCTS = [10, 20, 30, 40, 50, 60, 70, 80, 90];
// decade: 20–29, 30–39, … 80–89; valorile pentru percentilele 10…90
const FRIEND = {
    m: [
        [28.6, 35.2, 40.0, 43.6, 46.5, 49.0, 51.9, 54.5, 58.6],
        [24.9, 29.8, 33.5, 37.0, 39.7, 43.4, 46.4, 50.0, 55.5],
        [22.1, 26.7, 29.7, 32.4, 35.3, 37.9, 40.9, 45.2, 50.8],
        [18.6, 22.2, 24.5, 26.9, 29.2, 31.8, 34.3, 38.3, 43.4],
        [15.8, 18.5, 20.7, 22.8, 24.6, 26.5, 28.7, 32.0, 37.1],
        [13.6, 15.9, 17.3, 19.1, 20.6, 22.2, 23.8, 25.9, 29.4],
        [12.9, 14.8, 16.1, 16.6, 17.6, 18.4, 20.0, 21.4, 22.8],
    ],
    f: [
        [22.5, 27.2, 30.8, 34.0, 36.6, 39.0, 41.8, 44.8, 49.0],
        [18.6, 21.9, 24.2, 26.4, 28.3, 31.0, 33.6, 37.0, 42.1],
        [17.2, 19.7, 21.8, 23.9, 25.7, 27.7, 30.0, 33.0, 37.8],
        [16.5, 18.5, 20.1, 21.5, 22.9, 24.6, 26.3, 28.4, 32.4],
        [13.4, 15.4, 17.0, 18.3, 19.6, 20.9, 22.4, 24.3, 27.3],
        [12.3, 14.0, 15.2, 16.2, 17.2, 18.3, 19.6, 20.8, 22.8],
        [11.4, 12.6, 13.7, 14.7, 15.4, 16.0, 17.3, 18.4, 20.8],
    ],
};
const BANDS = [
    { id: 'foarte_slab', from: 0, label: { ro: 'foarte slab', en: 'very poor' } },
    { id: 'slab', from: 20, label: { ro: 'slab', en: 'poor' } },
    { id: 'mediu', from: 40, label: { ro: 'mediu', en: 'average' } },
    { id: 'bun', from: 60, label: { ro: 'bun', en: 'good' } },
    { id: 'foarte_bun', from: 80, label: { ro: 'foarte bun', en: 'very good' } },
    { id: 'excelent', from: 90, label: { ro: 'excelent', en: 'excellent' } },
];
/** Percentila față de oamenii de același sex și aceeași decadă (FRIEND). Sub 20 de ani → grupa 20–29, peste 89 → 80–89. */
function vo2Percentile(vo2, sex, age) {
    const row = FRIEND[sex][Math.min(6, Math.max(0, Math.floor(age / 10) - 2))];
    let pct;
    if (vo2 < row[0])
        pct = 5;
    else if (vo2 >= row[8])
        pct = 95;
    else {
        const i = row.findIndex((v, k) => vo2 >= v && vo2 < row[k + 1]);
        pct = PCTS[i] + ((vo2 - row[i]) / (row[i + 1] - row[i])) * 10;
    }
    pct = Math.round(pct);
    const band = [...BANDS].reverse().find((b) => pct >= b.from).id;
    const decade = Math.min(80, Math.max(20, Math.floor(age / 10) * 10));
    return { pct, band, decade, below10: vo2 < row[0], above90: vo2 >= row[8], median: row[4] };
}
const LB = 2.20462262;
const MPH = 1.609344;
function aerobicCalc(i) {
    var _a, _b;
    const p = protocolById(i.protocol);
    if (!p)
        return { ok: false, missing: [], invalid: [] };
    const missing = [];
    const invalid = [];
    const val = (f) => {
        const v = i[f];
        if (v === undefined || v === null || v === '' || !Number.isFinite(Number(v))) {
            if (f !== 'sec')
                missing.push(f);
            return f === 'sec' ? 0 : NaN;
        }
        const n = Number(v);
        const lim = f === 'distance' && DIST_LIMITS[p.id] ? { min: DIST_LIMITS[p.id][0], max: DIST_LIMITS[p.id][1] } : FIELD_LIMITS[f];
        if (n < lim.min || n > lim.max)
            invalid.push(f);
        return n;
    };
    const okAge = Number.isFinite(i.age) && i.age >= 14 && i.age <= 90;
    const okSex = i.sex === 'm' || i.sex === 'f';
    const x = Object.fromEntries(p.fields.map((f) => [f, val(f)]));
    if (!okAge || !okSex || missing.length || invalid.length)
        return { ok: false, missing, invalid };
    const male = i.sex === 'm';
    const minutes = ((_a = x.min) !== null && _a !== void 0 ? _a : 0) + ((_b = x.sec) !== null && _b !== void 0 ? _b : 0) / 60;
    let vo2;
    switch (p.id) {
        case 'cooper':
            vo2 = (x.distance - 504.9) / 44.73;
            break;
        case 'ir1':
            vo2 = 36.4 + 0.0084 * x.distance;
            break;
        case 'ir2':
            vo2 = 45.3 + 0.0136 * x.distance;
            break;
        case 'vameval':
            vo2 = 3.5 * x.speed;
            break;
        case 'ift':
            vo2 = 28.3 - 2.15 * (male ? 1 : 2) - 0.741 * i.age - 0.0357 * x.kg + 0.0586 * i.age * x.speed + 1.03 * x.speed;
            break;
        case 'rockport':
            vo2 = 132.853 - 0.0769 * x.kg * LB - 0.3877 * i.age + 6.315 * (male ? 1 : 0) - 3.2649 * minutes - 0.1565 * x.hr;
            break;
        case 'ebbeling': {
            const mph = x.walkSpeed / MPH;
            vo2 = 15.1 + 21.8 * mph - 0.327 * x.hr - 0.263 * mph * i.age + 0.00504 * x.hr * i.age + 5.98 * (male ? 1 : 0);
            break;
        }
        case 'step':
            vo2 = male ? 111.33 - 0.42 * x.hr : 65.81 - 0.1847 * x.hr;
            break;
        case 'run24':
            vo2 = 3.5 + 483 / minutes;
            break;
        default: vo2 = x.vo2;
    }
    const warnings = [];
    if (!Number.isFinite(vo2) || vo2 < 10 || vo2 > 95)
        return { ok: false, missing: [], invalid: p.fields.filter((f) => f !== 'sec') };
    if ((p.id === 'ir1' || p.id === 'ir2') && !male)
        warnings.push('yoyo_women');
    if (p.ages && (i.age < p.ages[0] || i.age > p.ages[1]))
        warnings.push('age_outside');
    if (p.id === 'ift' && i.age > 25)
        warnings.push('ift_adult');
    if (i.age < 20)
        warnings.push('under20');
    const v = Math.round(vo2 * 10) / 10;
    const kg = p.fields.includes('kg') ? x.kg : i.kg;
    return Object.assign(Object.assign({ ok: true, protocol: p.id, kind: p.kind, vo2: v, mas: p.id === 'vameval' ? x.speed : null, vift: p.id === 'ift' ? x.speed : null, absL: kg && kg >= 35 && kg <= 250 ? Math.round(((v * kg) / 1000) * 100) / 100 : null }, vo2Percentile(v, i.sex, i.age)), { warnings });
}
/** Schimbarea față de testul anterior — DOAR între teste de același tip (owner 15 dec 2026). */
function aerobicChange(prev, cur) {
    if (!prev || prev.protocol !== cur.protocol || prev.vo2 <= 0)
        return null;
    return Math.round(((cur.vo2 - prev.vo2) / prev.vo2) * 1000) / 10;
}
root.ASFAerobic = { PROTOCOLS, FIELD_LIMITS, BANDS, calc: aerobicCalc, percentile: vo2Percentile };
})(typeof window !== 'undefined' ? window : globalThis);
