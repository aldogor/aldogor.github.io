# aldogor.github.io

Aldo Gorga's personal page, published by GitHub Pages at https://aldogor.github.io from `main`. The repository is public, and so is everything committed to it, history and commit messages included. Its state, open list and editorial rules live in the private repository aldogor-admin (`CLAUDE.md`, section "Personal page"), from whose sessions this one is worked on; the local folder is `aldogor-website`.

## Where authority lives

- `index.html` and `en/index.html`: the texts, one page per language, kept in step: the same sections, items and links in the same order.
- `assets/contact-data.js`: written only by `scripts/encode-contact.mjs`, never by hand.
- `tests/`: what the page must keep true; run `node --test tests/` before every commit.

## Rules easiest to break

- The email address and the mobile number never appear in clear text in any file, commit message or pull request. They enter only through `scripts/encode-contact.mjs`, which reads them from standard input; the privacy test fails on any email address or Italian mobile number it finds.
- No request leaves the page: no analytics, no cookies, no external fonts, scripts or images.
- The music starts only on a tap, and never by itself.
- Commits carry the GitHub noreply identity set in this clone; check `git config user.email` before the first commit of a session.

## Conventions

- Git practice: development. `main` always passes its tests and is what Pages serves; each change goes on its own branch, merged into `main` when its tests pass and then deleted, locally and on the remote.
- A change to the page starts from a list of what the page does today and ends with a look at it at phone size (390 px) in both languages.
- Code is commented for a reader who did not write it.
