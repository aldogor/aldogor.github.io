// Contact details: decoding, the email link and the contact card (vCard 3.0).
//
// The email address and the mobile number are kept in assets/contact-data.js as an
// encoded string (UTF-8 JSON, XOR with a short key, then base64), never in clear text.
// This stops the automated harvesters that read pages for addresses and numbers; it
// does not stop someone who looks for them on purpose, which is accepted.
//
// The same file runs in the browser and in Node's tests: it attaches `Contact` to
// globalThis and uses only APIs both have (btoa, atob, TextEncoder, TextDecoder).
(function (root) {
  const KEY = "aldogor";

  // XOR each byte with the key, repeated; applying it twice gives the input back.
  function xor(bytes) {
    return bytes.map((b, i) => b ^ KEY.charCodeAt(i % KEY.length));
  }

  // Object -> encoded string. Used by scripts/encode-contact.mjs and by the tests.
  function encode(obj) {
    const bytes = [...new TextEncoder().encode(JSON.stringify(obj))];
    return btoa(String.fromCharCode(...xor(bytes)));
  }

  // Encoded string -> object.
  function decode(str) {
    const bytes = [...atob(str)].map((c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(new Uint8Array(xor(bytes))));
  }

  // Escapes the characters vCard 3.0 reserves in a text value (RFC 2426, 4).
  function esc(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
  }

  // The fixed part of the card, in the page's language; tel and email come decoded.
  const CARD = {
    given: "Aldo",
    family: "Gorga",
    org: ["ASL TO3", "Distretto Val Susa - Val Sangone"],   // body, then unit
    title: {
      it: "Medico specialista in sanità pubblica",
      en: "Public health medicine specialist"
    },
    urls: ["https://aldogor.github.io/", "https://www.linkedin.com/in/aldogor/"]
  };

  // Builds the vCard text: N and FN both present (some address books need N),
  // UTF-8, every line ended by CRLF as the standard requires.
  // Folds a long line as vCard requires: at most 75 characters per physical line,
  // each continuation starting with a space.
  function fold(line) {
    const parts = [];
    for (let i = 0; i < line.length; i += 74) parts.push(line.slice(i, i + 74));
    return parts.join("\r\n ");
  }

  // photoBase64, optional, is a JPEG in base64; the page passes img/contact.jpg.
  function vcard(details, lang, photoBase64) {
    const emailLabel = lang === "en" ? "personal" : "personale";
    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${esc(CARD.family)};${esc(CARD.given)};;;`,
      `FN:${esc(CARD.given)} ${esc(CARD.family)}`,
      `ORG:${CARD.org.map(esc).join(";")}`,
      `TITLE:${esc(CARD.title[lang] || CARD.title.it)}`,
      `TEL;TYPE=CELL:${esc(details.tel)}`,
      // Personal address, labelled "personale" ("personal" in English) and nothing else:
      // Android reads a type starting with X- as a custom label, Apple reads the
      // grouped X-ABLabel. No INTERNET type, which some address books show as the label.
      `item1.EMAIL;TYPE=X-${emailLabel}:${esc(details.email)}`,
      `item1.X-ABLabel:${emailLabel}`,
      ...CARD.urls.map((u) => `URL:${u}`),
      ...(photoBase64 ? [fold(`PHOTO;ENCODING=b;TYPE=JPEG:${photoBase64}`)] : []),
      "END:VCARD"
    ];
    return lines.join("\r\n") + "\r\n";
  }

  root.Contact = { encode, decode, vcard };
})(globalThis);
