// Writes assets/contact-data.js from the contact details given on standard input,
// so that the email address and the mobile number never sit in clear text in a file.
//
// Usage (the JSON comes from a pipe, never from a file in this repository):
//   <command that prints {"email":"…","tel":"+39…"}> | node scripts/encode-contact.mjs
//
// The script prints only a confirmation, never the values.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(join(here, "..", "assets", "contact.js")).href);   // defines globalThis.Contact

const details = JSON.parse(readFileSync(0, "utf8"));
for (const field of ["email", "tel"]) {
  if (typeof details[field] !== "string" || !details[field]) throw new Error(`missing ${field}`);
}

const encoded = globalThis.Contact.encode({ email: details.email, tel: details.tel });
const out = `// Written by scripts/encode-contact.mjs: the email address and the mobile number,
// encoded as assets/contact.js describes. Do not edit by hand.
globalThis.CONTACT_DATA = "${encoded}";
`;
writeFileSync(join(here, "..", "assets", "contact-data.js"), out);
console.log("assets/contact-data.js written");
