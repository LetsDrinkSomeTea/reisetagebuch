# Anleitung für Agents

Reisetagebuch mit Jekyll auf GitHub Pages (klassischer Pages-Build: nur erlaubte Plugins, Jekyll 3.10, Sass 3.7).
Aufbau und Entwicklung stehen in der `README.md`. Hier steht, wie aus einem neuen Eintrag eine vollständige Seite samt Reisekarte wird.

## Grundsätze
- Texte der Autoren nicht umschreiben. Erlaubt: Tippfehler, Backticks um Orte, Frontmatter. Alles Weitere erst fragen.
- Nichts erfinden: Fehlt eine Angabe oder ist ein Ort nicht eindeutig, Feld weglassen und im Pull Request nennen.
- Originalfotos nicht verkleinern oder verändern, die Galerie zeigt sie in voller Größe.
- Hotels, Hostels und B&Bs kommen auf die Karte. Von privaten Wohnungen nur den Stadtteil nennen, das Repo ist öffentlich.
- Immer Branch und Pull Request, nie direkt auf `main`.

## Laufende und abgeschlossene Reisen
Die Seite dient unterwegs als Nachrichtenquelle und danach als Archiv. Eine Reise gilt als laufend, bis ihr letzter Eintrag
`live_days` Tage alt ist (`_config.yml`). Laufend: neuester Tag zuerst auf Start-, Reise- und Ortsseite, Karte beginnt beim
neuesten Tag. Abgeschlossen: alles ab Tag 1. Es ist nichts umzustellen, `assets/js/site.js` prüft das Datum auch ohne neuen Bau.

## Neuer Tag
1. `journeys/<reise>/tag-<n>.md` nach `_templates/day-template.md` anlegen, Bilder nach `journeys/<reise>/tag-<n>/` (`main.jpg` = Bild des Tages).
   Die englischen Alt-Texte der Vorlage beibehalten, das Layout übersetzt sie.
2. Orte im Text in Backticks setzen. Reihenfolge im Text = Reihenfolge auf der Karte. Abschnitte ab „Highlight“ zählen nicht.
3. Neue Stadt: in `_data/cities.yml` mit `pos` anlegen, Seite unter `places/<land>/`.
4. Verlauf ergänzen: `_data/routen/<reise>.yml` (siehe unten).
5. Hat die Stadt einen Stadtplan: neue Orte in `_data/orte/<stadt>.yml` eintragen.
6. Vorschaubilder, Bildmaße (`_data/bildmasse.json`) und Karte erzeugen und mit committen:
   ```sh
   uv run --with pillow scripts/vorschaubilder.py
   uv run --with shapely --with mapbox-vector-tile --with pyyaml scripts/reisekarte.py <reise>
   ```
7. Seite bauen, Tag unter `/karte/?reise=<reise>` und im Eintrag über „Karte“ ansehen, Pull Request öffnen.

Die Karte liest Titel, Datum, Wetter und Kilometer beim Erzeugen. Werden sie später geändert, Schritt 6 wiederholen;
mit `--ohne-stadtkarten` geht das schnell und ohne neue Kartendaten.

## Neue Reise
In `_data/journeys.yml` anlegen (`name`, `description`, `icon`, `color`), dazu `journeys/<reise>/index.md` wie bei den anderen Reisen.
`color` färbt Fahrkarte, Linie und Knöpfe der Reise: `red`, `green`, `ochre`, `violet`, `teal`, ohne Angabe `blue`.
Eine neue Farbe kommt in `$trip-colors` (`assets/css/style.scss`), mit Kontrast von mindestens 4,5 zu weißer Schrift.

## Rückblick
Nach dem Ende einer Reise: `journeys/<reise>/rueckblick.md` nach `_templates/recap-template.md`. Ausgewählte Momente, nicht alles.
Ich-Form von Julian, im Ton der Einträge, keine Gedankenstriche und keine Semikolons. Nur, was in den Einträgen steht.
- Jede Reise hat eigene Abschnitte (Mario Party, Bars, Tiere). Ein Abschnitt kann Bild, Text, Liste, Balken oder Zitat haben.
- `zahlen`: drei Zahlen für oben, frei gewählt. `bilder`: drei Tage für die Vorschau auf der Reiseseite, der erste auch beim Teilen.
- Bilder als `tag-4/main.jpg`, mit deutschem Alt-Text. Mehrere in einem Absatz stehen nebeneinander.
- Vergleich als Balken: `{% include comparison.html data="Anna 710.003, Julian 696.858" %}`.
- Entwurf immer vom Autor prüfen lassen.

## Verlauf der Reise: `_data/routen/<reise>.yml`
Dateiname = Schlüssel in `_data/journeys.yml`. Ohne Datei erscheint die Reise nicht auf der Karte.

| Feld | Bedeutung |
|---|---|
| `bild` | Tag, dessen Bild die Übersicht zeigt |
| `min_breite` | kleinster Ausschnitt der Übersicht, größer = weiter weg |
| `km_art`, `auto_name` | Text hinter den Kilometern, Name für `auto` in der Legende |
| `karten` | Auflösung (`50m` grob, `10m` fein) und Ausschnitt `[West, Süd, Ost, Nord]`; die erste Karte deckt die ganze Reise ab |
| `bleibt` | wo der Tag endet: `[von Tag, bis Tag, Ort]`, statt Ort auch `nachtzug`, `flugzeug`, `zuhause`; muss alle Tage abdecken |
| `orte` | beschriftete Orte: `[Ort, erster Tag, nacht/ausflug/halt]` |
| `wege` | Fahrten: `[Tag, Verkehrsmittel, [Punkte]]`, Punkte sind Orte oder `[Breite, Länge]` |

Orte stehen mit `pos` in `_data/cities.yml` oder, ohne eigene Seite, in `_data/wegpunkte.yml`.
Verkehrsmittel: `zug` `nacht` (Nachtzug) `auto` (auch Camper) `bus` `flug` `faehre`. Zwischenpunkte nur, damit die Linie ungefähr stimmt.

## Stadtplan: `_data/orte/<stadt>.yml`
Lohnt sich ab zwei Nächten, wenn genug Orte im Text stehen. Dateiname = Schlüssel in `_data/cities.yml`.

- `zeige: orte` für kompakte Städte (Prag, Bergen, Oslo): nummerierte Punkte mit Weg.
- `zeige: viertel` für weitläufige Städte (Tokyo): pro Tag leuchten die Viertel auf. Jeder Ort braucht dann `viertel`.

Felder unter `orte:`

| Feld | Bedeutung |
|---|---|
| `name` | wie in Backticks im Text |
| `pos` | `[Breite, Länge]`, ungefähr reicht |
| `art` | `sehen` `essen` `bar` `natur` `einkaufen` `spielen` `viertel` `ankommen` (dehnt den Ausschnitt nicht) |
| `viertel` | geläufiger Name des Viertels |
| `auch` | andere Schreibweisen im Text |
| `tage` / `nicht` | Tage von Hand setzen / ausschließen (nur erwähnt, aber nicht besucht) |
| `reise` | nur nötig, wenn die Stadt in mehreren Reisen vorkommt und der Eintrag für eine gilt |

Felder unter `unterkunft:` sind `name`, `pos`, `tage` (Tage, an deren Ende dort übernachtet wurde) und `reise`.
Sie erscheint als Haus-Symbol, nicht als Teil des Tageswegs. Bei einem Wechsel innerhalb der Stadt zwei Einträge.
Liegt sie weit draußen: `rand: true` setzt das Symbol mit Entfernung an den Kartenrand.

## Positionen finden
Nominatim und Photon (beide OSM) mit Name und Stadt fragen, höchstens eine Anfrage pro Sekunde. Bei deutschem Namen
ohne Treffer die Landessprache versuchen. Treffer immer prüfen: Liegt er in der Stadt, passt die Art, passt es zum Text?
Beide Dienste liefern auch falsche Treffer. Im Zweifel ohne `pos` eintragen und nachfragen.

## Prüfen
- Das Skript bricht bei fehlenden Tagen und Positionen ab und nennt Orte, die an keinem Tag vorkommen.
- Karte hell und dunkel sowie auf Handybreite ansehen.
- Quellenangabe OpenStreetMap/OpenMapTiles bleibt sichtbar (Pflicht).
- Neue Inhalte von fremden Servern (Bilder, Videos, Schriften) vermeiden, sonst `datenschutz.md` anpassen.
