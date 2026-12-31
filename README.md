# Karachi: City of Lights

An open-world browser game set in Karachi, built with three.js. Fly, drive and fight drones over Rashid Minhas Road, Gulshan-e-Iqbal and the rest of the city, then travel to Islamabad.

This is an original fan-made game. Building looks, map positions, people and events are fictional or approximate. Costumes are our own designs. Car models and photo textures come from the artists listed under Credits. Some roads were checked against OpenStreetMap, © OpenStreetMap contributors.

## Islamabad

A second city lies north-east of Karachi, with 82 sectors from A to I, their markaz markets, the main avenues, Faisal Mosque, Pakistan Monument, the Red Zone, Rawal Lake and a drivable road up the Margalla Hills.

Ways to get there:

- Take a passenger flight from the airport doors, or pick a place on the map and press Go (Rs 1,500).
- Order any car or aircraft from Settings, the pause menu or the Call button: three fighter jets, two helicopters, a cargo plane, a passenger plane, a jumbo, a private jet and a small propeller plane.
- Haziq is Mr Fantastic: long punches, a long-arm grab, giant fists and a whirl.
- Ramzan Pak British is Spider-Man: he never stops leaping, swings on webs between buildings, runs up walls and pulls targets in with webs.
- Press "Download to play offline" on the start screen to keep the whole game on the device.
- Drive on the motorway.

The distance between the cities is much shorter than in real life. The sector layout follows OpenStreetMap, © OpenStreetMap contributors, but is squared up to a regular grid. Some road names, building looks and the edge of Rawalpindi are approximate, and the airline is invented.

## Heroes, homes and fights

Every character lives in their own part of Karachi, in a home of their own. They stay around it, patrol nearby streets and sometimes fly further out. Homes are marked on the city map.

- Walk or fly up to a hero and press E to fight them, or open the list with I. On a phone, tap Pause, then Fight.
- Thor is a hidden character. A code unlocks him on the Characters screen. He carries a hammer in the left hand and Stormbreaker in the right, and has nine powers. Press L to choose one, or keys 1 to 9, and U to use it.
- Hits fill Thor's wrath bar. When it is full, ground slam becomes Skyfall. In flight, Shift is a storm dash.

The homes and most of their places on the map are invented for the game. The code check runs in the browser, so it hides Thor from players but is not real security.

## Play it on your computer

You need Node.js 22. In this folder run:

```
npm install
npm run dev
```

Then open http://localhost:3000 in Chrome, Edge, Firefox or Safari. The game needs WebGL 2.

## Controls on a computer

Every key can be changed in Settings, which is on the start page and in the pause menu. Settings also has picture quality, view distance, shadows, field of view, sound and mouse speed.

| Key | Action |
| --- | --- |
| W A S D or arrow keys | Move or drive |
| Mouse | Look around |
| Left, right, middle mouse button | Fire, aim closer, grab and throw |
| Wheel | Change gun, or camera distance in a car |
| Shift | Run, fly fast, nitro |
| Space | Jump, fly up, drift |
| Q, Z | Start or stop flying, fly down |
| J, B, U | Grab, ground slam, special power |
| F, E | Get in or out of a car, talk and use doors |
| G, L | Next gun, order a car or aircraft, or choose a power (Thor) |
| I | Fight another character |
| V, H, R, T | Car view, horn, radio, take passengers |
| M, P or Esc | City map, pause |
| C, O, N | Next character, pick a character, day or night |
| K, Y | Key hints on or off, full screen |

A game controller with the standard layout also works. Phones and tablets get touch buttons.

## Files

| File | What it holds |
| --- | --- |
| `app/` | The Next.js page, styles and site details |
| `components/game-shell.tsx` | The HUD, menus and start page the game draws into |
| `components/game-loader.tsx`, `lib/game-scripts.ts` | Start the game files in the right order |
| `proxy.ts`, `next.config.ts` | Security policy, security headers and caching |
| `public/js/data.js` | Areas, roads and places |
| `public/js/isbdata.js`, `public/js/isb.js` | Islamabad's sectors and roads, landmarks, hills, airports and planes |
| `public/js/build.js`, `public/js/world.js`, `public/js/places.js`, `public/js/instances.js` | Buildings, streets, landmarks and drawing many objects at once |
| `public/js/graphics.js` | Lighting, reflections and color grading |
| `public/js/photo.js`, `public/tex/` | Photo textures for roads, paving, walls, grass, bark and leaves |
| `public/js/models.js`, `public/js/cars/` | Loads the packed car models, each with three levels of detail |
| `public/js/settings.js` | Settings screen and credits |
| `public/js/cars.js`, `public/js/actors.js`, `public/js/costumes.js`, `public/js/life.js` | Vehicles, people and street life |
| `public/js/controls.js`, `public/js/desk.js`, `public/js/icons.js` | Touch, keyboard, mouse and controller input |
| `public/js/heroes.js` | Powers, guns, flying and calling cars |
| `public/js/air.js` | All aircraft: models, flying, helicopters, and the order list |
| `public/js/stretch.js` | Haziq's stretching arms |
| `public/js/web.js` | Ramzan's leaps, web swinging, wall climbing and web shots |
| `public/js/device.js` | Picks a picture level for each device, remembers it, recovers from graphics crashes |
| `public/js/offline.js`, `public/sw.js`, `app/manifest.ts` | The offline download, the saved copy and the app icon |
| `public/js/missions.js`, `public/js/fun.js` | Story missions, drone attacks, races and goals |
| `public/js/game.js` | Main loop, camera, map and menus |
| `public/js/thor.js`, `public/js/homes.js`, `public/js/duel.js` | Thor and his powers, the heroes' homes, fights |
| `public/js/detail.js`, `public/js/far.js`, `public/js/citymap.js` | Small street and building detail and mosque protection, the far skyline, the city map with the characters' homes |
| `public/js/campus.js` | The Pak British fronts, rooms, moving screens and the building guide |
| `public/js/audio.js` | Sound and radio |

The game itself is plain JavaScript in `public/js/`. The scripts are loaded in order and share one scope, so a new top-level name must not repeat one in another file.

`public/js/three.min.js` is [three.js](https://threejs.org) r160, under the MIT license.

## Security

- Only files from this site can run. The Content-Security-Policy has a new nonce for every visit, so scripts that someone injects are blocked.
- The site can't be shown inside another site's frame, is HTTPS only, and turns off the camera, microphone, location and payment.
- Fonts are served from this site. The game contacts no other server, has no accounts and collects no data. Progress is saved only in the player's browser.
- There are no secrets in this repository and the game needs no environment variables.

## Credits

Car models, listed on Sketchfab as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They were simplified, recolored and packed for this game, and some fronts were changed:

- [Toyota Hilux, 2022](https://sketchfab.com/3d-models/82bd37c5065040098fb0b86e07fcb959) by BHP3D
- [Toyota Corolla E180](https://sketchfab.com/3d-models/36f95efb0585464cae43a25a3b3392e8) by Armored Wave
- [Honda Civic Type R](https://sketchfab.com/3d-models/fb35ab79436b4805a46049d83bcf7c40) by RBLXSupercars
- [Toyota Prado](https://sketchfab.com/3d-models/d314ebc5f7b94f4fb1ee98a207b0ce34) by sultan (s122)
- [Toyota RAV4 GR-S](https://sketchfab.com/3d-models/5d2b87c956a74a1cb9cd53f434e5f1ce) by Nazh Design
- [Kia Sportage](https://sketchfab.com/3d-models/212016fe1b8b47fda3d0c30e1a22af2f) by xnova360
- [Suzuki Alto K10](https://sketchfab.com/3d-models/e45dbd5e86df4090abf1651e74447e1f) by BHP3D
- [Suzuki Vitara Brezza](https://sketchfab.com/3d-models/1a5cbddc8acb457e9d896d7345fd07d8) by BHP3D
- [Honda Odyssey](https://sketchfab.com/3d-models/175ce6fbbb11469ab068965ce4854554) by MattDoesBlender
- [Ford Explorer](https://sketchfab.com/3d-models/3db29278d23c42ab80cc14808a69e828) by KWHNDR
- [Porsche Cayenne Turbo GT, used for the Audi Q8](https://sketchfab.com/3d-models/74fbea5a4dfc4197839fdd2bf654369a) by Ddiaz Design
- [Range Rover Sport, used for the Jaecoo J7](https://sketchfab.com/3d-models/640826210d2a4be9ae6e638fec1e84fa) by Unn Interativa
- [Mercedes G-Class W463](https://sketchfab.com/3d-models/1a2a52b16cad4e618af347461817895c) by Lexyc16
- [Porsche 911 (930) Turbo](https://sketchfab.com/3d-models/8568d9d14a994b9cae59499f0dbed21e) by Karol Miklas
- [Chevrolet Camaro SS](https://sketchfab.com/3d-models/e0dc72a58f01413b8b9ba67e2bd09344) by andikapratamaw
- [Nissan GT-R R35 Nismo](https://sketchfab.com/3d-models/9cfbe4727b7f4af0a11772687c4a1f59) by vecarz

Photo textures and the scanned tree behind the leaf texture are from [Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com), under CC0.

Car names and badges belong to their makers, who have no part in this game.
