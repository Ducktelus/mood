// node test.js – prüft die Rechenlogik. Keine Ausgabe = alles ok.
const assert = require('assert');
const { dateKey, score, level, gridDays, clean, seed, add, drop, nudge } = require('./logic.js');

assert.strictEqual(level(null), null);
assert.strictEqual(level(0), 0);
assert.strictEqual(level(1), 1);
assert.strictEqual(level(5), 1);
assert.strictEqual(level(-6), -2);
assert.strictEqual(level(20), 4);
assert.strictEqual(level(21), 5);
assert.strictEqual(level(-99), -5);

const events = [{ id: 'a', name: 'A', weight: 2 }, { id: 'b', name: 'B', weight: -2 }];
const p = { days: { '2026-12-16': ['a', 'b', 'weg'], '2026-12-15': ['a'] } };
assert.strictEqual(score(p, '2026-12-16', events), 0); // Summe 0 = grau, nicht leer
assert.strictEqual(score(p, '2026-12-15', events), 2);
assert.strictEqual(score(p, '2026-12-14', events), null);

// Über den Sommerzeitwechsel (29.03.2026) lückenlos, beginnt Montag, endet heute.
const days = gridDays(new Date(2026, 3, 8), 4);
assert.strictEqual(days[0].getDay(), 1);
assert.strictEqual(dateKey(days[days.length - 1]), '2026-04-08');
const keys = days.map(dateKey);
assert.strictEqual(new Set(keys).size, keys.length);
for (let i = 1; i < days.length; i++) assert.strictEqual(Math.round((days[i] - days[i - 1]) / 864e5), 1);

assert.strictEqual(clean({}), null);
assert.strictEqual(clean(null), null);
const s = clean(seed());
assert.strictEqual(s.people.length, 1);
// Unsinnige Werte werden repariert: Gewicht begrenzt, unbekannte Tage-Einträge fallen raus.
const c = clean({ people: [{ name: 'X', days: { '2026-01-01': ['e1', 'nix'], kaputt: 5 } }], events: [{ id: 'e1', name: 'E', weight: 9 }] });
assert.strictEqual(c.events[0].weight, 3);
assert.deepStrictEqual(c.people[0].days, { '2026-01-01': ['e1'] });
assert.ok(c.cur);

// Mehrfach: ein Ereignis darf öfter am Tag zählen, Import behält das.
const m = clean({ people: [{ name: 'X', days: { '2026-01-01': ['e1', 'e1', '+'] } }], events: [{ id: 'e1', name: 'E', weight: -1 }] });
assert.deepStrictEqual(m.people[0].days['2026-01-01'], ['e1', 'e1', '+']);
assert.strictEqual(score(m.people[0], '2026-01-01', m.events), -1);

// add / drop: eins dazu, eins weg; leerer Tag verschwindet.
const q = { days: {} }, k = '2026-02-02';
add(q, k, 'a'); add(q, k, 'a');
assert.deepStrictEqual(q.days[k], ['a', 'a']);
drop(q, k, 'a'); drop(q, k, 'a');
assert.strictEqual(k in q.days, false);

// nudge: allgemeines ±1. Minus nach Plus hebt sich auf, statt beides zu speichern.
nudge(q, k, 1); nudge(q, k, 1);
assert.strictEqual(score(q, k, events), 2);
nudge(q, k, -1);
assert.deepStrictEqual(q.days[k], ['+']);
nudge(q, k, -1); nudge(q, k, -1);
assert.deepStrictEqual(q.days[k], ['-']);
assert.strictEqual(score(q, k, events), -1);
