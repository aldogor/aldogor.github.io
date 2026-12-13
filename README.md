# aldogor.github.io

The personal page of Aldo Gorga, public health medicine specialist working on digital health and artificial intelligence: a short bilingual page (Italian and English) reached from an NFC business card, with a pixel-art portrait, a chiptune theme and a contact card to save. Static HTML, CSS and JavaScript served by GitHub Pages, with no build step, no cookies and no tracking.

- `index.html`: the Italian page.
- `en/index.html`: the English page.
- `assets/`: the style sheet and the scripts: `sprite.js` (the pixel-art portrait), `music.js` (the theme, synthesised in the browser), `contact.js` (email link and contact card), `contact-data.js` (the contact details, encoded), `site.js` (wires the page together).
- `fonts/`: Pixelify Sans and IBM Plex Mono, with their SIL Open Font License texts.
- `img/`: the photo behind the camera button (`foto.jpg`), the photo in the contact card (`contact.jpg`) and the link-preview image (`og.png`).
- `scripts/`: `encode-contact.mjs` writes `assets/contact-data.js`; `make-og.py` draws the link-preview image.
- `tests/`: the tests, run with `node --test tests/`.

The code is under the MIT licence (`LICENSE`). The texts, the photo and the pixel-art portrait are © Aldo Gorga, all rights reserved. The fonts keep their own licences.
