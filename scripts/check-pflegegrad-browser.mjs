/** Interaktiver PNOG-Grenzfall im fertigen Build; npm i --no-save playwright. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { statischerServer } from './static-server.mjs';

const server = await statischerServer('dist');
const browser = await chromium.launch({
  ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}),
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const fehler = [];
  page.on('pageerror', e => fehler.push(String(e)));
  for (const [datum, punkte, grad] of [['2026-12-31','27,5',2], ['2027-01-01','25',1]]) {
    await page.goto(server.base + '/pflegegrad-berechnen/');
    const datumfeld = page.getByLabel('Maßgebliches Datum (2026 oder 2027)');
    const weiter = page.getByRole('button', { name: 'Weiter', exact: true });
    assert.ok(await weiter.isDisabled(), 'Datum darf nicht stillschweigend geraten werden');
    await datumfeld.fill(datum);
    await weiter.waitFor();
    await page.getByText(`Berechnung nach Rechtsstand ${datum.slice(0,4)}.`).waitFor();
    // Mobilität 6 und Selbstversorgung 10 Einzelpunkte; alle übrigen 0.
    for (let modul = 1; modul <= 6; modul++) {
      if (modul !== 5) {
        const radios = page.locator('fieldset input[type=radio]');
        const gruppen = await radios.evaluateAll(nodes => [...new Set(nodes.map(n => n.name))]);
        assert.ok(gruppen.length > 0);
        for (const [i, name] of gruppen.entries()) {
          const stufe = modul === 1 && i < 2 ? 3 : modul === 4 && i < 3 ? 3 : modul === 4 && i === 3 ? 1 : 0;
          const input = page.locator(`input[name="${name}"]`).nth(stufe);
          await input.locator('..').click();
          assert.ok(await input.isChecked(), name);
        }
      }
      if (modul < 6) await weiter.click();
      else await page.getByRole('button', { name: 'Einschätzung anzeigen' }).click();
    }
    await page.getByText(`${punkte} von 100 Punkten`, { exact: true }).waitFor();
    await page.getByText(`Pflegegrad ${grad}`, { exact: true }).first().waitFor();
    assert.ok(await page.getByText('kein Vorschlag zur Herabstufung', { exact: false }).isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log(`${datum}: ${punkte} Punkte, Pflegegrad ${grad}`);
  }
  for (const pfad of ['/pflegegrad-1/', '/pflegegrad-2/', '/pflegegeld-tabelle/', '/pflegegrad-beantragen/']) {
    await page.goto(server.base + pfad);
    const text = await page.locator('main').innerText();
    if(pfad.includes('beantragen')) assert.match(text, /30\. April 2027/);
    else {
      assert.match(text, /Was sich am 1\. Januar 2027 ändert/);
      assert.match(text, /393\s*€/);
      assert.match(text, /unter 25 Jahren/);
      assert.match(text, /bis 31\.12\.2026 im Überblick/);
      if(pfad.includes('pflegegrad-1')) assert.match(text, /Heimzuschuss|Pflegeheimzuschuss/);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), pfad);
  }
  assert.deepEqual(fehler, []);
  console.log('Übergangsangaben und mobile Darstellung geprüft; keine Laufzeitfehler.');
} finally { await browser.close(); await server.schliessen(); }
