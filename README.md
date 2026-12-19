# BSCS 2025–2029 Study Material

A free, always-on study drive for BS Computer Science, Batch 2025–2029, Aspire Group of Colleges, Vehari Campus (affiliated with GCUF). Static site on GitHub Pages. No server, no database, no cost.

## What it does
Browse by semester and course, search all semesters, preview PDFs (and DOC/DOCX, converted to PDF at deploy time) in the page, and download single files, selected files, or whole folders as a zip.

## Layout
```
drive/semester-1 … semester-8/   study files (Course/Category/file)
drive/archive/                   extra files that don't belong to any course
assets/                          CSS, JS, logo, vendored libraries (see assets/vendor/VERSIONS.txt)
config/semesters.json            semesters shown in the app (label + folder)
tools/build-manifest.mjs         checks files and writes each semester's manifest.json
tools/convert-previews.sh        DOC/DOCX -> PDF previews (deploy time only)
.github/workflows/deploy.yml     check, convert, build index, deploy
docs/                            CONTRIBUTING.md, MAINTAINER.md, TAKEDOWN.md
```
`manifest.json` files and `_previews/` folders are generated on every deploy and are not committed.

## Deploy
See `docs/DEPLOY.md` for the first deploy, step by step.

## Run locally
```
for d in drive/*/; do node tools/build-manifest.mjs "$d" "${d}manifest.json"; done
python3 -m http.server 8000     # then open http://localhost:8000
```

## Known limitations
- Pages limits: published site 1 GB, soft bandwidth 100 GB/month. Everything is public.
- Files over 50 MB are rejected by the checks. Use GitHub Releases (download-only, never zipped).
- Zips are built in the browser, so very large ones can fail on phones.
- DOC/DOCX previews may differ slightly from Word's layout. PPTX, XLSX and other types are download-only.
- Favorites and theme are saved per browser, not synced between devices.
- Lists show 100 files at a time with a "Show more" button. Search runs in the browser over every file's manifest entry.
