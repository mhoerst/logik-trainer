// Headless-Browsertest (Playwright). Aufruf: PW_PATH=/pfad/mit/node_modules/ node tests/e2e.mjs [baseUrl]
import { createRequire } from 'node:module';
const require = createRequire((process.env.PW_PATH || '/tmp/pw/') + 'x.js');
const { chromium } = require('playwright-core');
const base = process.argv[2] || 'http://localhost:8093/';
const out = process.env.SHOTS || '/workspace/apps/logik-trainer-screens';
const errors = []; let fails = 0, passes = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) passes++; else fails++; };

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', colorScheme: 'light' });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('dialog', (d) => d.accept());

await page.goto(base, { waitUntil: 'networkidle' });
ok(/Logik-Trainer/.test(await page.textContent('h1')), 'Startseite');
ok((await page.locator('.tile').count()) >= 6, 'Kacheln vorhanden');
await page.screenshot({ path: out + '/01-start.png', fullPage: true });

// Aussagenlogik
await page.goto(base + '#/aussagenlogik'); await page.waitForSelector('.tt table');
ok(/Tautologie/.test(await page.textContent('main')), 'Wahrheitstafel klassifiziert Tautologie');
ok((await page.locator('.tt tbody tr').count()) === 8, '8 Zeilen für 3 Atome');
await page.screenshot({ path: out + '/02-wahrheitstafel.png', fullPage: true });
await page.click('#tab-nf'); await page.waitForTimeout(100);
ok(/Konjunktive Normalform/.test(await page.textContent('main')), 'Normalformen');
await page.screenshot({ path: out + '/03-normalformen.png', fullPage: true });
await page.click('#tab-sat'); await page.waitForTimeout(100);
ok(/Gültig/.test(await page.textContent('main')) && /Unerfüllbar|Erfüllbar/.test(await page.textContent('main')), 'Folgerung & DPLL');

// Beweiseditor: frei
await page.goto(base + '#/beweise'); await page.waitForSelector('.fl');
ok((await page.locator('.fl').count()) === 3, '2 Prämissen + leere Zeile');
// Zeile 3: Annahme P (eingerückt)
const row = (i) => page.locator('.fl').nth(i);
await row(2).locator('select').selectOption('AN');
await row(2).locator('input.formula').fill('P');
await row(2).locator('input.formula').press('Enter');
await row(3).locator('input.formula').fill('Q');
await row(3).locator('select').selectOption('IMPE');
await row(3).locator('.refs').fill('1,3');
await row(3).locator('.refs').press('Enter');
await row(4).locator('input.formula').fill('R');
await row(4).locator('select').selectOption('IMPE');
await row(4).locator('.refs').fill('2,4');
await row(4).locator('.refs').press('Enter');
await row(5).locator('button[title^="Ausrücken"]').click();
await row(5).locator('input.formula').fill('P->R');
await row(5).locator('select').selectOption('IMPI');
await row(5).locator('.refs').fill('3-5');
await page.waitForTimeout(100);
const st = await page.textContent('.fitch .msg');
console.log('Status:', st);
ok(/Beweis vollständig/.test(st), 'Hypothetischer Syllogismus interaktiv bewiesen');
await page.screenshot({ path: out + '/04-beweiseditor.png', fullPage: true });
// Fehler provozieren
await row(5).locator('.refs').fill('3-4');
await page.waitForTimeout(50);
ok(/endet in Zeile 5/.test(await page.textContent('.fitch')), 'Fehlermeldung bei falschem Bereich');

// Aufgabe: Beweis mit Musterlösung laden
await page.goto(base + '#/aufgabe/q08'); await page.waitForSelector('.fitch');
await page.click('text=Musterlösung');
await page.click('text=In den Editor laden');
await page.waitForTimeout(100);
ok(/Beweis vollständig/.test(await page.textContent('.fitch .msg')), 'Musterlösung q08 läuft im Editor');
ok(/gelöst/.test(await page.textContent('h1')), 'Aufgabe als gelöst markiert');
await page.screenshot({ path: out + '/05-aufgabe-quantoren.png', fullPage: true });

// Gegenmodell-Aufgabe interaktiv
await page.goto(base + '#/aufgabe/cm03'); await page.waitForSelector('.ext');
ok(/Noch kein Gegenmodell/.test(await page.textContent('main')), 'Startzustand Gegenmodell');
await page.locator('input[aria-label="R⟨0,1⟩"]').check();
await page.locator('input[aria-label="R⟨1,0⟩"]').check();
await page.waitForTimeout(50);
ok(/Gegenmodell gefunden/.test(await page.textContent('main')), 'Gegenmodell für ∀∃ ⇏ ∃∀ gebaut');
await page.screenshot({ path: out + '/06-gegenmodell.png', fullPage: true });

// Prädikatenlogik-Seite
await page.goto(base + '#/praedikatenlogik'); await page.waitForSelector('.ext');
await page.click('text=Automatisch suchen'); await page.waitForTimeout(200);
ok(/Gegenmodell gefunden/.test(await page.textContent('main')), 'Automatische Gegenmodellsuche');

// Frege
await page.goto(base + '#/frege'); await page.waitForSelector('svg.frege');
ok((await page.locator('svg.frege .cond').count()) >= 2, 'Begriffsschrift: Bedingungsstriche');
await page.screenshot({ path: out + '/07-begriffsschrift.png', fullPage: true });
await page.click('#tab-legend'); await page.waitForTimeout(100);
ok((await page.locator('svg.frege').count()) >= 16, 'Zeichen & Axiome gerendert');
await page.screenshot({ path: out + '/08-frege-axiome.png', fullPage: true });
await page.goto(base + '#/aufgabe/fr03'); await page.waitForSelector('svg.frege');
await page.fill('input.formula', 'A & B'); await page.click('text=Prüfen');
ok(/Richtig/.test(await page.textContent('main')), 'Frege-Leseaufgabe');

// Metatheorie
await page.goto(base + '#/metatheorie'); await page.waitForTimeout(100);
ok(/Henkin/.test(await page.textContent('main')), 'Metatheorie-Text');
await page.click('#tab-insp'); await page.waitForSelector('.tt table');
ok(!(await page.textContent('.tt')).includes('✗'), 'Korrektheits-Inspektor: alle Zeilen ⊨');
await page.screenshot({ path: out + '/09-inspektor.png', fullPage: true });

// Aufgabenübersicht + Formalisierung + MC + Klassifikation + NF
await page.goto(base + '#/aufgaben'); await page.waitForSelector('.ex-item');
const n = await page.locator('.ex-item').count();
ok(n >= 120, `Aufgabenliste: ${n} Einträge`);
await page.screenshot({ path: out + '/10-aufgaben.png' });
await page.goto(base + '#/aufgabe/fo08'); await page.waitForSelector('input.formula');
await page.fill('input.formula', 'Ex(Gx & Ay(Gy -> x=y))'); await page.click('text=Prüfen');
ok(/Richtig/.test(await page.textContent('main')), 'Formalisierung (genau ein Gott) akzeptiert Variante');
await page.fill('input.formula', 'Ex Gx'); await page.click('text=Prüfen');
ok(/Nicht äquivalent/.test(await page.textContent('main')), 'Formalisierung: falsche Antwort erkannt');
await page.goto(base + '#/aufgabe/mt01'); await page.waitForSelector('.mc');
await page.locator('.mc input').first().check();
ok(/Korrektheit/.test(await page.textContent('.msg')), 'MC-Frage');
await page.goto(base + '#/aufgabe/tt05'); await page.click('button:text-is("Tautologie")');
ok(/Richtig/.test(await page.textContent('main')), 'Klassifikation');
await page.goto(base + '#/aufgabe/nf01'); await page.fill('input.formula', '(~P | Q) & (P | ~Q)'); await page.click('text=Prüfen');
ok(/Richtig/.test(await page.textContent('main')), 'KNF-Aufgabe');
await page.goto(base + '#/aufgabe/va01'); await page.click('button:text-is("Ungültig")');
await page.locator('select[aria-label="P"]').selectOption('F'); await page.click('text=Gegenbelegung prüfen');
ok(/Gegenbeispiel/.test(await page.textContent('main')), 'Gegenbelegung');
await page.goto(base + '#/hilfe'); ok(/forall x: Calgary/.test(await page.textContent('main')), 'Hilfe');
await page.goto(base); await page.waitForSelector('.tile');
ok(/[1-9]\d* \/ \d+ Aufgaben gelöst/.test(await page.textContent('main')), 'Fortschritt gespeichert');

// Mobil
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
const mp = await m.newPage();
mp.on('pageerror', (e) => errors.push('mobile pageerror: ' + e.message));
await mp.goto(base + '#/aufgabe/nd20'); await mp.waitForSelector('.fl');
await mp.screenshot({ path: out + '/11-mobil-beweis.png', fullPage: true });
await mp.goto(base + '#/frege'); await mp.waitForSelector('svg.frege');
await mp.screenshot({ path: out + '/12-mobil-frege.png' });
// Service Worker
const swOk = await page.evaluate(async () => { const r = await navigator.serviceWorker?.getRegistration(); return !!r; });
ok(swOk, 'Service Worker registriert');

ok(errors.length === 0, 'Keine JS-Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(`${passes} bestanden, ${fails} fehlgeschlagen`);
process.exit(fails ? 1 : 0);
