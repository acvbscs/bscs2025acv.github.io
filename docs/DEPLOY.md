# First deploy (Linux, GitHub CLI)

## 0. Find out your site address first
```
gh auth status
gh api user --jq .login
```
- If the login is **`bscs2025acv`**: the site will be `https://bscs2025acv.github.io/`.
- If it is a different name (for example `alice`): a repository called `bscs2025acv.github.io` becomes a **project site** at `https://alice.github.io/bscs2025acv.github.io/`. The site works there too (all its paths are relative), but the address is longer. To get the short address, create a free GitHub **organization** named `bscs2025acv` and put the repository in it.

Now save it in a variable so the commands below can be copied as they are (do not type the word OWNER yourself):
```
OWNER=$(gh api user --jq .login); echo "$OWNER"
```
If the repository lives in an organization, set it by hand instead, for example `OWNER=bscs2025acv`.

## 1. Push the code
```
unzip bscs2025acv-step15.zip && cd bscs2025acv.github.io
git init -b main
git add -A
git commit -m "Initial site"
git remote add origin https://github.com/$OWNER/bscs2025acv.github.io.git
git push -u origin main
```
The first run of the workflow may fail at the Pages step because Pages is not turned on yet. That is expected.

## 2. Turn on Pages (source: GitHub Actions)
```
gh api -X POST "repos/$OWNER/bscs2025acv.github.io/pages" -f build_type=workflow
```
If it answers `409` (already exists), use `-X PUT` instead of `-X POST`. Or do it in the website: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## 3. Run the workflow and watch it
```
gh workflow run "Deploy to GitHub Pages" --repo "$OWNER/bscs2025acv.github.io"
gh run watch --repo "$OWNER/bscs2025acv.github.io"
```
When it shows a green tick, open the address from step 0. The first deploy can take a few minutes to appear.

## If something fails
| Symptom | What to check |
|---|---|
| Red cross, a line starting `ERROR:` | A file or folder name broke a rule. The line names it. Rename and push again |
| `gh` answers `404 Not Found` | The word `OWNER` was typed literally, the repository was not pushed yet, or the account lacks admin rights on it. Use the `$OWNER` variable from step 0 |
| Failed at "Install LibreOffice" | Re-run the workflow. If it keeps failing, tell the maintainer. Previews are optional, so the step can be removed |
| Failed at "Deploy" or "configure-pages" | Pages is not enabled yet. Do step 2, then step 3 |
| Site shows "Couldn't load" for a semester | That semester's manifest is missing. Check the workflow log for its folder |
| Address gives a 404 right after a green tick | Wait a few minutes and refresh |

## Not verified from my side
This order of steps (push, then enable Pages, then run the workflow) follows GitHub's documented API, but I could not execute it against your account. If any command prints an error, send me the exact text.
