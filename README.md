# History World

Ein begehbares Archiv für Fragen zur Geschichte. Die Archivhalle enthält ein
Archivbuch und einen Orientierungsglobus. Beide erklären, wie die Sammlung
wächst. Der erste historische Eintrag führt vom Archivbuch auf den Lübecker Markt um 1400.

## Lokal öffnen

Voraussetzung ist Node.js 22.12 oder neuer. Der Pages-Build verwendet Node.js 24.

```sh
npm ci
npm run dev
```

Öffne die von Vite angezeigte Adresse. Mit **Raum betreten** aktivierst du die
Maussteuerung. Gehe mit WASD oder den Pfeiltasten, sieh dich mit der Maus um und
untersuche ein Exponat mit E oder Klick, sobald sein Name angezeigt wird. Mit Esc
pausierst du. Die Exponatkarten unter dem Raum und die Wissensübersicht lassen
sich per Tastatur, Touch oder Maus auch ohne 3D nutzen.

```sh
npm run build
npm run preview
```

Die Produktionsvorschau liegt unter `/history-world/`. Der Build prüft den
Katalog und TypeScript und schreibt die Website nach `apps/web/dist`.

## Eine historische Frage aufnehmen

1. Halte die Frage und eine einfache, eigenständig lesbare Antwort fest. Kläre
   den Ort und den Zeitraum. Verwende Epochenbezeichnungen im jeweiligen
   regionalen Kontext.
2. Prüfe die Aussagen an belastbaren Quellen. Halte im Feld `uncertainty` fest,
   wo Quellen fehlen, Datierungen abweichen oder die Forschung mehrere
   Deutungen vertritt. Kennzeichne in künftigen Szenen, welche Details belegt,
   plausibel ergänzt oder frei gestaltet sind.
3. Ergänze in `packages/archive/catalog.json` unter `entries` einen Eintrag mit
   stabiler `id`, `title`, `question`, `answer`, `place`, `period`,
   `uncertainty`, `sources`, `sceneIds` und `exhibitIds`. Jede Quelle braucht
   `title` und `locator` (z. B. Seite, Inventarnummer oder Kapitel). `url` ist
   optional. Die beiden Referenzlisten dürfen leer sein. Neue Szenen zuerst in
   `scenes` registrieren und bei Bedarf als `planned` markieren.
4. Führe den Build aus, lies den Eintrag in der Vorschau und prüfe alle Links.
   Committe die Änderung. Nach der Veröffentlichung erscheint der Eintrag
   automatisch in der Übersicht und bei seinen verknüpften Exponaten.

Besucher können über die Übersicht lesen und über die Archivhalle auf
verknüpfte Einträge stoßen. Erst veröffentlichungsreife Inhalte ins öffentliche
Repository übernehmen. Bei einer späteren Änderung am Datenformat die
`schemaVersion`, den Prüfer und die Typen gemeinsam anpassen.

## Assets und Lizenzen

Die Geometrie der Halle wird im Quellcode erzeugt. Die Seite verwendet
Systemschriften und liefert ihre Texturen aus dem Repository aus.

- Möbelholz und Fußboden verwenden die Farb- und Normaltexturen
  [Dark Wood](https://polyhaven.com/a/dark_wood) und
  [Dark Wooden Planks](https://polyhaven.com/a/dark_wooden_planks) von Poly Haven.
  Lizenz CC0, für den Browser als WebP komprimiert.
- Der frei gestaltete Globus nutzt eine eigens gerenderte Textur mit den
  gemeinfreien [Landumrissen von Natural Earth](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).
  Die Karte zeigt moderne Küsten als Orientierung in der Halle.
Vor dem Einbau fremder Assets pro Datei Quelle, Urheber, Lizenz, nötige
Namensnennung und Änderungen dokumentieren. Für öffentliche Szenen nur Assets
verwenden, deren Lizenz die beabsichtigte Nutzung und Verbreitung erlaubt.
Die Abhängigkeiten behalten ihre eigenen Lizenzen.

## Struktur und Veröffentlichung

`apps/web` enthält Vue, TypeScript, Vite und Three.js. `packages/archive` enthält
die versionierten Daten und ihre Prüfung. Git ist die Quelle für Änderungen.
Ein späteres Backend kann als eigener Workspace hinzukommen, etwa wenn
Redaktion über den Browser oder Benutzerkonten erforderlich werden.

Unter **Settings → Pages → Build and deployment → Source** muss
**GitHub Actions** ausgewählt sein. Der Workflow prüft Pull Requests gegen
`master` und veröffentlicht Pushes auf `master`. Er kann auf diesem Branch
auch manuell unter **Actions** gestartet werden. Der vorgesehene Pfad ist
`https://nitoh.github.io/history-world/`.

### Die Halle erweitern

`hall.ts` erstellt die Halle, registriert begehbare Flächen mit ihrer Höhe und
liefert Kollisionskörper sowie Zielpunkte für Exponate. `room.ts` steuert
Bewegung, Sichtprüfung und die Kamera. Die Galerie zeigt, wie Flächen
verschiedener Höhen durch eine Folge kurzer Stufen verbunden werden können.
Für einen Anbau oder Keller eine der hinteren Türnischen öffnen, die umgebenden
Kollisionskörper anpassen und den Übergang mit Flächen in erreichbarer
Schritthöhe verbinden. Für einen eigenständigen historischen Schauplatz
eine Szene im Katalog registrieren und später einen eigenen Einstieg anbinden.

Das Archivbuch hat eine Nahansicht, einen Umschlag und ein Inhaltsverzeichnis.
Ergänzte Einträge mit der Exponat-ID `catalog-book` erhalten eigene Buchseiten.
Der Globus hat eine Nahansicht. Ortswahl und Übergänge in historische Szenen
sind dem späteren Ausbau vorbehalten.

### Regale, Lesemodus und Vollbild

Die beschrifteten Regale wählen Werke nach Datum, Titel, Ort, verknüpftem
Schauplatz oder Lesefrequenz aus. `publishedAt` ist optional und hat das Format
`JJJJ-MM-TT`. Einträge ohne Datum folgen den datierten Einträgen in umgekehrter
Reihenfolge des Katalogs. »Häufig gelesen« zählt ausschließlich Buchöffnungen im
lokalen Browser. Ein globales Ranking bräuchte einen gemeinsam genutzten Dienst.

Mit den Pfeiltasten und Enter lässt sich ein Werk öffnen. Leere Zeilen in
`answer` trennen Buchseiten. Quellen und historische Einordnung stehen auf
der letzten Seite. Eine verknüpfte Szene mit Status `available` kann innerhalb
der Halle geöffnet werden, sobald ihr Vue-Modul unter
`apps/web/src/scenes/<szenen-id>.vue` vorhanden ist. Das Modul wird erst beim
Öffnen geladen und beim Zurückkehren zum Buch abgebaut. Der erste Schauplatz zeigt den Lübecker Markt um 1400. Datum und Uhrzeit sind
gestalterisch gesetzt und werden im Buch und im Schauplatz gekennzeichnet.
Mit der Schaltfläche »Zur Archivhalle« oder R gelangst du zur Buchseite zurück.

Vollbild kann vor dem Betreten aktiviert werden. Wenn der Browser natives
Vollbild nicht erlaubt, füllt die Halle das verfügbare Browserfenster. Auf
Touchgeräten bewegt man sich mit den eingeblendeten Pfeiltasten und dreht
die Ansicht durch Wischen. Ein anvisiertes Objekt lässt sich antippen oder
über »Untersuchen« öffnen.

### Stockwerke und Keller

Das begehbare Obergeschoss überspannt die hintere Hallenhälfte. Der vordere
Luftraum bleibt offen, damit die vorhandene Treppe sichtbar in die Etage führt.
Die mittlere Zone im hinteren Teil des Obergeschosses ist als Anschluss für
eine weitere Treppe reserviert. Für den Ausbau dort eine Deckenöffnung und
eine Folge begehbarer Stufen einfügen. Die drei Türen unter dem Geschoss liegen
vollständig unter der Decke.

Der Kellerabgang neben dem Eingang ist als sichtbare Treppe mit Gitter
umgesetzt. Für die Freischaltung den Gitter-Kollisionskörper entfernen, die
Stufen als begehbare Flächen registrieren und an eine Kellerebene anschließen.

Für den Lübecker Markt werden die Oberflächen
[Medieval Red Brick von Rob Tuytel](https://polyhaven.com/a/medieval_red_brick)
und [Stone Floor von Dimitrios Savva](https://polyhaven.com/a/stone_floor)
unter CC0 verwendet. Farb- und Normaltexturen sind als WebP komprimiert.
Die modellierten Figuren sind fiktiv. Ihre Bewegungen und Gesprächstexte
veranschaulichen Rollen auf dem Markt, ohne konkrete Personen zu rekonstruieren.

### Gemeinsames Rendering

Der History World Renderer (`history-renderer.ts`) konfiguriert für jede Szene
Farbraum, Tonemapping, Kantenglättung, Schatten und das Auflösungsbudget.
Er verwaltet die Zeichenfläche und die Anpassung an die Fenstergröße.
Three.js übernimmt die 3D-Darstellung. Architektur, Materialien und Figuren
bleiben Teil der jeweiligen Schauplatzgestaltung. Außenszenen können den
gemeinsamen Himmel mit animierten Wolken und einer zur Lichtquelle passenden
Sonnenscheibe übernehmen. Die Wolkenanimation respektiert reduzierte Bewegung.

Die Spielergrenze des Lübecker Markts bildet die gemauerte Einfriedung.
Die sichtbaren Torflügel und ihr Kollisionskörper markieren den reservierten
Übergang zu einer künftigen Szene. Das Tor und seine beiden Wachen sind Teil
der gestalterischen Rekonstruktion. Hinweise zu Figuren und Objekten schließen
bei einem Abstand von mehr als 3,2 Metern oder nach 16 Sekunden.

#### Bauteile für neue Schauplätze

- `rendering/buildings.ts` erzeugt Häuser aus Maßen und Materialien und liefert
  den Körper für die Kollisionsprüfung. Fenster- und Türöffnungen können auch
  einzeln verwendet werden. Dachziegel werden als Instanzen gerendert,
  feste Fassadendetails pro Material zusammengefasst. Marktgebäude und
  Archivportale verwenden die Komponente.
- `rendering/people.ts` erzeugt Menschen aus Erscheinungsprofil und Kleidung.
  Sie liefert das Modell, einen Kontaktschatten und eine Funktion für die
  Pose mit Knie- und Ellbogengelenken. Rollen, Dialoge, Wege und
  Kollisionsregeln bleiben im Schauplatz.
- `history-renderer.ts` ist die gemeinsame Laufzeit für Farbe, Auflösung,
  Kantenglättung und Schatten. Das AgX-Tonemapping gilt in beiden Welten.

Die Bildtexturen für Teppich, Ledereinbände, Kalkputz und Leinen wurden für das Projekt mit KI erzeugt. Sie dienen der szenischen Ausgestaltung.

Kopfmodell und Texturen: „Infinite, 3D Head Scan“ von Lee Perry-Smith / Infinite-Realities (triplegangers.com), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), übernommen aus den [Three.js-Beispieldateien](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith). Für die Marktszene zugeschnitten, skaliert und eingefärbt.

Das Markt-Tor interpretiert den romanischen Vorgänger des 1444 errichteten Burgtors. Grundriss, Dach und Standort sind szenische Ergänzungen. Quelle: [Hansestadt Lübeck – Burgtor](https://www.luebeck.de/de/stadtleben/tourismus/luebeck/sehenswuerdigkeiten/stadttore/burgtor).

Die beiden gerahmten Gemälde (Hafenlandschaft und Stillleben) sind eigens erzeugte KI-Illustrationen für die Archivhalle.

Marktfiguren: [Medieval Villager von Grab3D](https://grab3d.com/models/characters/medieval-villager/) (CC0), mit individuellen Farben, Proportionen und Kopfbedeckungen. Die weiteren Grundmodelle sind in der Figurenübersicht unten aufgeführt.

### Figuren auf dem Lübecker Markt

| Figur | Grundmodell |
| --- | --- |
| Tuchhändlerin | Bartender |
| Weberin | Old Lady |
| Fischhändler | Medieval Villager |
| Koch | Medieval Villager |
| Töpfer | Medieval Villager |
| Obstverkäuferin | Old Lady |
| Gassenbewohner | Medieval Villager |
| Gassenträger | Medieval Villager |
| Lastenträger | Medieval Villager |
| Kundin | Bartender |
| Geselle | Medieval Villager |
| Torwache links | Medieval Villager |
| Torwache rechts | Medieval Villager |
| Ordensbruder | Monk |

- **Bartender** von CDmir mit TinyWorlds. CC0 laut [Originalquelle](https://opengameart.org/content/bartender). Exportiert wurden Geometrie, Skelett und die getrennten Farbtexturen für Kopf und Haar. Die ursprünglichen Körpertexturen und die beigelegte Ledertextur von MaxDaten entfallen vollständig. Kleidung und Hände verwenden neue, im Projekt erzeugte Materialien.
- **Old Lady** von CDmir. CC0 laut [Originalquelle](https://opengameart.org/content/old-lady). Verwendet werden Geometrie, Skelett und die gepackte Farbtextur. Die ursprüngliche Sitzanimation und die Requisiten sind im Spiel nicht enthalten.
- **Monk** von CDmir mit TinyWorlds. CC0 laut [Originalquelle](https://opengameart.org/content/monk). Verwendet werden Geometrie, Skelett und die gepackten Farbtexturen für Gesicht und Gewand.
- **Medieval Villager** von Grab3D. Das bestehende CC0-Modell liefert Geometrie, Texturen und die Gehbewegung der übrigen Figuren. Die übrigen Posen sowie die Bewegungen der drei neuen Modelle erzeugt der Spielcode.

### Klosterrundgang um 1400

Der östliche Marktweg führt zu einer spielerischen Verdichtung zweier Lübecker Einrichtungen. St. Katharinen war ein Franziskanerkonvent. St. Johannis bestand nach der Trennung des Doppelklosters 1245 als Zisterzienserinnenkonvent weiter. Die Kirche mit ihren Brüdern und der anschließende Johannishof mit seinen Schwestern stehen für getrennte Gemeinschaften. Weglänge, Freitreppe, Innenräume, Garten und Dialoge sind für die Szene gestaltet. Die Gewandunterschiede sind gestalterisch und bilden keine belegte Ranguniform ab.

- [Hansestadt Lübeck, Geschichtliche Zeittafel](https://www.luebeck.de/de/stadtleben/tourismus/luebeck/geschichte/zeittafel)
- [Lübecker Museen, Katharinenkirche](https://www.museen.luebeck.de/de/stadtleben/tourismus/luebeck/sehenswuerdigkeiten/kirchen/katharinenkirche.html)
- [Hansestadt Lübeck, Geschichte der Stiftungen und des Johannisklosters](https://www.luebeck.de/de/rathaus/politik/pil/bi/wicket/resource/org.apache.wicket.Application/doc1566947.pdf)

Die neuen Klosterbauteile, Brunnenbeschläge, Rüstungen, Schleier und Animationen entstehen im Spielcode. Die Szene verwendet die vorhandenen Marktmaterialien sowie die oben genannten Figurenmodelle. Die beiden Wachen tragen eine interpretierte Kombination aus Eisenhut und Plattenschutz. Gespräche erscheinen als Text.

Der erweiterte Rundgang zeigt einen Chor mit Chorgestühl, einen Klausurhof sowie eine Schreibkammer über dem Kapitelsaal. Die Kreuzigungstafel ist ein westfälisches Vergleichswerk um 1400 aus Bielefeld, kein überliefertes Lübecker Inventar. Bildquelle und Rechte: Meister des Berswordt-Altars, *The Crucifixion*, The Metropolitan Museum of Art, Rogers Fund 1943, 43.161, Public Domain (Open Access). Die verkleinerte Museumsaufnahme wird im Spiel in einem eigenen Rahmen gezeigt. [Sammlungseintrag](https://www.metmuseum.org/art/collection/search/436997)

Für die steilen giebelständigen Speicher- und Dielenhäuser dienten der [Gestaltungsleitfaden der Hansestadt](https://www.luebeck.de/files/stadtentwicklung/stadtplanung/Gr%C3%BCndungsviertel/GV_Der%20Gestaltungsleitfaden.pdf) und das [St. Annen-Museum](https://st-annen-museum.de/das-innere-des-luebecker-weltkulturerbes) als Referenzen. Ziegelboden, Gewölbe, Rahmen, Mobiliar, Dachstaffelung und Animationsänderungen sind eigene Arbeiten für diese Rekonstruktion.

Die lokale Klosterfassung nutzt die Gehrotationen des CC0-Marktmanns als Bewegungsquelle für die eigenständigen Skelette von Bartender, Old Lady und Monk. Körpermaße und Hautgewichte bleiben modellspezifisch. Der Habit des Bruders wurde am Gürtel schmaler gefasst und der Saum in Falten gelegt. Kräuter, Beete, Fenster, Balkendecke und Bücherregal sind eigene Spielgeometrie. Pflanzplan, Schreibkammer und Raumfolge sind freie Rekonstruktionen. Die unterschiedlichen Parzellenbreiten und steilen Giebel orientieren sich am [Gestaltungsleitfaden zum Lübecker Gründungsviertel, S. 10](https://www.luebeck.de/files/stadtentwicklung/stadtplanung/Gr%C3%BCndungsviertel/GV_Der%20Gestaltungsleitfaden.pdf#page=10).

Die Lübecker Museen beschreiben den zweigeschossigen Chor der Katharinenkirche und den Zugang der Brüder zum Chorgestühl. Die Spiel-Schreibkammer über dem Kreuzgang ist eine separate freie Raumgestaltung. [Museumstext, S. 42](https://die-luebecker-museen.de/file/lm_qimage-2017-q3-v1_web.pdf#page=42)
