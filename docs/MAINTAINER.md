# Maintainer guide

## One-time setup
1. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Give contributors write access. Require two-factor authentication on every account that has it.
3. Fill in the contact on `docs/TAKEDOWN.md`.

## How a deploy works
Push → install LibreOffice → convert DOC/DOCX to PDF → check names and sizes and build each semester's `manifest.json` → check site size (fails above 800 MB) → deploy. If any step fails, **nothing is deployed and the live site keeps its last good version**. Read the failed step in the **Actions** tab. It names the offending file.

## When something goes wrong
- **Bad upload already live:** open the commit on GitHub and click **Revert**, or delete the file. Remember the file stays in Git history.
- **Red cross after a push:** fix forward with a corrected upload.
- **Site near 800 MB:** move a finished semester into its own repository. Publish it as a project site, then change that semester's `base` in `config/semesters.json` to its URL.

## Limits to re-check each year
GitHub Pages limits (1 GB site, 100 GB/month soft bandwidth), the 100 MB per-file block, and the Releases per-file cap (2 GB). See GitHub's documentation for the current numbers.

## Not yet verified
DOC/DOCX conversion time on GitHub runners, zip behavior on low-end phones, and that archived semesters hosted as project sites can be fetched by this site. Test these before relying on them.
