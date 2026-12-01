# Moksha platform

This is the single active project. Website: apps/web. CMR: apps/cmr. Shared live databases: .local-data/cmr. Start the whole application through ABRIR MOKSHA.cmd, npm start or npm run dev from this root. Do not start a second standalone web/CMR with another database directory.

Retain the existing public designs, routes and editorial permissions. The launcher verifies both services before opening. Website: 4174; CMR: 4310; older 4173 address redirects to the website.

Original media is outside the public tree in originales. Historical source and old databases are archived privately under .local-data/organizacion-2026-11-20. These archives are not the active application. Never replace live data or current templates with archived versions without an explicit request.

## GitHub sync

After verifying a requested code or documentation change, commit only the files and hunks you changed. Add the commit trailer `Moksha-Auto-Push: yes` to mark it ready for scheduled sync to `Dalvexx/paginawebmoksha` on `main`. Leave unrelated user edits and private data out. Keep changes on a different branch until they reach `main` through the intended workflow. The scheduled push only publishes a fast-forward consisting entirely of marked commits.
