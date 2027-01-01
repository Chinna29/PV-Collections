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

## Types

Coin, bimetal coin, paper, polymer and hybrid (paper and polymer together). An item also counts as bimetal or hybrid when its title, material or tags say so. Bimetal coins are included under All coins, and hybrid notes under All banknotes.

## Share an item

Open any coin or note and press **Share**. The caption is written for you and can be changed first.

- **Share photo** (phones): opens the phone's share menu with the photo and caption. Choose Instagram, WhatsApp or another app.
- **WhatsApp**: opens WhatsApp with the caption and link. Choose who gets it, then send.
- **Facebook**: opens a Facebook post with the link and copies the caption. Facebook does not let sites fill in the text, so paste it.
- **Instagram** (computers): downloads the picture and copies the caption, ready for a new post.
- **Copy link**: a link that opens that item.

The picture is a card with both sides, the flag, title and details.

Links show the item's photo and title in WhatsApp and Facebook. GitHub makes a small page and picture for every item on each push (`tools/make_item_pages.py`), new items included.

Links always point to the public site, so push new items before sharing them. If the domain changes, update `SITE` at the top of `assets/js/share.js`.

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
