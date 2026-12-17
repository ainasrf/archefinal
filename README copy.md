# ARCHÉ

ARCHÉ is an interactive architectural laboratory. You open six European buildings, split them, separate their parts, and then recombine those kinds of parts in a workshop, colouring each piece yourself.

The line through the site is: Explore. Deconstruct. Reimagine.

## Features

- Home, Archive, Customize, Freeform, and My Creation.
- Hash routes that survive refresh: `#home`, `#archive`, `#explore/pantheon`, `#workshop`, `#workshop/customize`, `#workshop/freeform`, `#creation`.
- Orbit, zoom, and pan, with markers that stay attached to the model.
- Section slider and Open building, revealing interior geometry.
- Exploded-view slider and layer toggles. Each building has a written record, and each hotspot opens a note on that part, with photographs credited to their authors.
- Customize keeps the study building. Choose a part from its picture, then colour that part.
- Freeform starts from an empty stage. Drag pictured pieces from the six buildings, then move a selected piece on the red, green, and blue arrows, including up and down. Turn, scale, duplicate, delete, and colour still apply to each piece.
- Colour presets are ivory, white, and six bright pigments. Randomize colours recolours every placed piece. A bright colour tints the existing stone texture.
- Undo, redo, remove and restore.
- My Creation keeps the building name, Architectural DNA, the palette, and a PNG export in this browser.

## File structure

```text
index.html          entry point
style.css
.nojekyll
js/
  main.js           routing and pages
  viewer.js         reusable Three.js viewer and GLB loading
  explorer.js       section, explode, layers, and the building record
  dossiers.js       archive texts, photographs, and credits
  workshop.js       both workshops, colour, history
  freeform.js       pieces taken from the six study models
  buildings.js      the six buildings and their part maps
  monuments.js      ivory study models
  craft.js          mouldings, arches, merged masonry
  stone.js          plaster colour, joint, and roof textures
  shapes.js         orders, arches, roofs, windows
  kit.js            meshes, parts, materials
  storage.js        localStorage
  plates.js         archive thumbnails
assets/
  models/           drop GLB files here
  thumbs/           stills of the six study models, plus component cards for both workshops
  components/       optional future component files
  images/
  icons/
  fonts/
```

## Run it locally

JavaScript modules and model files need HTTP. Do not open `index.html` with `file://`.

```bash
python3 scripts/dev-server.py
```

Then open the site on port 3847.

Three.js **0.170.0**, OrbitControls, TransformControls, RoomEnvironment, GLTFLoader, and BufferGeometryUtils are included under `vendor/three` and loaded through the import map in `index.html`. The page does not need a build step. Every Three.js module stays on 0.170.0.

## Add or replace a GLB

Put a file at the path named in `js/buildings.js`, for example `./assets/models/pantheon.glb`, and set `useModel: true` on that building. The viewer only requests a file when that flag is on, so a missing model does not produce a 404. Paths are relative so the site can live in a GitHub project folder such as `https://USERNAME.github.io/arche/`.

Name the groups the viewer should address. The Pantheon map is:

| Group name | Role |
| --- | --- |
| Rotunda | Drum, section and layer |
| Dome | Dome |
| Oculus | Oculus |
| Columns | Portico order |
| Portico | Entablature |
| Pediment | Pediment |
| Interior | Interior mass |

The other buildings list their names in `meshMap` in `js/buildings.js`. A matched group becomes a part: it can be selected, hidden, isolated, and moved by `explodedOffsets` if you add that object. Unmatched meshes stay as one plaster mass, and the status line says the file has no named groups yet.

Historical models should be monochromatic. The viewer replaces materials with plaster. Interiors have to be real geometry in the file. Clipping an exterior shell does not invent a room.

If the file is missing or fails to parse, the page builds the placeholder and says so.

## Study models

No surveyed scans are included. `js/monuments.js` builds an original plaster model for each building: coursed masonry, mouldings, openings, roofs, and an interior you can actually open. Proportions are recognisable studies, not measured surveys. Coffer counts, the Pisa lean, and ornament density are chosen so the model stays interactive in a browser.

The same part names drive section, explode, and layers. A replacement GLB still works when `useModel` is set and its groups match `meshMap`. A file without interior groups cannot show a true inside. The archive stays monochrome. Workshop colour tints the same stone texture instead of replacing it with flat colour. Every 3D stage stays dark slate, `#25282D`, with a soft falloff behind the model. The interface uses the midnight studio palette.

## Component files

`assets/components/` is reserved for later GLB parts (roofs, columns, arches, windows, walls, decorations). The workshop currently builds those parts in code so colour and replacement work without external files. A later loader can swap a named part without changing the selection state in `localStorage` (`arche.creation.v2`).

## GitHub Pages

1. Push the repository, including `index.html` at the root and `.nojekyll`.
2. In the repository settings, open Pages.
3. Deploy from the branch you use, folder **root** (not a `docs/` or build folder).
4. Open `https://USERNAME.github.io/REPOSITORY/`.

There is no Node server, no database, and no API key. Case-sensitive paths matter on Pages: `pantheon.glb` is not `Pantheon.glb`.

## Credits and licences

The study models, archive thumbnails, and interface were made for this project. They are not copied from a scanned monument. The Notre-Dame reference used while modelling is a visual quality target, not a texture source.

Three.js is by the three.js authors, used at version 0.170.0 under the MIT licence in `vendor/three/LICENSE`.

Cormorant Garamond and Inter are included under `assets/fonts` and are licensed under the SIL Open Font License.

No other 3D asset is bundled. If you add a GLB, record its author and licence in this file before you publish it. Do not add a model whose licence forbids redistribution.

## Known limits

- The buildings on screen are original study models, not photogrammetry. Ornament is modelled relief within a browser polygon budget.
- Section view slides pre-cut shells. It does not boolean-cut an arbitrary mesh.
- Compare shows type studies (arch, order, crown), not pieces extracted from a monument.
- Workshop history (undo) lasts for the browser session. The design itself survives refresh.
- Repeated arches and windows share one style and keep individual colours. Columns can differ in both style and colour. The colour controls follow the piece you click, or the piece the library selects. There is no separate door part: openings are the arches and the dark window recesses.
- The podium and the facade cannot be deleted. Decorations, columns, arches, and windows can.
