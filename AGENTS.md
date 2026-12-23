# Working on CampusLearn

This repository contains a local university learning management prototype. Start with the [README](README.md), [academic workflow](ACADEMIC_GUIDE.md) and [contributor guide](CONTRIBUTING.md). The [roadmap](ROADMAP.md) lists proposed priorities. GitHub issues and pull requests show who is working on each change.

## Before editing

- Check the current branch, local changes, latest main, relevant issues and open pull requests. Preserve edits by other contributors. Use a feature branch based on current main for new work.
- Record the scope and acceptance checks in the issue. Coordinate changes to shared files, especially app.jsx, server.js and package-lock.json. Keep unrelated fixes in separate changes.
- Work from the checked-out React and Express sources. Applying older ZIP updaters can replace teammates' code. Never assume a private conversation or a developer's SQLite data is available to other contributors.

## Where to work

| Concern | Starting point |
| --- | --- |
| Views, role navigation and transcript display | app.jsx |
| Static entry page and asset links | public/index.html |
| Authentication, role checks, data, academic rules and startup bundle | server.js |
| Integration tests | test/academic-workflows.test.js |
| Automated regression workflow | .github/workflows/academic-regressions.yml |

Preserve the distinction between base units and scheduled offerings. A student joins a programme and registers for modules. A class roster and marks belong to an offering. Retakes refer back to the same base unit. Keep student numbers distinct from registration numbers.

Check permissions on the server. Only a student's released final marks belong in that student's transcript. Keep earlier attempts visible and calculate CGPA from the latest released attempt per programme and base unit. Check for existing tuition charges before creating an invoice.

## Verify and hand off

1. Use Node.js 24 and run `npm ci` in a fresh checkout or after dependency changes. Run `node --check server.js` and `npm test` for code changes.
2. Use fictional users and a fresh SQLite file for manual testing. In Git Bash, run `mkdir .test-run && CAMPUS_DB_PATH=.test-run/test.sqlite npm start` in a disposable checkout. Restart after React edits because startup builds the bundle. Check the relevant role and a role that should be denied.
3. For UI changes, verify the HTML, JavaScript and stylesheet load, then inspect the changed flow on desktop and phone widths. For academic changes include the expected calculation and the observed result.
4. Inspect the staged diff with `git diff --cached --check` and `git diff --cached`. Exclude databases, exports, credentials, student information, backups, node_modules and generated public/app.js. Avoid unrelated reformatting.
5. In the pull request link the issue, describe the change, list checks run and identify anything untested. Include any migration and recovery steps. Leave merging to the agreed review process.
