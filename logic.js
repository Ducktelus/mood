// Reine Rechenlogik ohne DOM. Im Browser global, in Node per require (test.js).
// Daten: { cur: personId, people: [{ id, name, days: { 'YYYY-MM-DD': [eventId, …] } }], events: [{ id, name, weight }] }
// Reihenfolge von events = Sortierung der Liste. Ein Ereignis darf mehrfach pro Tag vorkommen.
// '+' und '-' sind das allgemeine ±1 ohne Ereignis.
const NUDGE = { '+': 1, '-': -1 };

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = n => String(n).padStart(2, '0');
const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

// Tageswert = Summe der Gewichte. null = nichts eingetragen (leeres Kästchen), 0 = neutral (grau).
function score(person, key, events) {
  const ids = person.days[key];
  if (!ids?.length) return null;
  return ids.reduce((s, id) => s + (NUDGE[id] ?? events.find(e => e.id === id)?.weight ?? 0), 0);
}

// Farbstufe −5 … 5: je 5 Punkte eine Stufe (1–5 → 1, 6–10 → 2 …), ab ±21 die stärkste.
const level = s => s === null ? null : Math.sign(s) * Math.min(5, Math.ceil(Math.abs(s) / 5));

// Alle Tage von Montag vor (weeks − 1) Wochen bis heute. Per Kalenderrechnung, nicht per Millisekunden,
// sonst verrutscht beim Sommerzeitwechsel ein Tag.
function gridDays(today, weeks) {
  const back = (today.getDay() + 6) % 7 + (weeks - 1) * 7; // Tage zurück bis zum Montag der ersten Woche
  return Array.from({ length: back + 1 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - back + i));
}

// Daten prüfen und reparieren, damit eine kaputte Datei die App nie lahmlegt. null = gar nicht lesbar.
function clean(d) {
  if (!d || !Array.isArray(d.people) || !Array.isArray(d.events)) return null;
  const obj = v => v && typeof v === 'object';
  const str = (v, def) => typeof v === 'string' && v.trim() ? v.trim() : def;
  const events = d.events.filter(obj).map(e => ({ id: str(e.id, uid()), name: str(e.name, 'Ereignis'),
    weight: Math.max(-3, Math.min(3, Math.round(+e.weight) || 1)) }));
  const ids = new Set(events.map(e => e.id));
  const people = d.people.filter(obj).map(p => {
    const days = {};
    for (const [k, v] of Object.entries(obj(p.days) ? p.days : {})) {
      const ok = /^\d{4}-\d\d-\d\d$/.test(k) && Array.isArray(v) ? v.filter(id => ids.has(id) || id in NUDGE) : [];
      if (ok.length) days[k] = ok;
    }
    return { id: str(p.id, uid()), name: str(p.name, 'Person'), days };
  });
  if (!people.length) return null;
  return { cur: people.some(p => p.id === d.cur) ? d.cur : people[0].id, people, events };
}

const add = (p, k, id) => (p.days[k] ||= []).push(id);
// Eins davon wegnehmen. false, wenn es keins gab. Leerer Tag verschwindet ganz.
function drop(p, k, id) {
  const ids = p.days[k], i = ids ? ids.lastIndexOf(id) : -1;
  if (i < 0) return false;
  ids.splice(i, 1);
  if (!ids.length) delete p.days[k];
  return true;
}
// Allgemeines ±1: hebt erst die Gegenrichtung auf, statt + und − nebeneinander zu speichern.
const nudge = (p, k, d) => drop(p, k, d > 0 ? '-' : '+') || add(p, k, d > 0 ? '+' : '-');

function seed() {
  const ev = [['Gut geschlafen', 2], ['Schlecht geschlafen', -2], ['Sport', 1], ['Zeit draußen', 1], ['Stress', -1], ['Streit', -2]];
  const p = { id: uid(), name: 'Ich', days: {} };
  return { cur: p.id, people: [p], events: ev.map(([name, weight]) => ({ id: uid(), name, weight })) };
}

if (typeof module !== 'undefined') module.exports = { uid, dateKey, fromKey, score, level, gridDays, clean, seed, add, drop, nudge };
