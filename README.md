# POSTMARK

A photographic travel journal about returning to familiar places in Japan and South Korea.

Created for a university web design final project, POSTMARK brings together original photographs taken from 2023 through 2026. Each city chapter pairs a personal reflection with seasonal galleries. Readers can turn a photograph from the archive into a private postcard or use their own photograph to make one to keep.

## Getting Started

Open [index.html](index.html) in a modern browser with JavaScript enabled. The site runs directly from the project folder. No installation, build step, account, or backend is required.

For a local web server, run this command from the folder containing `index.html` with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Visit [localhost on port 8000](http://127.0.0.1:8000/). Press Ctrl+C in the terminal to stop the server. Google Fonts requires an internet connection. The site uses fallback fonts offline.

**Try a first visit.** Choose a city on the homepage, open **Through the Seasons**, and select a photograph. Choose **Preview mailing** to watch the postcard receive its postmark and fly away. To create a downloadable postcard, open **A Letter** and scroll to **From Wherever You Are**.

### Full feature list

#### [The Collection](index.html)

- Four framed cover photographs shuffle every six seconds. Sliding transitions and fading captions pair each image with its location. Pause, resume, or advance manually.
- An introductory letter and undated postal seal introduce the collection.
- Four bilingual city cards link directly to the corresponding archive chapters. The grid stacks on phones, with individual crops for Busan and Osaka.

#### [City Index](cityindex.html)

Overlapping postcards lead to four chapters containing 109 photographs. Each chapter opens with a square cover, native city name, keywords, and a personal reflection.

| City | Chapter | Photographs |
| --- | --- | ---: |
| [Tokyo · 東京](cityindex.html#tokyo) | The Familiar Unknown | 44 |
| [Seoul · 서울](cityindex.html#seoul) | In Motion | 37 |
| [Busan · 부산](cityindex.html#busan) | Between City and Sea | 13 |
| [Osaka · 大阪](cityindex.html#osaka) | A Brief Encounter | 15 |

- **Through the Seasons** opens a collapsed gallery for each city. Underlined tabs select a trip, including Seoul’s winter spanning December 2025 and January 2026.
- Each photo strip briefly previews the selection before settling at the first image. Use the arrows or swipe to browse photographs at a consistent height.
- Selecting a photo opens a landscape postcard with a short memory and a photographic stamp. **Preview mailing** adds a city and season seal, then closes the viewer with one of four randomized flight animations.
- **Dear Postmark** lets readers choose a city, browse its photographs, write up to 300 characters, and add an optional signature. Readers can preview, rewrite, or discard the card.

#### [A Letter](letter.html)

- **Notes from Elsewhere** pairs a personal letter with 12 shuffled photographs, three per city. Each keeps its 4:5 frame and caption across screen sizes, with playback controls.
- **From Wherever You Are** accepts a JPEG, PNG, or WebP photograph up to 10 MB. The browser prepares a copy with a maximum long edge of 1,200 pixels and leaves the original file untouched.
- Readers can edit the place and date on the seal, write a message of up to 300 characters, sign it, and preview, revise, or delete the draft.
- **Download postcard** saves the complete design as an 1800 × 1200 PNG. This download is available on the Letter page.

#### Across the site

- A paper-toned palette, red postal accents, Cormorant Garamond display type, and DM Sans body text connect the three pages.
- Responsive layouts preserve landscape 3:2 postcard previews on phones. Longer notes scroll inside the message area.
- Shared navigation includes keyboard focus styles and a **Back to top** link in the footer.
- Sections fade in on first view, with staggered city cards. Reduced-motion preferences disable automatic playback by default and skip entrance fades and smooth scrolling.

## Postcard privacy

**Postcards stay in the browser.** The site does not upload visitor photographs, publish notes, or store drafts on a server. The mailing animation is visual only. **The Postbox** and **The Mailbox** remain visible as placeholders for possible future public sharing.

Download your Letter postcard before leaving the page. Drafts are temporary. See [Private postcards](CORRESPONDENCE.md) for details.

## Technology and project structure

The site uses semantic HTML5, CSS Grid, Flexbox, custom properties, and vanilla JavaScript. The browser’s Canvas API prepares photographs and renders downloadable postcards.

| Path | Purpose |
| --- | --- |
| `index.html`, `cityindex.html`, `letter.html` | Page content, galleries, and postcard forms |
| `css/style.css` | Typography, layout, responsive rules, and animation |
| `images/` | Original photographs organized by cover, city, and trip |
| `js/cover.js`, `js/reveal.js` | Slideshow controls and section entrances |
| `js/gallery.js`, `js/postcard.js` | Seasonal galleries, photo viewer, and mailing animation |
| `js/correspondence.js` | Archive photo selection and private notes |
| `js/letter.js`, `js/download.js` | Personal photo handling, preview, and PNG export |

## Publishing

Use the same static files for GitHub Pages and NYU i6. Place the three HTML files alongside the `css/`, `js/`, and `images/` folders in the publishing directory. Keep filename capitalization and relative paths intact. No PHP configuration is required.

If replacing an older PHP deployment, follow the [cleanup instructions](CORRESPONDENCE.md) to disable any remaining submission endpoints.

## Maintenance

When adding a trip or changing a feature, update this guide and the [feature checklist](FEATURES.md) together. Before publishing, check chapter links, seasonal galleries, keyboard navigation, reduced motion, both previews, and the exported PNG on desktop and mobile.
