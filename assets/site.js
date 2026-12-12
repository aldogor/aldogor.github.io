// Wires the page together: draws the portrait, makes it blink, and runs the three
// buttons (photo, music, save contact) and the email link.
// Needs sprite.js, music.js, contact.js and contact-data.js loaded before it.
(function () {
  const lang = document.documentElement.lang === "en" ? "en" : "it";

  // Labels for screen readers, in the page's language.
  const LABELS = {
    it: { photo: "Mostra la foto", pixel: "Mostra la pixel art", play: "Avvia la musica", stop: "Ferma la musica" },
    en: { photo: "Show the photo", pixel: "Show the pixel art", play: "Play the music", stop: "Stop the music" }
  }[lang];

  // --- Portrait -----------------------------------------------------------
  // Draws the grid on a canvas at its natural size (one pixel per cell); CSS
  // scales it up without smoothing (image-rendering: pixelated).
  function drawSprite(sprite, canvas, rows) {
    canvas.width = sprite.width;
    canvas.height = sprite.height;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, sprite.width, sprite.height);
    rows.forEach((row, y) => {
      [...row].forEach((key, x) => {
        const colour = sprite.palette[key];
        if (!colour) return;               // "." stays transparent
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, 1, 1);
      });
    });
  }

  const canvas = document.getElementById("sprite");
  drawSprite(SPRITE, canvas, SPRITE.rows);

  // Blink: about every four seconds the eye row is swapped for 150 ms. Skipped
  // when the visitor asks the system for reduced motion.
  const closedRows = SPRITE.rows.map((r, i) => SPRITE.blink[i] ?? r);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => {
      drawSprite(SPRITE, canvas, closedRows);
      setTimeout(() => drawSprite(SPRITE, canvas, SPRITE.rows), 150);
    }, 4000);
  }

  // --- Pixel icons ----------------------------------------------------------
  // Rows of characters, "X" a filled pixel, turned into an SVG with one square per pixel.
  const ICONS = {
    camera: ["...XXX....", "XXXXXXXXXX", "X..XXXX..X", "X.XX..XX.X", "X.XX..XX.X", "X..XXXX..X", "XXXXXXXXXX", ".........."],
    pixel:  ["XX.XX.XX..", "XX.XX.XX..", "..........", "XX.XX.XX..", "XX.XX.XX..", "..........", "XX.XX.XX..", "XX.XX.XX.."],
    note:   ["...XXXXXX.", "...XXXXXX.", "...X....X.", "...X....X.", "...X....X.", ".XXX..XXX.", "XXXX.XXXX.", ".XX...XX.."],
    stop:   [".XXXXXXX..", ".XXXXXXX..", ".XXXXXXX..", ".XXXXXXX..", ".XXXXXXX..", ".XXXXXXX..", ".XXXXXXX..", ".........."]
  };
  function pixelIcon(rows) {
    let rects = "";
    rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === "X") rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }));
    return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" fill="currentColor" aria-hidden="true">${rects}</svg>`;
  }

  // --- Photo button: swaps the portrait and the photo ------------------------
  const stage = document.getElementById("stage");
  const btnPhoto = document.getElementById("btn-photo");
  btnPhoto.innerHTML = pixelIcon(ICONS.camera);
  btnPhoto.addEventListener("click", () => {
    const on = stage.classList.toggle("photo");
    btnPhoto.setAttribute("aria-pressed", String(on));
    btnPhoto.setAttribute("aria-label", on ? LABELS.pixel : LABELS.photo);
    btnPhoto.innerHTML = pixelIcon(on ? ICONS.pixel : ICONS.camera);
  });

  // --- Music button: starts and stops the theme -----------------------------
  const btnMusic = document.getElementById("btn-music");
  btnMusic.innerHTML = pixelIcon(ICONS.note);
  btnMusic.addEventListener("click", async () => {
    if (!Music.isPlaying()) {
      Music.start();
      btnMusic.innerHTML = pixelIcon(ICONS.stop);
      btnMusic.setAttribute("aria-pressed", "true");
      btnMusic.setAttribute("aria-label", LABELS.stop);
    } else {
      await Music.stop();
      btnMusic.innerHTML = pixelIcon(ICONS.note);
      btnMusic.setAttribute("aria-pressed", "false");
      btnMusic.setAttribute("aria-label", LABELS.play);
    }
  });

  // --- Email: the mailto link is built only when tapped ---------------------
  document.getElementById("link-email").addEventListener("click", (event) => {
    event.preventDefault();
    window.location.href = "mailto:" + Contact.decode(CONTACT_DATA).email;
  });

  // --- Save contact ---------------------------------------------------------
  // Three ways of handing the card to the phone; which one works best is being
  // tested on real devices. The default is a file download; ?vcf=data or ?vcf=share
  // in the address picks the others for the test.
  document.getElementById("link-vcard").addEventListener("click", async (event) => {
    event.preventDefault();
    // The photo for the address book is fetched from the site and turned into base64;
    // if that fails, the card goes without it.
    let photo = null;
    try {
      const bytes = new Uint8Array(await (await fetch(event.currentTarget.dataset.photo)).arrayBuffer());
      let bin = "";
      bytes.forEach((b) => { bin += String.fromCharCode(b); });
      photo = btoa(bin);
    } catch (e) { photo = null; }
    const text = Contact.vcard(Contact.decode(CONTACT_DATA), lang, photo);
    const method = new URLSearchParams(window.location.search).get("vcf") || "blob";

    if (method === "share" && navigator.canShare) {
      const file = new File([text], "aldo-gorga.vcf", { type: "text/vcard" });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { /* falls through to the download */ }
      }
    }
    if (method === "data") {
      window.location.href = "data:text/vcard;charset=utf-8," + encodeURIComponent(text);
      return;
    }
    // File download. The object URL is revoked a minute later, not at once: Safari
    // fails when it is revoked straight after the click.
    const url = URL.createObjectURL(new Blob([text], { type: "text/vcard;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "aldo-gorga.vcf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
})();
