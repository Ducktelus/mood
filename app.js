const KEY = 'mood', WEEKS = 53;
let db = load();
let sel = dateKey(new Date()); // gewählter Tag im Raster
// fx: was sich seit dem letzten Zeichnen geändert hat, damit genau das animiert wird. Wird nach jedem Zeichnen geleert.
let fx = { intro: true };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const lv = l => l === null ? 'var(--raise)' : `var(--l${l < 0 ? 'n' : ''}${Math.abs(l)})`;
const app = document.getElementById('app');

const svg = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  back: svg('<path d="M15 5l-7 7 7 7"/>', 26),
  down: svg('<path d="M6 9l6 6 6-6"/>', 18),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  dots: svg('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 18),
  check: svg('<path d="M5 12l5 5 9-10"/>', 18),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  grip: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>',
};
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const signed = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0';

function load() {
  const raw = localStorage.getItem(KEY);
  try { const d = clean(JSON.parse(raw)); if (d) return d; } catch {}
  if (raw) localStorage.setItem(KEY + '-defekt', raw); // nichts überschreiben, was sich vielleicht noch retten lässt
  return seed();
}
const save = () => localStorage.setItem(KEY, JSON.stringify(db));
const person = () => db.people.find(p => p.id === db.cur);

const route = () => location.hash === '#/ereignisse' ? eventsPage() : homePage();
// Seitenwechsel: Ereignisse gleiten von rechts herein, zurück nach rechts hinaus (View Transitions).
addEventListener('hashchange', () => {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  if (!document.startViewTransition || calm.matches) return route();
  document.documentElement.dataset.dir = location.hash === '#/ereignisse' ? 'forward' : 'back';
  document.startViewTransition(route);
});

function dayLabel(key) {
  const d = fromKey(key), today = new Date(), diff = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - d) / 864e5);
  const s = d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
  return diff === 0 ? `Heute · ${s}` : diff === 1 ? `Gestern · ${s}` : s;
}

function grid(p) {
  const days = gridDays(new Date(), WEEKS), weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return `<div class="grid-wrap"><div class="wd"><span></span>${['Mo', '', 'Mi', '', 'Fr', '', 'So'].map(s => `<span>${s}</span>`).join('')}</div>
    <div class="grid" id="grid">${weeks.map((w, i) => {
      const first = w.find(d => d.getDate() === 1) || (i === 0 && w[0]), r = weeks.length - 1 - i; // r = Wochen vor heute
      return `<div class="wk"><span class="mo">${first ? first.toLocaleDateString('de-DE', { month: 'short' }) : ''}</span>${w.map((d, row) => {
        const k = dateKey(d), s = score(p, k, db.events), l = level(s);
        // Welle beim Öffnen: nur die sichtbaren Wochen, von links nach rechts bis heute.
        const wave = fx.intro && r < 15 ? ` in" style="--d:${(14 - r) * 45 + row * 20}ms` : '';
        const chg = fx.cell?.k === k ? ` chg" style="--from:${lv(fx.cell.from)}` : '';
        const ring = k === sel && fx.day ? ' ring' : '';
        return `<button class="c${k === sel ? ' sel' : ''}${ring}${wave || chg}" data-k="${k}" ${l === null ? '' : `data-l="${l}"`}
          aria-label="${d.toLocaleDateString('de-DE')}${s === null ? '' : `, Wert ${signed(s)}`}"></button>`;
      }).join('')}</div>`;
    }).join('')}</div></div>`;
}

function homePage() {
  const p = person(), ids = p.days[sel] || [], s = score(p, sel, db.events);
  const count = id => ids.filter(x => x === id).length, manual = count('+') - count('-');
  const old = app.querySelector('#grid'), fromRight = old ? old.scrollWidth - old.scrollLeft - old.clientWidth : 0;
  app.innerHTML = `
    <header><button class="who${fx.intro && fx.who ? ' swap' : ''}" id="who">${esc(p.name)}${I.down}</button>
      <a class="icon" href="#/ereignisse" aria-label="Ereignisse bearbeiten">${I.list}</a>
      <button class="icon" popovertarget="menu" aria-label="Menü">${I.dots}</button>
      <div id="menu" class="menu" popover>
        <button id="exp">Sicherung exportieren</button>
        <label>Sicherung importieren<input id="imp" type="file" accept=".json,application/json" hidden></label>
      </div>
    </header>
    <main>
      ${grid(p)}
      <div class="dh"><h2${fx.day ? ` class="swap-${fx.day}"` : ''}>${dayLabel(sel)}</h2>
        <div class="adj"><button class="icon" data-n="-1" aria-label="Tag allgemein −1">${I.minus}</button>
          <span class="sum${fx.sum ? ' chg' : ''}" ${s === null ? '' : `data-l="${level(s)}"`} ${fx.sum ? `style="--from:${fx.sum.from === null ? 'transparent' : lv(fx.sum.from)}"` : ''}><i${fx.sum ? ` class="roll-${fx.sum.dir}"` : ''}>${s === null ? '–' : signed(s)}</i></span>
          <button class="icon" data-n="1" aria-label="Tag allgemein +1">${I.plus}</button></div></div>
      ${manual ? `<p class="manual">davon allgemein ${signed(manual)}</p>` : ''}
      ${db.events.length ? `<ul class="list${fx.day ? ' swap' : ''}" id="evs">${db.events.map(e => {
        const n = count(e.id), hit = fx.ev?.id === e.id ? fx.ev : null;
        return `<li><button class="ev" data-id="${e.id}" aria-pressed="${n > 0}" aria-label="${esc(e.name)}${n ? `, ${n}-mal` : ''}">
          <span class="box${hit ? (hit.add ? ' pop' : ' dip') : ''}">${n > 1 ? `<i${hit ? ` class="roll-${hit.add ? 'up' : 'down'}"` : ''}>${n}×</i>` : I.check}</span>
          <span class="name">${esc(e.name)}</span><span class="w ${e.weight > 0 ? 'up' : 'down'}">${signed(e.weight)}</span></button>
          ${n ? `<button class="icon minus${hit?.add && n === 1 ? ' in' : ''}" data-drop="${e.id}" aria-label="${esc(e.name)} einmal weniger">${I.minus}</button>` : ''}</li>`;
      }).join('')}
      </ul><p class="hint">Antippen zählt einmal mehr · − nimmt eins weg</p>` : '<p class="empty">Noch keine Ereignisse. <a href="#/ereignisse">Ereignisse anlegen</a></p>'}
    </main>`;
  const g = app.querySelector('#grid');
  g.scrollLeft = g.scrollWidth - g.clientWidth - fromRight; // Abstand zum rechten Rand (neueste Woche) bleibt
  fx = {};
  g.onclick = e => {
    const c = e.target.closest('[data-k]');
    if (!c || c.dataset.k === sel) return;
    fx.day = c.dataset.k > sel ? 'fwd' : 'back'; // später = von rechts
    sel = c.dataset.k; homePage();
  };
  // Ändern, dann merken, was sich bewegt hat: Kästchen (alte Farbe), Tageswert (Richtung), Ereignis.
  const act = (change, ev) => {
    const before = score(p, sel, db.events);
    change();
    const after = score(p, sel, db.events);
    if (after !== before) {
      fx.cell = { k: sel, from: level(before) };
      fx.sum = { from: level(before), dir: (after ?? 0) > (before ?? 0) ? 'up' : 'down' };
    }
    fx.ev = ev;
    save(); homePage();
  };
  app.querySelectorAll('.ev').forEach(b => b.onclick = () => act(() => add(p, sel, b.dataset.id), { id: b.dataset.id, add: true }));
  app.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => act(() => drop(p, sel, b.dataset.drop), { id: b.dataset.drop, add: false }));
  app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => act(() => nudge(p, sel, +b.dataset.n)));
  app.querySelector('#who').onclick = peopleSheet;
  backup();
}

function backup() {
  const menu = app.querySelector('#menu');
  app.querySelector('#exp').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' }));
    a.download = `mood-${dateKey(new Date())}.json`;
    a.click();
    menu.hidePopover();
  };
  app.querySelector('#imp').onchange = async e => {
    const f = e.target.files[0];
    menu.hidePopover();
    if (!f) return;
    try {
      const d = clean(JSON.parse(await f.text()));
      if (!d) throw 0;
      if (!confirm(`${d.people.length} Person(en) und ${d.events.length} Ereignisse importieren? Die aktuellen Daten werden ersetzt.`)) return;
      db = d; save(); route();
    } catch { alert('Das ist keine gültige Sicherungsdatei.'); }
  };
}

// Menü von unten. setup(dialog, close) hängt die Aktionen an.
function sheet(html, setup) {
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.innerHTML = `<div class="in"><div class="handle"></div>${html}</div>`;
  const close = () => {
    if (d.classList.contains('out')) return;
    d.classList.add('out');
    d.addEventListener('animationend', () => d.close(), { once: true });
    setTimeout(() => d.close(), 340);
  };
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  d.onclick = e => { if (e.target === d) close(); };
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
  setup?.(d, close);
}

// Löschen braucht zwei Tipps: der erste fragt nach, der zweite löscht.
function armed(btn, ask, fire) {
  btn.onclick = () => btn.classList.contains('armed') ? fire() : (btn.classList.add('armed'), btn.textContent = ask);
}

function peopleSheet() {
  sheet(`<h3 tabindex="-1" autofocus>Personen</h3>
    <ul class="list people">${db.people.map(p => `<li><button class="pick${p.id === db.cur ? ' on' : ''}" data-id="${p.id}">${esc(p.name)}</button>
      <button class="icon" data-edit="${p.id}" aria-label="${esc(p.name)} bearbeiten">${I.edit}</button></li>`).join('')}</ul>
    <form class="add" id="np"><input name="n" placeholder="Neue Person" required aria-label="Name der neuen Person" enterkeyhint="done"><button class="primary">Anlegen</button></form>`,
  (d, close) => {
    d.querySelectorAll('.pick').forEach(b => b.onclick = () => {
      if (db.cur !== b.dataset.id) fx = { intro: true, who: true };
      db.cur = b.dataset.id; save(); close(); homePage();
    });
    d.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { close(); personSheet(db.people.find(p => p.id === b.dataset.edit)); });
    d.querySelector('#np').onsubmit = e => {
      e.preventDefault();
      const n = e.target.n.value.trim();
      if (!n) return;
      const p = { id: uid(), name: n, days: {} };
      db.people.push(p); db.cur = p.id; fx = { intro: true, who: true }; save(); close(); homePage();
    };
  });
}

function personSheet(p) {
  const n = Object.keys(p.days).length;
  sheet(`<h3 tabindex="-1" autofocus>${esc(p.name)}</h3>
    <form class="add" id="rn"><input name="n" value="${esc(p.name)}" required aria-label="Name" enterkeyhint="done"><button class="primary">Umbenennen</button></form>
    ${db.people.length > 1 ? '<button class="danger wide" id="pd">Person löschen</button>' : ''}`, (d, close) => {
    d.querySelector('#rn').onsubmit = e => {
      e.preventDefault();
      const name = e.target.n.value.trim();
      if (!name) return;
      p.name = name; save(); close(); homePage();
    };
    const del = d.querySelector('#pd');
    if (del) armed(del, n ? `Wirklich löschen? ${n} eingetragene Tage` : 'Wirklich löschen?', () => {
      db.people = db.people.filter(x => x !== p);
      if (db.cur === p.id) db.cur = db.people[0].id;
      save(); close(); homePage();
    });
  });
}

function eventsPage() {
  app.innerHTML = `
    <header><a class="back icon" href="#/" aria-label="Zurück">${I.back}</a><h1>Ereignisse</h1></header>
    <main>
      <ul class="list" id="evl">${db.events.map(e => `
        <li class="tap${fx.flash === e.id ? ' flash' : ''}" data-id="${e.id}"><span class="grip" aria-label="Verschieben">${I.grip}</span>
          <span class="name">${esc(e.name)}</span><span class="w ${e.weight > 0 ? 'up' : 'down'}">${signed(e.weight)}</span></li>`).join('')}
      </ul>
      ${db.events.length ? '<p class="hint">Antippen: Name, Gewicht, Löschen<br>Am Griff ziehen: Reihenfolge</p>' : '<p class="empty">Noch keine Ereignisse.</p>'}
    </main>
    <div class="bar"><button class="primary" id="add">+ Ereignis</button></div>`;
  fx = {};
  const ul = app.querySelector('#evl');
  ul.querySelectorAll('li').forEach(li => li.onclick = e => {
    if (!e.target.closest('.grip')) eventSheet(db.events.find(x => x.id === li.dataset.id));
  });
  dragSort(ul, db.events, () => { save(); eventsPage(); });
  app.querySelector('#add').onclick = () => eventSheet();
}

const WEIGHTS = [-3, -2, -1, 1, 2, 3];
function eventSheet(ev) {
  const w = ev?.weight ?? 1;
  const uses = ev ? db.people.reduce((n, p) => n + Object.values(p.days).filter(ids => ids.includes(ev.id)).length, 0) : 0;
  sheet(`<h3 tabindex="-1" autofocus>${ev ? esc(ev.name) : 'Neues Ereignis'}</h3>
    <form id="ef"><input name="n" value="${ev ? esc(ev.name) : ''}" placeholder="z. B. Gut geschlafen" required aria-label="Name" enterkeyhint="done">
      <p class="sheet-label" id="wl">Wirkung auf den Tag</p>
      <div class="weights" role="radiogroup" aria-labelledby="wl">${WEIGHTS.map(n => `<label class="${n > 0 ? 'pos' : 'neg'}">
        <input type="radio" name="w" value="${n}" ${n === w ? 'checked' : ''}><span>${signed(n)}</span></label>`).join('')}</div>
      ${ev && uses ? `<p class="sheet-hint">Eine Änderung gilt auch für die ${uses} Tage, an denen es eingetragen ist.</p>` : ''}
      <button class="primary wide">${ev ? 'Speichern' : 'Anlegen'}</button></form>
    ${ev ? '<button class="danger wide" id="ed">Ereignis löschen</button>' : ''}`, (d, close) => {
    d.querySelector('#ef').onsubmit = e => {
      e.preventDefault();
      const name = e.target.n.value.trim(), weight = +e.target.w.value;
      if (!name) return;
      const e2 = ev ? Object.assign(ev, { name, weight }) : { id: uid(), name, weight };
      if (!ev) db.events.push(e2);
      fx.flash = e2.id; // geänderte oder neue Zeile leuchtet kurz auf
      save(); close(); eventsPage();
    };
    if (ev) armed(d.querySelector('#ed'), uses ? `Wirklich löschen? Verschwindet aus ${uses} Tagen` : 'Wirklich löschen?', () => {
      db.events = db.events.filter(x => x !== ev);
      for (const p of db.people) for (const [k, ids] of Object.entries(p.days)) {
        const rest = ids.filter(id => id !== ev.id);
        if (rest.length) p.days[k] = rest; else delete p.days[k];
      }
      save(); close(); eventsPage();
    });
  });
}

// Am Griff ziehen: die Zeile hebt sich an und folgt dem Finger, die anderen rücken nach.
// ponytail: kein Auto-Scroll und gleich hohe Zeilen angenommen; reicht für Listen, die auf einen Bildschirm passen.
function dragSort(ul, list, done) {
  ul.querySelectorAll('.grip').forEach(g => g.onpointerdown = e => {
    e.preventDefault();
    const li = g.closest('li'), items = [...ul.children], from = items.indexOf(li);
    const h = li.offsetHeight + parseFloat(getComputedStyle(li).marginBottom), y0 = e.clientY;
    let to = from;
    g.setPointerCapture(e.pointerId);
    li.classList.add('drag');
    li.style.transform = 'scale(1.02)';
    g.onpointermove = ev => {
      const dy = ev.clientY - y0;
      to = Math.max(0, Math.min(items.length - 1, from + Math.round(dy / h)));
      li.style.transform = `translateY(${dy}px) scale(1.02)`;
      items.forEach((it, i) => {
        if (it !== li) it.style.transform = i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : '';
      });
    };
    g.onpointerup = g.onpointercancel = () => {
      g.onpointermove = g.onpointerup = g.onpointercancel = null;
      if (to !== from) list.splice(to, 0, list.splice(from, 1)[0]);
      done();
    };
  });
}

route();
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
