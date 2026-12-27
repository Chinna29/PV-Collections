# PV Collection

Coins and banknotes from around the world, by country. A static site on GitHub Pages, with no build step.

## Run it on your computer

Double-click `Run.bat`, then open <http://localhost:8000>. Admin is at <http://localhost:8000/admin.html>.

## Add an item

1. In admin, press **Connect project folder** once and choose this folder (Chrome or Edge). Changes then save themselves, photos included.
2. Drop the photos, front first, and choose the country. Continent and description fill in.
3. Press **Add item**.
4. Publish:

   ```bash
   git add .
   git commit -m "Add new items"
   git push
   ```

The site updates about a minute after the push. "Manage collection" shows only on your computer. On the public site, `admin.html` sends visitors to the gallery.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `style.css`, `app.js`, `img/` | The gallery page |
| `admin.html` | Adding and editing, for use on your computer |
| `data/collection.json` | Every item |
| `data/settings.json` | Colours chosen in admin |
| `data/tones.json` | Main colour of each photo, used for the tint behind it |
| `assets/js/countries.js` | Countries, continents, flags and other spellings |
| `assets/js/themes.js` | Themes and their icons |
| `assets/images/thumbs/` | Small photos for the gallery, made when you add an item |

## How countries and descriptions fill in

The country list decides the continent, except for countries that span two (Russia, Turkey and a few more), where your own earlier choice wins. A country that is not in the list still works: choose its continent once and it is remembered.

The description you have used most for a country is filled in. Text about one particular coin or note is offered as a choice instead. Anything you typed is never overwritten.

## Password

Stored as a hash in your browser, never in the repo. Change it under **Settings** in admin. A password check in the browser is not real security, which is why admin works only on your own computer.
