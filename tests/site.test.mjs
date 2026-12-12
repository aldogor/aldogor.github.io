// What the page must keep true. Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const load = (rel) => import(pathToFileURL(join(root, rel)).href);
await load("assets/contact.js");       // globalThis.Contact
await load("assets/contact-data.js");  // globalThis.CONTACT_DATA
await load("assets/sprite.js");        // globalThis.SPRITE
const { Contact, CONTACT_DATA, SPRITE } = globalThis;

const read = (rel) => readFileSync(join(root, rel), "utf8");
const pages = { it: read("index.html"), en: read("en/index.html") };

// --- Contact details --------------------------------------------------------

test("encoding round-trips, accents included", () => {
  const sample = { email: "nome.cognome@example.org", tel: "+39 000 000 0000", note: "sanità" };
  assert.deepEqual(Contact.decode(Contact.encode(sample)), sample);
});

test("the encoded contact data decodes to an email address and an Italian mobile number", () => {
  const d = Contact.decode(CONTACT_DATA);
  assert.match(d.email, /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/);
  assert.match(d.tel, /^\+393\d{8,9}$/);
});

test("the vCard has N and FN, the details, and CRLF line ends only", () => {
  const card = Contact.vcard({ email: "a@example.org", tel: "+390000000000" }, "it");
  assert.ok(card.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n"));
  assert.ok(card.endsWith("END:VCARD\r\n"));
  assert.match(card, /\r\nN:Gorga;Aldo;;;\r\n/);
  assert.match(card, /\r\nFN:Aldo Gorga\r\n/);
  assert.match(card, /\r\nTEL;TYPE=CELL:\+390000000000\r\n/);
  assert.match(card, /\r\nitem1\.EMAIL;TYPE=X-personale:a@example\.org\r\nitem1\.X-ABLabel:personale\r\n/);
  assert.equal(card.includes("INTERNET"), false, "INTERNET type is left");
  assert.match(card, /\r\nTITLE:Medico specialista in sanità pubblica\r\n/);
  assert.equal(card.replace(/\r\n/g, "").includes("\n"), false, "a bare LF is left");
});

test("the vCard title follows the page language", () => {
  const card = Contact.vcard({ email: "a@example.org", tel: "+390000000000" }, "en");
  assert.match(card, /\r\nTITLE:Public health medicine specialist\r\n/);
  assert.match(card, /\r\nitem1\.EMAIL;TYPE=X-personal:a@example\.org\r\nitem1\.X-ABLabel:personal\r\n/);
});

test("the vCard carries the district as unit and folds the photo into short lines", () => {
  const photo = "A".repeat(500);
  const card = Contact.vcard({ email: "a@example.org", tel: "+390000000000" }, "it", photo);
  assert.match(card, /\r\nORG:ASL TO3;Distretto Val Susa - Val Sangone\r\n/);
  assert.match(card, /\r\nPHOTO;ENCODING=b;TYPE=JPEG:A+\r\n A+/);
  for (const line of card.split("\r\n")) assert.ok(line.length <= 75, `line of ${line.length}`);
  assert.equal(card.replace(/\r\n /g, "").includes("A".repeat(500)), true, "unfolded photo is whole");
});

// --- Privacy ------------------------------------------------------------------

// Every text file of the repository, except git's own folder and the fonts.
function textFiles(dir = root) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (name === ".git" || name === "fonts" || name === "node_modules") return [];
    if (statSync(p).isDirectory()) return textFiles(p);
    return [".jpg", ".png", ".ttf"].includes(extname(name)) ? [] : [p];
  });
}

test("no file holds an email address or an Italian mobile number in clear text", () => {
  const allowedEmail = /@(example\.org|users\.noreply\.github\.com)$/;
  for (const file of textFiles()) {
    const text = readFileSync(file, "utf8");
    for (const m of text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []) {
      assert.match(m, allowedEmail, `email address in ${file}`);
    }
    const mobiles = (text.match(/(?:\+39[\s.]?)?3\d{2}[\s.]?\d{3}[\s.]?\d{3,4}/g) || [])
      .filter((m) => !/^\+?390+$/.test(m.replace(/[\s.]/g, "")));
    assert.deepEqual(mobiles, [], `mobile-like number in ${file}`);
  }
});

test("the pages load nothing from other sites", () => {
  for (const [lang, html] of Object.entries(pages)) {
    const loaded = [...html.matchAll(/<(?:script|img|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
      .filter(([tag]) => !/rel="(canonical|alternate)"/.test(tag))
      .map(([, url]) => url);
    for (const url of loaded) assert.ok(!/^https?:|^\/\//.test(url), `${lang}: ${url}`);
  }
});

// --- The two pages stay in step -------------------------------------------------

test("Italian and English pages have the same outside links, in the same order", () => {
  const links = (html) => [...html.matchAll(/<a\b[^>]*href="(https:[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links(pages.it), links(pages.en));
});

test("Italian and English pages have the same sections and items", () => {
  const count = (html, tag) => (html.match(new RegExp(`<${tag}\\b`, "g")) || []).length;
  for (const tag of ["h2", "dt", "dd", "button"]) assert.equal(count(pages.it, tag), count(pages.en, tag), tag);
  assert.match(pages.it, /<html lang="it">/);
  assert.match(pages.en, /<html lang="en">/);
});

// --- The portrait ---------------------------------------------------------------

test("the sprite grid is whole and uses only its palette", () => {
  assert.equal(SPRITE.rows.length, SPRITE.height);
  const keys = new Set([".", ...Object.keys(SPRITE.palette)]);
  const check = (row, i) => {
    assert.equal(row.length, SPRITE.width, `row ${i}`);
    for (const k of row) assert.ok(keys.has(k), `row ${i}: ${k}`);
  };
  SPRITE.rows.forEach(check);
  Object.entries(SPRITE.blink).forEach(([i, row]) => check(row, i));
});
