import { buildFlorence, buildNeuschwanstein, buildNotreDame, buildPantheon, buildPisa, buildVersailles } from "./monuments.js";


const builders = {
  pantheon: buildPantheon,
  "notre-dame": buildNotreDame,
  "florence-cathedral": buildFlorence,
  versailles: buildVersailles,
  neuschwanstein: buildNeuschwanstein,
  "pisa-cathedral": buildPisa,
};

function component(id, name, style, role, note) {
  return { id, name, style, role, note };
}

export const styleFilters = [
  { id: "all", label: "All" },
  { id: "ancient-roman", label: "Ancient Roman" },
  { id: "romanesque", label: "Romanesque" },
  { id: "gothic", label: "Gothic" },
  { id: "renaissance", label: "Renaissance" },
  { id: "baroque", label: "Baroque" },
  { id: "historicism", label: "Historicism" },
];

export const buildings = [
  {
    id: "pantheon",
    index: 1,
    name: "Pantheon",
    location: "Rome, Italy",
    styles: ["ancient-roman"],
    styleLabel: "Ancient Roman",
    prompt: "Open the rotunda and look up into the coffers.",
    startYear: 118,
    endYear: 128,
    dateLabel: "c. 118–128 CE",
    events: [
      { year: -25, label: "Earlier temple on this site", kind: "origin" },
      { year: 128, label: "Hadrianic rotunda standing", kind: "end" },
      { year: 609, label: "Consecrated as a church", kind: "modification" },
    ],
    model: "./assets/models/pantheon.glb",
    camera: { position: [6.4, 3.4, 8.2], target: [0.1, 1.8, 0.6], fov: 33, min: 3.2, max: 18 },
    sectionCamera: { position: [7.4, 3.3, 8.6], target: [0, 1.6, 0.2], fov: 34 },
    meshMap: { Rotunda: "rotunda", Dome: "dome", Oculus: "oculus", Columns: "columns", Portico: "portico", Pediment: "pediment", Interior: "floor" },
    components: [
      component("rotunda", "Rotunda", "Ancient Roman", "A thick concrete drum that holds the dome and shapes one circular room.", "The cylinder is the building. Open it to see the niches and the floor."),
      component("dome", "Dome", "Ancient Roman", "The shell that closes the room. Its crown is left open.", "Split the shell to compare the outer dome with the coffered ceiling inside."),
      component("oculus", "Oculus", "Ancient Roman", "The only large light source, and a way of lightening the crown.", "About 8.2 metres across in the real building. This opening is a study, not a survey."),
      component("columns", "Corinthian columns", "Ancient Roman", "The portico order: shafts, capitals, and the load of the porch.", "Isolate one row to read capital, shaft, and base."),
      component("portico", "Portico", "Ancient Roman", "The porch that joins a temple front to a round room.", "It belongs to the facade, not to the dome."),
      component("pediment", "Pediment", "Ancient Roman", "The triangle that announces a temple front.", "The sculpture is gone. The shape remains."),
      component("floor", "Floor", "Ancient Roman", "A circular pavement under the oculus.", "The rings mark the centre of the room."),
      component("niches", "Wall niches", "Ancient Roman", "Hollows in the drum that lighten the wall and hold statues.", "They read only when the shell is open."),
      component("interior-columns", "Interior columns", "Ancient Roman", "A ring of orders standing inside the drum.", "They scale the wall between the floor and the vault."),
      component("coffers", "Coffered ceiling", "Ancient Roman", "Recesses that thin the vault and measure the curve.", "Five rings in the real dome. This study uses four."),
      component("foundation", "Foundation", "Ancient Roman", "The steps that set the temple above the square.", "The porch is approached, not entered at ground level."),
    ],
    build: buildPantheon,
  },
  {
    id: "notre-dame",
    index: 2,
    name: "Notre-Dame Cathedral",
    location: "Paris, France",
    styles: ["gothic"],
    styleLabel: "Gothic",
    prompt: "Separate the nave and find the piers inside.",
    startYear: 1163,
    endYear: 1345,
    dateLabel: "c. 1163–1345",
    events: [
      { year: 1163, label: "Work begins", kind: "origin" },
      { year: 1345, label: "Medieval building largely complete", kind: "end" },
      { year: 1859, label: "Viollet-le-Duc spire", kind: "modification" },
      { year: 2019, label: "Fire", kind: "modification" },
    ],
    model: "./assets/models/notre-dame.glb",
    camera: { position: [8.2, 4.4, 9.4], target: [0, 1.6, 0.4], fov: 34, min: 5, max: 20 },
    sectionCamera: { position: [6.2, 2.8, 6.4], target: [0, 1.3, 0.2], fov: 34 },
    meshMap: { Nave: "nave", Towers: "towers", Rose: "rose", Portals: "portals", Buttresses: "buttresses", Spire: "spire", Interior: "interior" },
    components: [
      component("nave", "Nave", "Gothic", "The long vessel. The walls can peel apart because the vault is carried by piers.", "What you see inside is a study of that skeleton, not a measured interior."),
      component("towers", "Towers", "Gothic", "The twin western towers, flat-topped.", "They are mass, not spires."),
      component("rose", "Rose window", "Gothic", "A wheel of stone and glass in the west front.", "The tracery is the structure of the opening."),
      component("portals", "Portals", "Gothic", "Three pointed doors. The centre one is the deepest.", "The pointed arch is the Gothic threshold."),
      component("buttresses", "Flying buttresses", "Gothic", "Arms that carry the vault's thrust outside the wall.", "They are why the wall can be opened into windows."),
      component("spire", "Spire", "Gothic", "A needle over the crossing. The famous one is a nineteenth-century restoration.", "It is a crown, not the roof of the nave."),
      component("interior", "Interior", "Gothic", "Piers, a floor, and a simple vault.", "Open the nave to walk the eye down the vessel."),
      component("foundation", "Foundation", "Gothic", "The aisle bases and the ground line.", "The aisles wrap the taller nave."),
    ],
    build: buildNotreDame,
  },
  {
    id: "florence-cathedral",
    index: 3,
    name: "Florence Cathedral",
    location: "Florence, Italy",
    styles: ["gothic", "renaissance"],
    styleLabel: "Gothic / Renaissance",
    prompt: "Lift the dome off the drum.",
    startYear: 1296,
    endYear: 1436,
    dateLabel: "1296–1436",
    events: [
      { year: 1296, label: "Cathedral begun", kind: "origin" },
      { year: 1436, label: "Dome closed", kind: "end" },
      { year: 1461, label: "Lantern completed", kind: "modification" },
    ],
    model: "./assets/models/florence-cathedral.glb",
    camera: { position: [8.6, 4.6, 9.2], target: [0.4, 2, -0.2], fov: 34, min: 5.5, max: 22 },
    sectionCamera: { position: [6.4, 3.2, 6.8], target: [0, 1.5, 0], fov: 34 },
    meshMap: { Nave: "nave", Drum: "drum", Dome: "dome", Lantern: "lantern", Campanile: "campanile" },
    components: [
      component("nave", "Nave", "Gothic", "The long Gothic body that approaches the dome.", "Open it to see a hall of piers."),
      component("drum", "Drum", "Renaissance", "The octagonal waist the dome sits on.", "It lifts the vault above the crossing."),
      component("dome", "Dome", "Renaissance", "Brunelleschi's double shell, studied here as one outer form.", "The real dome is two shells. This study is a single plaster vault."),
      component("lantern", "Lantern", "Renaissance", "The marble temple that closes and lights the crown.", "It was finished after the dome."),
      component("campanile", "Campanile", "Gothic", "Giotto's bell tower, separate from the dome.", "A vertical stack beside the body."),
      component("interior", "Interior", "Gothic", "Piers, pointed arches, and a ribbed vault under the nave.", "Open the shell. The markers inside appear once the section is far enough."),
      component("foundation", "Foundation", "Gothic", "The platform of the church.", "Everything else is stacked on this line."),
    ],
    build: buildFlorence,
  },
  {
    id: "versailles",
    index: 4,
    name: "Palace of Versailles",
    location: "Versailles, France",
    styles: ["baroque"],
    styleLabel: "Baroque",
    prompt: "Open the pavilion and look along the gallery.",
    startYear: 1661,
    endYear: 1710,
    dateLabel: "1661–1710",
    events: [
      { year: 1623, label: "Hunting lodge", kind: "origin" },
      { year: 1661, label: "Louis XIV's campaign begins", kind: "end" },
      { year: 1682, label: "Court moves to Versailles", kind: "modification" },
    ],
    model: "./assets/models/versailles.glb",
    camera: { position: [0.4, 4.8, 14.5], target: [0, 1.2, 0], fov: 32, min: 8, max: 28 },
    sectionCamera: { position: [6.5, 2.6, 8], target: [0, 1, 0], fov: 32 },
    meshMap: { Center: "center", Wings: "wings", Roof: "roof", Gallery: "gallery" },
    components: [
      component("center", "Central pavilion", "Baroque", "The accent on a very long front.", "Open it to see the gallery behind the pediment."),
      component("wings", "Wings", "Baroque", "Repeated ranges that stretch the palace sideways.", "The plan is horizontal. The wings do the stretching."),
      component("roof", "Roof", "Baroque", "A long roofline with chimneys, not a dome.", "French Baroque here is an attic line, not a cupola."),
      component("gallery", "Hall of Mirrors", "Baroque", "A run of windows and piers. The real hall faces the garden.", "This is a spatial diagram of that enfilade."),
      component("court", "Court", "Baroque", "The ground the wings enclose.", "The building is as much a terrace as a block."),
    ],
    build: buildVersailles,
  },
  {
    id: "neuschwanstein",
    index: 5,
    name: "Neuschwanstein Castle",
    location: "Bavaria, Germany",
    styles: ["historicism"],
    styleLabel: "Historicism / Romanesque Revival",
    prompt: "Pull the towers off the nineteenth-century palas.",
    startYear: 1869,
    endYear: 1886,
    dateLabel: "1869–1886",
    events: [
      { year: 1869, label: "Foundation stone", kind: "origin" },
      { year: 1886, label: "Ludwig II dies; work stops", kind: "end" },
    ],
    model: "./assets/models/neuschwanstein.glb",
    camera: { position: [6.6, 4, 7.2], target: [0.1, 1.7, 0], fov: 34, min: 4.5, max: 16 },
    sectionCamera: { position: [4.8, 2.6, 5.2], target: [0, 1.4, 0], fov: 34 },
    meshMap: { Palas: "palas", Tower: "great-tower", Interior: "interior" },
    components: [
      component("palas", "Palas", "Historicism", "The main lodging, dressed in a medieval image.", "Open it. The hall inside is a study, not a restoration."),
      component("great-tower", "Great tower", "Historicism", "A tall tower with a conical roof.", "It performs the Middle Ages for a nineteenth-century patron."),
      component("round-tower", "Round tower", "Historicism", "A smaller cylinder and cone.", "The silhouette is a composition of towers."),
      component("interior", "Great hall", "Historicism", "A room inside the palas.", "The castle was unfinished as a home and famous as an image."),
      component("plinth", "Plinth", "Historicism", "The rock-like base the castle stands on.", "The building is staged on a height."),
    ],
    build: buildNeuschwanstein,
  },
  {
    id: "pisa-cathedral",
    index: 6,
    name: "Pisa Cathedral",
    location: "Pisa, Italy",
    styles: ["romanesque"],
    styleLabel: "Romanesque",
    prompt: "Open the nave, then set the campanile aside.",
    startYear: 1064,
    endYear: 1118,
    dateLabel: "1064–1118",
    events: [
      { year: 1064, label: "Cathedral begun", kind: "origin" },
      { year: 1118, label: "Dedicated", kind: "end" },
      { year: 1173, label: "Campanile begun", kind: "modification" },
    ],
    model: "./assets/models/pisa-cathedral.glb",
    camera: { position: [8, 4.2, 9.6], target: [0.6, 1.4, 0.2], fov: 34, min: 5.5, max: 20 },
    sectionCamera: { position: [6.2, 2.8, 6.6], target: [0, 1.1, 0.2], fov: 34 },
    meshMap: { Facade: "facade", Nave: "nave", Dome: "dome", Campanile: "campanile" },
    components: [
      component("facade", "Facade", "Romanesque", "Stacked arcades. The front is a screen of round arches.", "Each storey repeats the arch at a smaller scale."),
      component("nave", "Nave", "Romanesque", "A basilica body behind the screen.", "Open it to see piers and a barrel-like vault."),
      component("transept", "Transept", "Romanesque", "The cross arm.", "It makes the plan a cross, not a single hall."),
      component("dome", "Dome", "Romanesque", "An oval cupola over the crossing, later than the first campaign.", "It sits low, unlike Florence's dome."),
      component("campanile", "Campanile", "Romanesque", "The freestanding bell tower, leaning.", "The lean is drawn. It is not a measured angle."),
      component("interior", "Interior", "Romanesque", "Piers under a simple vault.", "Round arches outside, a processional space inside."),
    ],
    build: buildPisa,
  },
];

buildings.forEach((building) => {
  building.build = builders[building.id];
});

export function getBuilding(id) {
  return buildings.find((building) => building.id === id) || null;
}

export function neighbors(id) {
  const index = buildings.findIndex((building) => building.id === id);
  const safe = index < 0 ? 0 : index;
  return {
    previous: buildings[(safe + buildings.length - 1) % buildings.length],
    next: buildings[(safe + 1) % buildings.length],
  };
}

export function pad(index) {
  return String(index).padStart(2, "0");
}
