# Karachi: City of Lights

An open-world browser game set in Karachi, built with three.js. Fly, drive and fight drones over Rashid Minhas Road, Gulshan-e-Iqbal and the rest of the city, then travel to Islamabad.

This is an original fan-made game. Building looks, map positions, people and events are fictional or approximate. Costumes and car shapes are our own designs. Some roads were checked against OpenStreetMap, © OpenStreetMap contributors.

## Islamabad

A second city lies north-east of Karachi, with 82 sectors from A to I, their markaz markets, the main avenues, Faisal Mosque, Pakistan Monument, the Red Zone, Rawal Lake and a drivable road up the Margalla Hills.

Ways to get there:

- Take a passenger flight from the airport doors, or pick a place on the map and press Go (Rs 1,500).
- Fly the passenger plane yourself, call a jet, or fly as a superhero.
- Drive on the motorway.

The distance between the cities is much shorter than in real life. The sector layout follows OpenStreetMap, © OpenStreetMap contributors, but is squared up to a regular grid. Some road names, building looks and the edge of Rawalpindi are approximate, and the airline is invented.

## Play it on your computer

There is nothing to install or build. Start any small web server in this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000 in Chrome, Edge, Firefox or Safari. The game needs WebGL 2.

## Controls on a computer

Every key can be changed in the pause menu.

| Key | Action |
| --- | --- |
| W A S D, mouse | Move or drive, look around |
| Left, right, middle mouse button | Fire, aim closer, grab and throw |
| Wheel | Change gun, or camera distance in a car |
| Shift | Run, fly fast, nitro |
| Space | Jump, fly up, drift |
| Q, Z | Start or stop flying, fly down |
| J, B, U | Grab, ground slam, special power |
| F, E | Get in or out of a car, talk and use doors |
| G, L | Next gun, call a jet or car (Usman) |
| V, H, R, T | Car view, horn, radio, take passengers |
| M, P or Esc | City map, pause |
| C, O, N | Next character, pick a character, day or night |
| K, Y | Key hints on or off, full screen |

A game controller with the standard layout also works. Phones and tablets get touch buttons.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page, styles and HUD |
| `js/data.js` | Areas, roads and places |
| `js/isbdata.js`, `js/isb.js` | Islamabad's sectors and roads, landmarks, hills, airports and planes |
| `js/build.js`, `js/world.js`, `js/places.js`, `js/instances.js` | Buildings, streets, landmarks and drawing many objects at once |
| `js/graphics.js` | Lighting, reflections and color grading |
| `js/cars.js`, `js/actors.js`, `js/costumes.js`, `js/life.js` | Vehicles, people and street life |
| `js/controls.js`, `js/desk.js`, `js/icons.js` | Touch, keyboard, mouse and controller input |
| `js/heroes.js` | Powers, guns, flying, the jet and the plane |
| `js/missions.js`, `js/fun.js` | Story missions, drone attacks, races and goals |
| `js/game.js` | Main loop, camera, map and menus |
| `js/audio.js` | Sound and radio |

The scripts are loaded in order and share one scope, so a new top-level name must not repeat one in another file.

`js/three.min.js` is [three.js](https://threejs.org) r160, under the MIT license.
