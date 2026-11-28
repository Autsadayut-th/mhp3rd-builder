# mhp3rd-builder
Monster Hunter Portable 3rd (PSP) bilingual (TH/EN) web codex &amp; armor set builder — featuring 952 armors, 987 weapons with 360° preview, 129k+ charms, 60 monsters, and decoration builder.

## GitHub Pages

The site can be deployed from GitHub Actions. The Pages build copies the frontend and game data into a static site, and uses a browser-side API adapter because GitHub Pages does not run the Node.js API server.

To build the static site locally:

```sh
npm --prefix backend run build:pages
```

The generated site is written to `dist/`. The `Deploy GitHub Pages` workflow publishes it when changes are pushed to `main`. Enable Pages with **GitHub Actions** as the build and deployment source in the repository settings.
