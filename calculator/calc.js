// ASFitness · CALCULATORUL DE CALORII — aceleași formule ca aplicația (profil Fitness / Hybrid).
// CALC-START — GENERAT de asfitness-app/scripts/build-calculator.mjs (2026-12-15 14:45) din codul aplicației. NU edita aici.
(function (root) {
// ── src/nutrition/hydration.ts ──
// HIDRATARE — ținta zilei și testul de transpirație (owner 1 nov 2026). Fără importuri din React Native.
// Surse:
//  • baza ≈ 30 ml/kg/zi din băuturi: în linie cu EFSA 2010 (aport adecvat total 2,0 L femei / 2,5 L bărbați, ~80% din
//    băuturi; restul vine din mâncare), scalat pe greutate;
//  • NU exagerăm (owner 1 nov 2026): la efort înlocuim ~80% din transpirația estimată (o parte vine din mâncare / apa
//    metabolică), iar peste ~130% din țintă sau peste ~1 L într-o oră avertizăm — prea multă apă scade sodiul din sânge
//    (hiponatremie; Hew-Butler 2015, consensul despre hiponatremia la efort: „bea după sete, nu mai mult decât pierzi”);
//  • transpirația la efort: 0,3–2,4 L/oră, foarte individuală (ACSM, Sawka 2007) → testul de transpirație o face a LUI;
//    fără test folosim o valoare medie după intensitate (RPE);
//  • după efort: bea 1,25–1,5 × greutatea pierdută (Shirreffs 1996; ACSM 2007);
//  • culoarea urinei, scala 1–8 (Armstrong 1994): 1–3 hidratat, 4–5 mai bea, 6–8 deshidratat.
const BASE_ML_PER_KG = 30;
/** baza nu trece de 3 L oricât ar cântări (owner 1 nov 2026: și la oamenii mai grei, fără exagerări) */
const BASE_MAX_ML = 3000;
/** cât din transpirația estimată intră în țintă */
const SWEAT_REPLACE = 0.8;
/** peste atât din țintă: „ai băut destul” */
const ENOUGH_RATIO = 1.3;
/** rinichii elimină cel mult ~0,8–1 L pe oră: peste atât într-o oră, avertizăm */
const MAX_ML_PER_HOUR = 1000;
/** Transpirația medie pe oră (L) după efort, când nu are încă test: ușor / mediu / greu. */
const defaultSweatRate = (rpe) => (!rpe || rpe <= 4 ? 0.4 : rpe <= 6 ? 0.6 : 0.8);
const round50 = (ml) => Math.round(ml / 50) * 50;
function hydrationTarget(weightKg, sessions, personalRate) {
    const baseMl = Math.min(BASE_MAX_ML, round50((weightKg !== null && weightKg !== void 0 ? weightKg : 70) * BASE_ML_PER_KG));
    let trainingMl = 0;
    for (const s of sessions) {
        if (!s.duration_min)
            continue;
        const rate = personalRate !== null && personalRate !== void 0 ? personalRate : defaultSweatRate(s.rpe);
        trainingMl += rate * 1000 * (s.duration_min / 60) * SWEAT_REPLACE;
    }
    trainingMl = round50(trainingMl);
    const used = sessions.length ? (personalRate !== null && personalRate !== void 0 ? personalRate : defaultSweatRate(Math.max(...sessions.map((s) => { var _a; return (_a = s.rpe) !== null && _a !== void 0 ? _a : 0; })))) : null;
    return { baseMl, trainingMl, totalMl: baseMl + trainingMl, sweatRate: used, personal: personalRate !== null };
}
/** Scala culorii urinei (Armstrong 1994), de la 1 (foarte deschis) la 8 (foarte închis). */
const URINE_COLORS = ['#F6F4D9', '#F3EFB0', '#F1E68A', '#EBD865', '#E2C443', '#D6AC2C', '#C2901F', '#A26F14'];
function urineVerdict(color) {
    if (color <= 3)
        return { tone: 'good', text: 'Ești bine hidratat.' };
    if (color <= 5)
        return { tone: 'warn', text: 'Mai bea apă: 500 ml în următoarea oră.' };
    return { tone: 'bad', text: 'Ești deshidratat. Bea acum 500–750 ml și verifică din nou peste 2 ore.' };
}
/** Testul de transpirație: litri pe oră și cât să bea după un antrenament la fel de lung. */
function sweatResult(preKg, postKg, drankMl, minutes) {
    const lossL = preKg - postKg + drankMl / 1000;
    const rate = minutes > 0 ? lossL / (minutes / 60) : 0;
    const lostKg = Math.max(0, preKg - postKg);
    return {
        rate: Math.round(rate * 100) / 100,
        lostPct: preKg ? Math.round((lostKg / preKg) * 1000) / 10 : 0,
        afterMin: round50(lostKg * 1250),
        afterMax: round50(lostKg * 1500),
    };
}
/** Avertismentul „nu exagera”: prea mult azi sau prea mult într-o oră. */
function overDrinking(drankMl, targetMl, lastHourMl) {
    if (lastHourMl > MAX_ML_PER_HOUR)
        return 'Ai băut peste 1 L în ultima oră. Ia o pauză: corpul nu poate folosi mai mult de atât pe oră.';
    if (targetMl && drankMl > targetMl * ENOUGH_RATIO)
        return 'Ai băut destul azi. Mai mult nu ajută: de acum bea doar când ți-e sete.';
    return null;
}
/** Cantitatea „de om”: rotunjită la 100 ml (owner: „nu o să bea 819 ml”). */
const niceMl = (ml) => Math.max(100, Math.round(ml / 100) * 100);
/** Înainte de efort: 5–7 ml/kg cu 2–4 ore înainte (ACSM 2007), rotunjit și în pahare de 250 ml. */
function preExercise(weightKg) {
    const a = niceMl(weightKg * 5);
    const b = Math.max(a + 100, niceMl(weightKg * 7));
    return { a, b, glassesA: Math.max(1, Math.round(a / 250)), glassesB: Math.max(1, Math.round(b / 250)) };
}

// ── src/nutrition/fitnessTargets.ts ──
const FIBER_G_PER_1000_KCAL = 14;
const FIBER_MAX_G = 38;
/** 1 kg de țesut ≈ 7.700 kcal — pentru deficitul care dă −0,75% din greutate pe săptămână (mijlocul intervalului [HELMS]) */
const KCAL_PER_KG = 7700;
/** Metabolismul bazal [MIFFLIN]. Fără sex: media celor două formule; fără înălțime: 175 cm (b.) / 163 cm (f.). */
function bmr({ weightKg, heightCm, age, sex }) {
    const h = heightCm !== null && heightCm !== void 0 ? heightCm : (sex === 'female' ? 163 : 175);
    const a = age !== null && age !== void 0 ? age : 30;
    const base = 10 * weightKg + 6.25 * h - 5 * a;
    return base + (sex === 'male' ? 5 : sex === 'female' ? -161 : -78);
}
/** Greutatea pentru proteine / grăsimi: peste IMC 30 = greutatea la IMC 25 (fără înălțime: greutatea reală). */
function refWeightKg(weightKg, heightCm) {
    if (!heightCm)
        return weightKg;
    const m = heightCm / 100;
    return weightKg / (m * m) > 30 ? Math.round(25 * m * m * 10) / 10 : weightKg;
}
/** Factorul de activitate după zilele de antrenament [ACT]. */
function activityFactor(days) {
    if (!days || days <= 0)
        return 1.2;
    if (days <= 2)
        return 1.375;
    if (days <= 4)
        return 1.55;
    if (days === 5)
        return 1.64;
    return 1.725;
}
const goalOf = (g) => g === 'mass' || g === 'cut' || g === 'strength' || g === 'contest' ? g : 'health';
function fitnessTargets(i) {
    const goal = goalOf(i.goal);
    const b = bmr(i);
    const maintenance = Math.round(b * activityFactor(i.daysPerWeek));
    const advanced = i.level === 'advanced' || i.level === 'competitor';
    let delta = 0;
    let deltaText = '±0';
    if (goal === 'mass') {
        const pct = advanced ? 0.1 : 0.15; // [IRAKI] 10–20%, avansații mai conservator
        delta = Math.round(maintenance * pct);
        deltaText = `+${Math.round(pct * 100)}%`;
    }
    else if (goal === 'cut' || goal === 'contest') {
        // deficitul pentru −0,75% / săptămână, dar nu mai mult de 25% din menținere
        delta = -Math.round(Math.min((0.0075 * i.weightKg * KCAL_PER_KG) / 7, maintenance * 0.25));
        deltaText = `${delta} kcal`;
    }
    const kcal = maintenance + delta;
    // proteine (g/kg corp); la definire, dacă știm % grăsime, 2,7 g/kg masă slabă (mijlocul 2,3–3,1 [HELMS])
    // IMC peste 30 (owner 15 dec 2026): g/kg pe toată greutatea dă prea multe proteine (ex. 105 kg → 252 g); folosim
    // greutatea de referință = greutatea la IMC 25 pentru înălțimea lui [JAGER] (ISSN 2017: la obezitate, pe masa slabă /
    // greutatea ajustată). La IMC ≤ 30 nu se schimbă nimic.
    const ref = refWeightKg(i.weightKg, i.heightCm);
    const lean = i.bodyFatPct ? i.weightKg * (1 - i.bodyFatPct / 100) : null;
    let proteinG = goal === 'cut' || goal === 'contest'
        ? Math.round(lean ? lean * 2.7 : ref * 2.4)
        : Math.round(ref * (goal === 'mass' ? 2.0 : goal === 'strength' ? 1.8 : 1.6));
    // grăsimi: masă / menținere 1 g/kg [IRAKI]; definire 25% din calorii [HELMS]
    let fatG = goal === 'cut' || goal === 'contest' ? Math.round((kcal * 0.25) / 9) : Math.round(ref * 1.0);
    // carbohidrații = restul. Să nu ajungă aproape de 0 (și suma macro să fie mereu = caloriile): minim 1,5 g/kg de
    // referință (cel mult 130 g); dacă nu rămân, coborâm întâi grăsimile spre 0,6 g/kg [IRAKI 0,5–1,5], apoi proteinele
    // spre 1,6 g/kg [MORTON].
    const minCarbs = Math.min(130, 1.5 * ref);
    const short = () => kcal - proteinG * 4 - fatG * 9 - minCarbs * 4;
    if (short() < 0)
        fatG = Math.max(Math.round(0.6 * ref), fatG + Math.floor(short() / 9));
    if (short() < 0)
        proteinG = Math.max(Math.round(1.6 * ref), proteinG + Math.floor(short() / 4));
    const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
    const fiberG = Math.min(FIBER_MAX_G, Math.round((kcal / 1000) * FIBER_G_PER_1000_KCAL));
    const kind = 'moderate'; // pentru biblioteca de mese (la Fitness nu există zile de meci)
    return {
        kind,
        weightKg: i.weightKg,
        carbsG,
        carbsPerKg: Math.round((carbsG / i.weightKg) * 10) / 10,
        carbsRange: '—',
        proteinG,
        proteinPerKg: Math.round((proteinG / i.weightKg) * 10) / 10,
        fatG,
        fatShare: (fatG * 9) / kcal,
        fiberG,
        kcal,
        proteinPerMealG: Math.round(ref * 0.4), // [IRAKI] 0,40–0,55 g/kg pe masă
        goal,
        bmr: Math.round(b),
        maintenance,
        delta,
        deltaText,
    };
}
/**
 * Ajustarea după media greutății (după cel puțin 2 săptămâni de cântăriri): dacă ritmul pe săptămână iese din ținta fazei,
 * propunem ±150 kcal / zi. `ratePct` = schimbarea medie pe săptămână (%). null = nimic de schimbat sau prea puține date.
 */
function adjustment(goal, ratePct) {
    if (ratePct === null)
        return null;
    if (goal === 'mass') {
        if (ratePct < 0.25)
            return { kcal: 150, reason: 'slow_gain' };
        if (ratePct > 0.5)
            return { kcal: -150, reason: 'fast_gain' };
    }
    else if (goal === 'cut' || goal === 'contest') {
        if (ratePct > -0.5)
            return { kcal: -150, reason: 'slow_loss' };
        if (ratePct < -1)
            return { kcal: 150, reason: 'fast_loss' };
    }
    else if (Math.abs(ratePct) > 0.5) {
        return { kcal: ratePct > 0 ? -150 : 150, reason: 'drift' };
    }
    return null;
}

// ── src/nutrition/siteCalculator.ts ──
// CALCULATORUL DE PE SITE (asfitness.ro/calculator) — owner 15 dec 2026: „rezultatele trebuie să fie EXACT aceleași din
// aplicație”. De aceea calculul NU e rescris pe site: folosește direct fitnessTargets() (profilul Fitness / Hybrid din
// aplicație) și hydrationTarget(). `node scripts/build-calculator.mjs` transformă fișierele acestea în
// asfitness-site/calculator/calc.js și în funcția supabase/functions/calculator-email — rulează-l după ORICE schimbare
// în fitnessTargets.ts / hydration.ts / aici, apoi urcă site-ul și publică funcția din nou.
// Fără importuri din React Native.


const GOALS = ['cut', 'health', 'mass', 'strength'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];
function siteCalc(i) {
    if (!i)
        return null;
    const age = Number(i.age), kg = Number(i.kg), cm = Number(i.cm), days = Number(i.days);
    const fatPct = i.fat === null || i.fat === undefined || i.fat === '' ? null : Number(i.fat);
    if (i.sex !== 'm' && i.sex !== 'f')
        return null;
    if (!GOALS.includes(i.goal) || !LEVELS.includes(i.level))
        return null;
    if (!(age >= 14 && age <= 90 && kg >= 35 && kg <= 250 && cm >= 130 && cm <= 230 && Number.isInteger(days) && days >= 0 && days <= 7))
        return null;
    if (fatPct !== null && !(fatPct >= 3 && fatPct <= 60))
        return null;
    const r = fitnessTargets({
        weightKg: kg,
        heightCm: cm,
        age,
        sex: i.sex === 'm' ? 'male' : 'female',
        daysPerWeek: days,
        goal: i.goal,
        level: i.level,
        bodyFatPct: fatPct,
    });
    const bmi = Math.round((kg / ((cm / 100) * (cm / 100))) * 10) / 10;
    const water = hydrationTarget(kg, [], null).baseMl / 1000;
    // ritmul: definire = deficitul real (7.700 kcal ≈ 1 kg); masă = mijlocul țintei din aplicație (+0,25–0,5% / săpt.)
    const weekly = i.goal === 'cut' ? (r.delta * 7) / 7700 : i.goal === 'mass' ? kg * 0.00375 : 0;
    return {
        bmr: r.bmr,
        tdee: r.maintenance,
        kcal: r.kcal,
        diff: r.delta,
        protein: r.proteinG,
        carbs: r.carbsG,
        fat: r.fatG,
        fiber: r.fiberG,
        proteinMeal: r.proteinPerMealG,
        water: Math.round(water * 10) / 10,
        weeklyKg: Math.round(weekly * 100) / 100,
        junior: age < 18,
        bmi,
        bmiCat: bmi < 18.5 ? 'sub' : bmi < 25 ? 'ok' : bmi < 30 ? 'over' : 'obese',
    };
}
// OFERTA din email și de pe pagină se schimbă SINGURĂ după dată (ora României):
//   până la 31 dec → anunț Luna Fondatorilor · 1–31 ian → Luna Fondatorilor (dacă mai sunt locuri) ·
//   1–28 feb → oferta de lansare · din 1 martie → prețurile normale. Prețuri decise 20 nov 2026.
const JAN = Date.parse('2027-01-01T00:00:00+02:00');
const FEB = Date.parse('2027-02-01T00:00:00+02:00');
const MAR = Date.parse('2027-03-01T00:00:00+02:00');
function siteOffer(now, spotsLeft, lang) {
    const en = lang === 'en';
    const site = 'https://asfitness.ro/?utm_source=calculator&utm_medium=email#launch';
    const app = 'https://asfitness.ro/app/?utm_source=calculator&utm_medium=email';
    if (now < JAN)
        return {
            phase: 'soon',
            url: site,
            title: en ? 'Founders Month starts on 1 January' : 'Luna Fondatorilor începe pe 1 ianuarie',
            text: en
                ? 'The first 100 people get ASFitness Premium for 12 months at 199.99 lei or Ultra for 12 months at 449.99 lei, a price kept for as long as you stay subscribed. Spots open on 1 January 2027 on asfitness.ro.'
                : 'Primii 100 primesc ASFitness Premium 12 luni la 199,99 lei sau Ultra 12 luni la 449,99 lei, preț păstrat cât timp ai abonamentul. Locurile se deschid pe 1 ianuarie 2027 pe asfitness.ro.',
            cta: en ? 'See the Founders offer' : 'Vezi oferta Fondatorilor',
        };
    if (now < FEB && spotsLeft > 0)
        return {
            phase: 'founders',
            url: site,
            title: en ? `Founders Month: ${spotsLeft} of 100 spots left` : `Luna Fondatorilor: mai sunt ${spotsLeft} din 100 de locuri`,
            text: en
                ? 'Premium for 12 months at 199.99 lei or Ultra for 12 months at 449.99 lei, a price kept for as long as you stay subscribed. Reserve your spot by 31 January; the app launches on 1 February 2027.'
                : 'Premium 12 luni la 199,99 lei sau Ultra 12 luni la 449,99 lei, preț păstrat cât timp ai abonamentul. Rezervă-ți locul până pe 31 ianuarie; aplicația se lansează pe 1 februarie 2027.',
            cta: en ? 'Reserve my spot' : 'Rezervă-mi locul',
        };
    if (now < MAR)
        return {
            phase: 'launch',
            url: now < FEB ? site : app,
            title: en ? 'Launch offer · 1–28 February' : 'Oferta de lansare · 1–28 februarie',
            text: en
                ? 'Premium: 3 months 99.99 · 6 months 179.99 · 12 months 269.99 lei. Ultra: 3 months 199.99 · 6 months 359.99 · 12 months 549.99 lei. The basic app is free.'
                : 'Premium: 3 luni 99,99 · 6 luni 179,99 · 12 luni 269,99 lei. Ultra: 3 luni 199,99 · 6 luni 359,99 · 12 luni 549,99 lei. Aplicația de bază e gratuită.',
            cta: en ? 'Get the app' : 'Descarcă aplicația',
        };
    return {
        phase: 'standard',
        url: app,
        title: en ? 'Start free with ASFitness' : 'Începe gratuit cu ASFitness',
        text: en
            ? 'The basic app is free. Premium 39.99 lei/month or 349.99 lei/year · Ultra 79.99 lei/month or 699.99 lei/year.'
            : 'Aplicația de bază e gratuită. Premium 39,99 lei/lună sau 349,99 lei/an · Ultra 79,99 lei/lună sau 699,99 lei/an.',
        cta: en ? 'Get the app' : 'Descarcă aplicația',
    };
}

root.ASFCalc = { calc: siteCalc, offer: siteOffer };
})(typeof window !== 'undefined' ? window : globalThis);
// CALC-END
