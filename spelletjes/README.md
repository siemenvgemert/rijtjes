# Spelletjes

PWA met minigames voor de telefoon, in de stijl van Rijtjes. Geen build, geen libraries.

- Bekijken: `python3 -m http.server` in deze map, daarna http://localhost:8000
- Regels testen: `node test.js`
- Spel toevoegen: maak `games/naam.js` met `game({ ... })` (uitleg bovenin `app.js`), zet het script in `index.html` en in `FILES` in `sw.js`.
- Online: https://siemenvgemert.github.io/rijtjes/spelletjes/ (map in de repo van Rijtjes; `id` in het manifest houdt de twee apps uit elkaar).
