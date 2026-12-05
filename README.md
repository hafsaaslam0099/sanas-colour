# 🎨 Sana's Colour

A magical colouring book app with 12 detailed, original line-art pages: castles, palaces and dreamy scenery.
The pages have no faces. Every area is closed off by a black outline, so colour stays inside the lines.

**▶ Play in the browser:** https://hafsaaslam0099.github.io/sanas-colour/
**📱 Android app (APK):** [download the latest release](https://github.com/hafsaaslam0099/sanas-colour/releases/latest)

## Features

- **12 hand-built drawings:** Rainbow Castle, Castle in the Clouds, Moonlit Palace, Snow Queen Palace, Secret Rose Garden, Lighthouse Bay, Blossom Pagoda, Fairy Mushroom Village, Dreamy Mandala, Coral Kingdom, Cosy Village Street and Balloon Festival.
- **Colour stays inside the lines:** tap any space to fill it. The brush and eraser are also clipped to the area where you start.
- **About 200 vibrant colours:** 11 palettes (Candy, Pastel, Sunset, Ocean, Garden, Jewels, Neon, Rainbow, Cosy, Royal, Snow & Night), a 9-step shade strip for every colour, a custom colour picker and a "My colours" palette.
- **10 fill effects:** Solid, Soft shade, Glow, Shiny, Glitter, Rainbow, Dots, Stripes, Hearts and Stars.
- **5 brushes:** Marker, Crayon, Spray, Glitter and Rainbow, with an adjustable size.
- **Undo and redo**, an eraser (tap a space to clean it or rub to erase), a colour picker and **Start page over**.
- **✨ Magic** colours every empty space at once. **🔍 Spots** flashes the spaces you missed.
- **Book effect:** a book cover opens, pages turn with a 3D page-flip, and the contents page shows every page.
- **⭐ Ratings:** tap **Done** and Mochi the bunny judge rates your picture from 0 to 5 stars. Mochi gives you a badge and says something kind (the voice only works in browsers that support it), with confetti for good scores.
- **Cute sounds, no music:** every touch makes a tiny synthesized "voice" chirp. Fills sound "boop", undo says "uh-oh" and redo says "yay".
- **Pinch to zoom** and drag to move around for tiny details. A mouse wheel works on desktop.
- **Saves automatically** on the device. Pictures can be saved or shared as PNG files.
- **Works offline** and can be installed to the home screen (PWA).

## Install on a phone

- **Android (app):** open the [Releases page](https://github.com/hafsaaslam0099/sanas-colour/releases/latest) on the phone and download **SanasColour.apk**. Open it, then tap *Install*. If Android asks, allow "install unknown apps".
- **Android or iPhone (web app):** open the browser link above. In Chrome, tap **⋮ → Add to Home screen / Install app**. In Safari, tap **Share → Add to Home Screen**.

## How it's built

The app is plain HTML, CSS and JavaScript with no frameworks and no image files for the drawings.

- `js/drawings.js` builds every page from vector paths (towers, roofs, trees, flowers, waves…). Closed shapes are filled white and outlined, so every space is sealed.
- `js/app.js` finds every colourable region once per page with a flood fill. Each fill or brush stroke is masked to its region.
- `js/sound.js` makes the voice chirps with the Web Audio API.
- `.github/workflows/android.yml` wraps the web app with Capacitor and builds the Android APK on every push.
