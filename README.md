# History World

Ein begehbares Archiv für Fragen zur Geschichte. Das Archivzimmer enthält ein
Archivbuch und einen Orientierungsglobus. Beide erklären, wie die Sammlung
wächst. Die Wissensübersicht startet mit null historischen Einträgen.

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

Besucher können über die Übersicht lesen und über das Archivzimmer auf
verknüpfte Einträge stoßen. Erst veröffentlichungsreife Inhalte ins öffentliche
Repository übernehmen. Bei einer späteren Änderung am Datenformat die
`schemaVersion`, den Prüfer und die Typen gemeinsam anpassen.

## Assets und Lizenzen

Die Geometrie des ersten Raums wird im Quellcode erzeugt. Die Seite verwendet
Systemschriften und bindet keine externen Bilder, Modelle oder Klänge ein.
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
