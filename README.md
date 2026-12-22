# Ichor One

A promotional site for a made-up pair of in-ear headphones with a pool of ferrofluid behind glass. The liquid spikes to a demo track and gathers under your cursor.

**[See it live](https://goransalzmann.github.io/ichor/)** (turn your sound on)

![The opening screen: a 3D earbud standing in for the O in ICHOR](preview.jpg)

Ichor is a fictional brand. The product, prices and figures are invented.

## Run it

There's no build step. Serve the folder and open http://localhost:8000:

```bash
python3 -m http.server
```

It needs an internet connection for three.js (jsDelivr) and the Host Grotesk typeface (Google Fonts).

## How it's put together

| File | What it does |
| --- | --- |
| `index.html` | Page content and styles |
| `bud.js` | The 3D earbud: geometry, materials, studio lighting and the liquid shader |
| `track.js` | The demo track, synthesised in the browser as four stems |
| `mark.js` | The wordmark that grows spikes |
| `app.js` | Scroll choreography, sound and pointer reactions, finishes and the bag |

There are no model, image or audio files behind the site. The earbud, the lettering and the music are all generated in code.
