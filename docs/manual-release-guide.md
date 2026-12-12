# Publishing and Recovering Household Budget

For this repository and its static GitHub Pages deployment. Updated December 11, 2026.

App: https://jluribe78-droid.github.io/household-cashflow/v2-f/
Repository: https://github.com/jluribe78-droid/household-cashflow

## Understand the Three Separate Things

| Thing | Where it lives | What publication changes |
| --- | --- | --- |
| App version, such as v1.6.1 | GitHub source and GitHub Pages | HTML, CSS, JavaScript, fonts and icons |
| This browser's budget | Browser local storage, on the current site origin/profile | A normal code release does not replace it |
| Private synced budget | The configured private sync service, under your account | Publication alone does not upload, delete or replace it |

The app keeps the same production storage key, `household-budget-v2-option-d`, across interface versions. Authentication uses the per-tab `household-budget-sync-session`. A new tab can therefore show the existing local budget while saying **On this device**. That is different from **Synced** and does not mean the cloud copy was deleted.

## Before Starting

1. In the live app, open Budget settings → Download full budget backup (.json). Confirm the download completed. Keep it in a private folder outside this repository.
2. If you also used localhost, export that copy separately. Localhost and GitHub Pages are different origins; they do not automatically share browser data.
3. Note the current version, selected month and sync status. Keep existing tabs open until recovery is settled.
4. In the repository, run `git status --short`. Do not include financial imports, exported backups, credentials or unrelated work.

## Recommended Release: Git

Run commands from the repository directory. Replace example version numbers with the intended version.

```sh
git fetch origin main --tags
git status --short
git log -3 --oneline origin/main
node --test tests/*.test.mjs
```

Review the exact app changes and the release notes. Update the page title/version badge and cache queries for changed assets. Shared modules must use consistent import versions; otherwise a returning browser may load a mixture of versions. Update the README live link label and RELEASES.md. Preserve previous release tags.

Stage only intended paths. Use `git add -p` for a file that also contains unrelated edits. Avoid `git add .` in a mixed workspace.

```sh
git add v2-f RELEASES.md docs/control-audit.md docs/release-readiness.md
git add -p README.md
git diff --cached --stat
git diff --cached --check
git diff --cached
git commit -m "Release v1.6.1 Settings access fix"
git tag -a v1.6.1 -m "Household Budget v1.6.1"
git push --atomic origin HEAD:main refs/tags/v1.6.1
```

If a command fails, stop that sequence and inspect the result before running later commands. A successful local commit is not a successful push. `git log -1` shows the local commit; `git ls-remote origin refs/heads/main refs/tags/v1.6.1` checks the server.

## Browser Upload Fallback

Use this when Git cannot authenticate or an integration reports **Resource not accessible by integration**. GitHub browser sign-in and connector permissions are separate. Do not weaken account security or paste access tokens into source files.

1. Prepare an export containing only the reviewed committed files, preserving their relative paths. Include new fonts/icons/modules as well as changed files. Exclude backups and the rest of the working directory.
2. Open the repository → Add file → Upload files.
3. For a small patch in `v2-f`, open the upload page inside that directory and choose the actual files. Confirm the breadcrumb says `household-cashflow / v2-f`.
4. For a multi-folder release, drag the export's **contents** into the root upload zone using Finder. This preserves directory structure. Do not upload the enclosing release folder as a new repository directory.
5. Do not pass folders to the ordinary **Choose your files** picker. It accepts files and may fail with **Something went really wrong**. Cancel/reload the upload page and use the appropriate directory or drag-and-drop method instead.
6. Wait until every pending filename is listed and uploading has finished. Verify all paths before pressing Commit changes. Do not upload a ZIP as a substitute for the extracted app.
7. Use a meaningful commit summary and the intended branch. Keep the code/assets together; avoid publishing an index that references files not uploaded yet. For larger changes, prepare a branch and merge after all files are present.
8. Wait for GitHub to show the new commit. A processing screen is not proof that the release has finished.

## If You Continued Manually

Do not reset or force-push to make local history look identical. First fetch and compare the contents:

```sh
git fetch origin main --tags
git log -3 --oneline origin/main
git diff --stat HEAD origin/main
git rev-parse HEAD^{tree} origin/main^{tree}
```

Matching tree hashes mean the tracked file contents and paths are identical even if commit messages/SHAs differ. This is what happened for v1.6.0: the manual GitHub upload was correct and matched the prepared 27-file release exactly.

If the trees match, and the local working edits have been reviewed, `git reset --soft origin/main` aligns the local branch without changing working files or replacing the index. If trees differ, inspect `git diff HEAD origin/main` and resolve differences deliberately; do not use a hard reset. A local unpublished tag may need to be aligned to the published commit. Never rewrite a tag that other people already use.

## Create the GitHub Release

1. Open Releases → Draft a new release.
2. Choose the existing version tag, or create the new tag from the verified main commit.
3. Enter a clear title and release notes describing changes, validation and data compatibility.
4. Publish the release. Verify its page displays the intended tag and commit.

The GitHub Release page is a version record. GitHub Pages deployment is a separate operation triggered by the configured branch. Neither a published tag nor a version badge alone proves that all assets deployed correctly.

## Verify the Live App

Use a new tab and reload without changing origin. Test fictional sample mode for edits: append `?demo=shortfall` to the app URL. Never substitute sample data for your real budget.

- Confirm the new badge and that referenced scripts/styles/fonts return successfully.
- Check desktop, 768px tablet, 390px and 320px phone layouts, plus 980/981px sidebar transitions.
- Open both sidebars, hover their triggers, reverse the animations quickly, and test Reduced Motion.
- Test Settings → Sign in, backup and payment menus with **actual pointer clicks**. Verify that the period bar is not covering them. The v1.6.1 fix specifically corrects this overlap.
- Verify action tooltips by both hover and keyboard focus; check Type help, dropdown bounds, Escape and modal close behavior.
- Test search, sorting, filtering, no-results recovery, Jump To, Today and clickable paydays.
- Check add/edit forms and date pickers. Cancel test forms in your real budget; use sample mode for saving.
- Confirm the real budget still has the expected months and entries. Compare a private backup or statement if figures differ; never publish those figures in an issue or screenshot.

## Reconnect and Verify Sync

**On this device** means local storage; **Synced** means reconciliation succeeded. **Sync needs review** means copies diverged. A page version is not a cloud revision.

1. Export the local copy before reconnecting. Confirm the backup download yourself.
2. Sign in with the same account used for the previous synced budget. Do not create a new account to look for old data.
3. Normal sign-in resumes reconciliation. It can download a newer online copy or upload local changes when the stored base permits it. It is not a read-only cloud comparison.
4. If the app says Sync needs review, stop before choosing a copy. Keep the local export and compare what you intended to preserve. **Online budget** replaces the browser copy; **This device's budget** replaces the online copy after conflict checks.
5. Do not choose Upload budget merely to solve a sign-in or stale-page problem. If the online budget unexpectedly appears empty, verify the account and preserve the local export before proceeding.
6. Confirm **Synced**, the expected months and several recently edited entries. An automated code check cannot establish that an unauthenticated browser contains the latest private cloud revision.

## Roll Back the Interface Safely

The previous interface is at `/v2-d/rollback.html`. It uses the same ledger; use one interface tab at a time. For a code rollback, revert the offending commit and publish a new patch version instead of deleting history or moving an existing release tag. Reverting code does not undo ledger edits. Restore budget data only from a verified private backup after deliberately choosing that recovery path.

## Release Record

Record version, commit, deployment result, desktop/mobile checks, known limitations and whether cloud sync was actually verified in an authenticated session. Keep the app's release documentation separate from private budget exports.

## Check the saved cloud copy without syncing

In v1.6.2 or later, choose **Budget Settings → Check online budget without syncing**. This opens a separate page. Sign in there with the same account used previously. The page reads the saved cloud revision, compares complete budget contents with this browser’s saved copy, and shows month/entry counts. It does not run normal sync or upload, merge, restore, or replace a budget. Temporary credentials stay in memory and the temporary session is revoked after the read.

If the copies match exactly, the cloud and browser contain the same saved budget. If they differ, download each copy separately and review them before choosing any normal sync action. A revision or entry count alone cannot prove which copy contains the latest intended changes. Other already signed-in app tabs may continue normal sync independently.
