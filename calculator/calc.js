// ASFitness · CALCULATORUL DE CALORII (15 dec 2026). Același cod rulează pe pagină și în funcția de email
// (supabase/functions/calculator-email/index.ts are o copie identică între liniile CALC-START și CALC-END).
// Surse: Mifflin–St Jeor 1990 (metabolism bazal); factori de activitate FAO/WHO/UNU; slăbire ≈ 0,5–1 % din greutate pe
// săptămână (Helms 2014, ISSN 2017), aici 0,75 %, cel mult 25 % sub consum; proteine ISSN 2017 (1,4–2,0 g/kg, mai mult la
// deficit); grăsimi ≥ 25 % din calorii; apă ≈ 35 ml/kg (EFSA). Rezultatele sunt orientative, nu sfat medical.
// CALC-START
(function (root) {
  var ACT = { s: 1.2, l: 1.375, m: 1.55, h: 1.725 };
  var PROT = { cut: 2.0, keep: 1.6, gain: 1.8 };
  var r10 = function (x) { return Math.round(x / 10) * 10; };

  /** in: { sex 'm'|'f', age, kg, cm, act 's'|'l'|'m'|'h', goal 'cut'|'keep'|'gain' } → rezultat sau null dacă datele nu sunt valide */
  function calc(i) {
    var age = Number(i && i.age), kg = Number(i && i.kg), cm = Number(i && i.cm);
    if (!i || (i.sex !== 'm' && i.sex !== 'f') || !ACT[i.act] || !PROT[i.goal]) return null;
    if (!(age >= 14 && age <= 90 && kg >= 35 && kg <= 250 && cm >= 130 && cm <= 230)) return null;
    var bmr = 10 * kg + 6.25 * cm - 5 * age + (i.sex === 'm' ? 5 : -161);
    var tdee = bmr * ACT[i.act];
    var m = cm / 100, bmi = kg / (m * m);
    var refKg = bmi > 30 ? 25 * m * m : kg; // la IMC > 30, proteinele se calculează pe greutatea de referință (IMC 25)
    var junior = age < 18;
    var kcal = tdee;
    if (i.goal === 'cut') {
      // deficit: 0,75% din greutate pe săptămână, între 10% și 25% din consum (la juniori fix 10%). Minimul absolut
      // (1300 femei / 1600 bărbați) nu poate trece peste 90% din consum, ca slăbirea să însemne MEREU un deficit real.
      var deficit = junior ? tdee * 0.1 : Math.min(Math.max((kg * 0.0075 * 7700) / 7, tdee * 0.1), tdee * 0.25);
      var floor = Math.min(i.sex === 'f' ? 1300 : 1600, tdee * 0.9);
      kcal = Math.max(tdee - deficit, floor);
    } else if (i.goal === 'gain') {
      kcal = tdee * 1.1;
    }
    kcal = r10(kcal);
    var protein = Math.round(PROT[i.goal] * refKg);
    var fat = Math.round(Math.max(0.8 * refKg, (0.25 * kcal) / 9));
    // carbohidrații = restul; dacă rămân prea puțini (sub 1,5 g/kg, max 130 g), coborâm întâi grăsimile spre 0,6 g/kg,
    // apoi proteinele spre 1,4 g/kg (tot în intervalul ISSN), ca suma macro să fie mereu egală cu caloriile
    var minC = Math.min(130, 1.5 * refKg);
    var room = function () { return kcal - protein * 4 - fat * 9 - minC * 4; };
    if (room() < 0) fat = Math.max(Math.round(0.6 * refKg), fat + Math.ceil(room() / 9));
    if (room() < 0) protein = Math.max(Math.round(1.4 * refKg), protein + Math.ceil(room() / 4));
    var carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    var weekly = i.goal === 'cut' ? -((tdee - kcal) * 7) / 7700 : i.goal === 'gain' ? kg * 0.0035 : 0;
    return {
      bmr: r10(bmr), tdee: r10(tdee), kcal: kcal, diff: kcal - r10(tdee), low: kcal < (i.sex === 'f' ? 1300 : 1600), protein: protein, fat: fat, carbs: carbs,
      proteinMeal: Math.round(protein / 4), water: Math.round(kg * 0.035 * 10) / 10,
      weeklyKg: Math.round(weekly * 100) / 100, bmi: Math.round(bmi * 10) / 10, junior: junior, refKg: Math.round(refKg),
    };
  }

  // OFERTA din email și de pe pagină se schimbă SINGURĂ după dată (ora României):
  //   până la 31 dec → anunț Luna Fondatorilor · 1–31 ian → Luna Fondatorilor (dacă mai sunt locuri) ·
  //   1–28 feb → oferta de lansare · din 1 martie → prețurile normale. Prețuri decise 20 nov 2026.
  var JAN = Date.parse('2027-01-01T00:00:00+02:00'), FEB = Date.parse('2027-02-01T00:00:00+02:00'), MAR = Date.parse('2027-03-01T00:00:00+02:00');
  function offer(now, spotsLeft, lang) {
    var en = lang === 'en';
    var site = 'https://asfitness.ro/?utm_source=calculator&utm_medium=email#launch';
    var app = 'https://asfitness.ro/app/?utm_source=calculator&utm_medium=email';
    if (now < JAN) return {
      phase: 'soon', url: site,
      title: en ? 'Founders Month starts on 1 January' : 'Luna Fondatorilor începe pe 1 ianuarie',
      text: en ? 'The first 100 people get ASFitness Premium for 12 months at 199.99 lei or Ultra for 12 months at 449.99 lei, a price kept for as long as you stay subscribed. Spots open on 1 January 2027 on asfitness.ro.'
               : 'Primii 100 primesc ASFitness Premium 12 luni la 199,99 lei sau Ultra 12 luni la 449,99 lei, preț păstrat cât timp ai abonamentul. Locurile se deschid pe 1 ianuarie 2027 pe asfitness.ro.',
      cta: en ? 'See the Founders offer' : 'Vezi oferta Fondatorilor',
    };
    if (now < FEB && spotsLeft > 0) return {
      phase: 'founders', url: site,
      title: en ? 'Founders Month: ' + spotsLeft + ' of 100 spots left' : 'Luna Fondatorilor: mai sunt ' + spotsLeft + ' din 100 de locuri',
      text: en ? 'Premium for 12 months at 199.99 lei or Ultra for 12 months at 449.99 lei, a price kept for as long as you stay subscribed. Reserve your spot by 31 January; the app launches on 1 February 2027.'
               : 'Premium 12 luni la 199,99 lei sau Ultra 12 luni la 449,99 lei, preț păstrat cât timp ai abonamentul. Rezervă-ți locul până pe 31 ianuarie; aplicația se lansează pe 1 februarie 2027.',
      cta: en ? 'Reserve my spot' : 'Rezervă-mi locul',
    };
    if (now < MAR) return {
      phase: 'launch', url: now < FEB ? site : app,
      title: en ? 'Launch offer · 1–28 February' : 'Oferta de lansare · 1–28 februarie',
      text: en ? 'Premium: 3 months 99.99 · 6 months 179.99 · 12 months 269.99 lei. Ultra: 3 months 199.99 · 6 months 359.99 · 12 months 549.99 lei. The basic app is free.'
               : 'Premium: 3 luni 99,99 · 6 luni 179,99 · 12 luni 269,99 lei. Ultra: 3 luni 199,99 · 6 luni 359,99 · 12 luni 549,99 lei. Aplicația de bază e gratuită.',
      cta: en ? 'Get the app' : 'Descarcă aplicația',
    };
    return {
      phase: 'standard', url: app,
      title: en ? 'Start free with ASFitness' : 'Începe gratuit cu ASFitness',
      text: en ? 'The basic app is free. Premium 39.99 lei/month or 349.99 lei/year · Ultra 79.99 lei/month or 699.99 lei/year.'
               : 'Aplicația de bază e gratuită. Premium 39,99 lei/lună sau 349,99 lei/an · Ultra 79,99 lei/lună sau 699,99 lei/an.',
      cta: en ? 'Get the app' : 'Descarcă aplicația',
    };
  }

  root.ASFCalc = { calc: calc, offer: offer };
})(typeof window !== 'undefined' ? window : globalThis);
// CALC-END
