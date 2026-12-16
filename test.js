// node test.js – prüft die Rechenlogik. Keine Ausgabe = alles ok.
const assert = require('assert');
const { dateKey, score, level, gridDays, clean, seed } = require('./logic.js');

assert.strictEqual(level(null), null);
assert.strictEqual(level(0), 0);
assert.strictEqual(level(2), 1);
assert.strictEqual(level(-3), -2);
assert.strictEqual(level(9), 3);
assert.strictEqual(level(-5), -3);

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
