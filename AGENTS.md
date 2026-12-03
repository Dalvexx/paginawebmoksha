# Moksha platform

This is the single active project. Website: apps/web. CMR: apps/cmr. Shared live databases: .local-data/cmr. Start the whole application through ABRIR MOKSHA.cmd, npm start or npm run dev from this root. Do not start a second standalone web/CMR with another database directory.

Retain the existing public designs, routes and editorial permissions. The launcher verifies both services before opening. Website: 4174; CMR: 4310; older 4173 address redirects to the website.

Original media is outside the public tree in originales. Historical source and old databases are archived privately under .local-data/organizacion-2026-11-20. These archives are not the active application. Never replace live data or current templates with archived versions without an explicit request.

## GitHub sync

At the start of a requested change, or when the user asks to sync, check the worktree and fetch `origin/main` from `Dalvexx/paginawebmoksha`. Compare the local and remote commits and review any incoming changes. If `main` is only behind and the incoming changes preserve local edits, update it with `git merge --ff-only origin/main`. Leave the worktree as it is when there are no incoming commits. If histories diverge or incoming changes overlap local edits, review both sides before integrating and preserve both contributors' work. Respect the intended branch workflow for changes made outside `main`.

After completing and verifying a requested change, commit only your changes with the trailer `Moksha-Auto-Push: yes`. If the change is on `main`, run `/bin/bash scripts/sync-github.sh` from this root. Leave unrelated user edits and private data out. Do not schedule syncs or run them for read-only work unless the user explicitly asks to check GitHub and sync.
