# Mood-App: Design

## Ziel
Stimmung mehrerer Personen über die Zeit sehen, wie die GitHub-Beitragsanzeige: ein Kästchen pro Tag, Farbe = wie gut der Tag war. Der Tageswert entsteht aus Ereignissen („gut geschlafen“, „Streit“), nicht aus einer direkten Note.

## Entschieden (von Luca)
- Web-App, auf dem Handy per Browser installiert, wie die Gym-App.
- Luca trägt für alle Personen selbst auf seinem Handy ein. Kein Server, kein Abgleich zwischen Geräten.
- Mehrere Personen, jede mit eigenem Raster.
- Eine gemeinsame Ereignisliste für alle Personen.
- Ereignisse sind sortierbar.

## Ansätze
- **Gewählt: wie die Gym-App.** Reines HTML/CSS/JS, `localStorage`, Service Worker für offline, GitHub Pages, JSON-Sicherung (Export/Import). Gleiche Pflege wie Gym.
- Framework (React o. Ä.): Build-Schritt und Abhängigkeiten ohne Gewinn. Verworfen.
- Mit Server/Sync: nicht nötig, weil nur ein Gerät einträgt. Verworfen.

## Verhalten (Claudes Vorschläge, von Luca bestätigt)
- **Ereignis:** Name + Gewicht −3 … +3.
- **Tageswert:** Summe der Gewichte der angetippten Ereignisse. Jedes Ereignis höchstens einmal pro Tag.
- **Farbe:** rot (schlecht) → grau (0) → grün (gut), mehrere Stufen. Tage ohne Eintrag bleiben leer, damit „neutral“ und „nicht eingetragen“ unterscheidbar sind.
- **Eintragen:** Kästchen antippen, heute ist vorausgewählt. Darunter die Ereignisliste zum An-/Abhaken.
- **Sortieren:** Reihenfolge per Ziehen, wie die Übungen in der Gym-App.
- **Personen:** oben umschaltbar, anlegen, umbenennen, löschen.

## Claudes Entscheidungen (zum Prüfen)
- Name „Mood“, Ordner `Apps/mood`, eigenes Repo, gleicher dunkler Stil wie Gym.
- Raster: Wochen als Spalten (Mo–So als Zeilen), neueste rechts, ältere per Wischen nach links.
- Farbstufen (geändert auf Lucas Wunsch): je Seite 5 Stufen, je 5 Punkte eine Stufe (1–5, 6–10, 11–15, 16–20, ab 21); leicht = hell, stark = dunkelrot bzw. gesättigtes Grün.
- Gewicht eines Ereignisses ändern wirkt auch rückwirkend (Tage speichern nur, welche Ereignisse zutrafen).
- Ereignis löschen: mit Rückfrage, verschwindet auch aus vergangenen Tagen.
- Startdaten: eine Person „Ich“ und ein paar Beispiel-Ereignisse (Gut geschlafen +2, Schlecht geschlafen −2, Sport +1, Zeit draußen +1, Stress −1, Streit −2), alles änderbar.

## Nicht-Ziele
Kein Server, kein Login, keine Statistiken/Diagramme über das Raster hinaus, keine Notizen pro Tag, keine Erinnerungen. Kann später kommen.

## Datenmodell
```
{ people: [{ id, name, days: { "2026-12-16": [eventId, …] } }],
  events: [{ id, name, weight }] }   // Reihenfolge der Liste = Sortierung
```
