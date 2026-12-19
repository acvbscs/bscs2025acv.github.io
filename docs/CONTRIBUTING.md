# Adding files (no Git knowledge needed)

Contributors upload straight to the live branch, so please follow these rules. The site updates 1–3 minutes after you save.

## Where files go
`drive/semester-N/Course name/Category/file.pdf`
Example: `drive/semester-3/Data Structures/Lectures/week-01.pdf`

Extra material that doesn't belong to any course (guides, general resources) goes in `drive/archive/`.

## Upload steps (GitHub website)
1. Open the repository, then the right `drive/semester-N` folder.
2. Click **Add file → Upload files**. Drag in files or a whole course folder.
3. Write a short message, such as `Add Data Structures lectures week 1–3`.
4. Choose **Commit directly to the main branch** and click **Commit changes**.
5. Open the **Actions** tab. A green tick means it is live. A red cross means a check failed. Open it, read the line starting with `ERROR:`, fix it, and upload again.

## Rules
- Do not use these characters in names: `# ? % \ : * " < > |`
- Do not leave a folder or file name starting with `.` or `_`.
- Do not upload two files whose names differ only by capital letters.
- The website uploader accepts files up to 25 MB. Files over 50 MB are rejected by the checks.
- Only upload material you are allowed to share. This site is **public**. No commercial textbooks. See `TAKEDOWN.md`.

## Files over 50 MB
1. On the repository page, click **Releases → Draft a new release**, attach the file (up to 2 GB), and publish.
2. Copy the file's download link. Create a text file next to where it belongs, named `lab-demo.mp4.release.json`:
```
{"url":"PASTE-DOWNLOAD-LINK","name":"lab-demo.mp4","size":612000000}
```
Students will see it in the list as download-only. It is not included in folder zips. Each zip contains `_NOT_INCLUDED.txt` listing such files with their links.
