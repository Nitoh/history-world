export const upperFloorHeight = 4.05

export const shelves = [
  { id: 'recent', title: 'Neueste Werke', description: 'Die zuletzt aufgenommenen Texte und Schriften.', side: -1, z: 10, height: 0 },
  { id: 'popular', title: 'Häufig gelesen', description: 'Die am häufigsten geöffneten Werke auf diesem Gerät.', side: -1, z: 5, height: 0 },
  { id: 'topics', title: 'Alle Werke', description: 'Der vollständige Bestand nach Titel.', side: -1, z: -1, height: 0 },
  { id: 'places', title: 'Orte und Regionen', description: 'Werke nach dem Ort ihrer Handlung.', side: 1, z: -1, height: 0 },
  { id: 'scenes', title: 'Historische Schauplätze', description: 'Werke mit einem verknüpften historischen Schauplatz.', side: 1, z: -6, height: 0 },
  { id: 'online-sources', title: 'Quellen im Netz', description: 'Werke mit mindestens einer online erreichbaren Quellenangabe.', side: -1, z: -6, height: 0 },
  { id: 'long-reads', title: 'Vertiefungen', description: 'Antworten, die sich über mehrere Leseseiten erstrecken.', side: -1, z: -11, height: 0 },
  { id: 'planned', title: 'Reisen in Vorbereitung', description: 'Werke mit einem vorgesehenen historischen Schauplatz.', side: 1, z: -11, height: 0 },
  { id: 'periods', title: 'Zeiträume', description: 'Werke nach ihrer Zeitangabe.', side: -1, z: -11, height: upperFloorHeight },
  { id: 'sources', title: 'Quellenregister', description: 'Werke nach ihrer ersten Quellenangabe. Beim Öffnen gelangst du direkt zu den Quellen.', side: -1, z: -6, height: upperFloorHeight },
  { id: 'questions', title: 'Fragen A–Z', description: 'Werke nach der historischen Frage, mit der sie beginnen.', side: -1, z: -1, height: upperFloorHeight },
  { id: 'uncertainties', title: 'Einordnung', description: 'Werke mit direktem Einstieg in die historische Einordnung und Quellen.', side: 1, z: -11, height: upperFloorHeight },
  { id: 'available', title: 'Begehbare Schauplätze', description: 'Werke, von denen aus du bereits in einen historischen Schauplatz eintauchen kannst.', side: 1, z: -6, height: upperFloorHeight },
  { id: 'catalog', title: 'Aus dem Archivbuch', description: 'Die im großen Archivbuch verzeichneten Werke.', side: 1, z: -1, height: upperFloorHeight },
] as const

export type Shelf = typeof shelves[number]
