#!/usr/bin/env bash
# Usage: tools/convert-previews.sh <semesterDir>
# Converts .doc/.docx to PDF into <semesterDir>/_previews/ (generated at deploy time, never committed).
set -u
root="${1%/}"; out="$root/_previews"; rm -rf "$out"
command -v soffice >/dev/null || { echo "WARN: LibreOffice not installed. Skipping DOC/DOCX previews."; exit 0; }
mapfile -t dirs < <(find "$root" -path "$out" -prune -o -type f \( -iname '*.doc' -o -iname '*.docx' \) -printf '%h\n' | sort -u)
for d in "${dirs[@]}"; do
  rel="${d#"$root"/}"; mkdir -p "$out/$rel"
  mapfile -d '' docs < <(find "$d" -maxdepth 1 -type f \( -iname '*.doc' -o -iname '*.docx' \) -print0)
  timeout 600 soffice --headless --convert-to pdf --outdir "$out/$rel" "${docs[@]}" >/dev/null 2>&1 \
    || echo "WARN: some previews failed in $rel (originals stay downloadable)."
done
echo "Previews done for $root"
