import { useState } from 'preact/hooks';
import { LAENDER, BUND, monatsbetrag } from '../data/eigenanteile';

const regionen = [BUND, ...LAENDER];
const euro = (wert: number) => wert.toLocaleString('de-DE', {style:'currency', currency:'EUR', maximumFractionDigits:0});

export default function HeimBudget({ start }: { start: string }) {
  const [code, setCode] = useState(start);
  const [monate, setMonate] = useState('0');
  const land = regionen.find(l => l.code === code)!;
  const bisher = Number(monate);
  const gueltig = /^\d{1,4}$/.test(monate);
  const plan = Array.from({ length: 12 }, (_, i) => monatsbetrag(land, bisher + i));
  const summe = plan.reduce((a,b) => a + b, 0);
  const wechsel = plan.findIndex(wert => wert !== plan[0]);
  return <section class="mt-8 max-w-prose border-t-4 border-marker bg-paper p-5">
    <h2 class="font-display text-2xl">Zwölf Monate im Pflegeheim planen</h2>
    <p class="mt-2">Für Pflegegrad 2 bis 5 mit den Durchschnittskosten vom Juli 2026. Für Ihre Planung 2027 bleiben die Preise im Beispiel konstant.</p>
    <label class="mt-4 block">Bundesland
      <select class="mt-1 w-full border p-2" value={code} onChange={e => setCode(e.currentTarget.value)}>
        {regionen.map(l => <option value={l.code} key={l.code}>{l.name}</option>)}
      </select>
    </label>
    <label class="mt-3 block">Bereits angerechnete Monate vor Planungsbeginn
      <input class="mt-1 w-full border p-2" inputMode="numeric" value={monate} onInput={e => setMonate(e.currentTarget.value)} />
    </label>
    <div class="mt-4" role="status">
      {gueltig ? <>
        <strong class="font-display text-2xl">{euro(summe)} Eigenanteil in zwölf Monaten</strong>
        <p>{wechsel > 0 ? `${wechsel} × ${euro(plan[0])}, danach ${12 - wechsel} × ${euro(plan[wechsel])}` : `12 × ${euro(plan[0])}`}</p>
      </> : 'Bitte geben Sie die bisherige Dauer in ganzen Monaten ein, beim Einzug 0.'}
    </div>
    <p class="mt-3 text-sm">Ab dem 13., 25. und 37. Leistungsmonat steigt der Zuschlag zum Pflegeanteil.
      Auch angefangene Leistungsmonate zählen. Vergleichen Sie die Dauer mit der Angabe Ihrer Pflegekasse.
      <a class="underline" href="https://www.gesetze-im-internet.de/sgb_11/__43c.html"> § 43c SGB XI</a></p>
  </section>;
}
