# Academic workflow acceptance tests

[Issue #2](https://github.com/jamesevengio-coder/CampusLearn/issues/2) · Baseline [c2b1fd3c10f6](https://github.com/jamesevengio-coder/CampusLearn/commit/c2b1fd3c10f6c1f38428c2aa7266fc639902684e) · 23 December 2026

**Outcome** — Both repository tests passed. The additional academic checks passed across two semesters. The stylesheet failed to load on the baseline, tracked separately in [#5](https://github.com/jamesevengio-coder/CampusLearn/issues/5). This is a local prototype using fictional data and illustrative grading rules.

## Reproduce from a clean checkout

Use Git Bash or Bash with Git and Node.js 24. Run in a new directory. Never point the test at a live student database.

```bash
git clone https://github.com/jamesevengio-coder/CampusLearn.git campuslearn-check
cd campuslearn-check
git switch --detach c2b1fd3c10f6c1f38428c2aa7266fc639902684e
git status --short
git rev-parse HEAD
node --version
npm --version
npm ci
node --check server.js
npm test
mkdir .local-academic-check
CAMPUS_DB_PATH=.local-academic-check/isolated.sqlite PORT=38157 npm start
```

Use a new, empty test folder each run. Stop if the database already exists or the port is busy. For current-code validation replace the pinned revision with the target commit. Open http://127.0.0.1:38157 and confirm first-time setup. Use separate profiles or sign out between roles. Close the server with Ctrl+C and discard only this run's temporary data. Never attach session cookies, passwords, raw API responses or databases to a report.

**Recorded environment** — Linux x64, Node 24.24.0, npm 11.21.3, Chromium 158.0.8127.0, temporary SQLite. Direct GitHub clone failed certificate verification in the test environment. The GitHub connector supplied all 12 tracked files at the pinned revision. A clean Git worktree matched the GitHub tree `b0ea4f857992c9fc561a224d1213c82a9587fc98`. No certificate checks were disabled.

**Method** — The existing Node tests ran unchanged. Additional checks used a disposable HTTP client for fixture creation, scheduling, approvals and grading, plus browser sign-in and transcript inspection. The steps below allow manual repetition. The browser did not exercise every administration form. Windows launcher and production deployment were not run.

## Fictional records and setup

1. Create **Test Person 0** (admin). In **People** add **Test Person 1** (lecturer), **Test Person 2** (student A) and **Test Person 3** (student B). Use `person0@example.test` through `person3@example.test` with fresh test passwords.
2. In **Academics** create Test Faculty → Test Department → Test Programme. In **Student records** create Test Term 1 from 1 September through 20 December 2026. Enroll A and B in Year 1, Semester 1, Test 2026 intake.
3. In **Fee & grade policy** set UGX 1,500,000 tuition, 50% permit threshold, 40% coursework, 50 pass mark, two semesters per year and three years. Use `80:A:5,70:B:4,60:C:3,50:D:2,0:F:0`. Repeat for Term 2.
4. Create base units LAN, Stats and Optional. Assign the same lecturer to each scheduled block. Follow the dates below in order. Finish the schedule before submitting registration.

## Steps and observations

| ID | Action | Expected | Observed on baseline |
| --- | --- | --- | --- |
| 01 | Install, check syntax, run tests, then start in isolation. | Server starts, homepage and bundle load. | PASS · 71 packages installed, syntax clean, 2 of 2 tests passed, both URLs returned 200. |
| 02 | Open the homepage and check /style.css in Network. | CSS returns 200. | FAIL · 404. The HTML references a missing file. See [#5](https://github.com/jamesevengio-coder/CampusLearn/issues/5). |
| 03 | Sign in separately as all four users. | Each session has its intended role. | PASS · One admin, one lecturer and two distinct students. |
| 04 | Schedule LAN101, 3 credits, 1–21 Sep. Try STA101, 4 credits, 21 Sep–12 Oct. Retry with 22 Sep. Add optional OPT101, 2 credits, 16 Oct–20 Dec. | Shared endpoint rejected. Adjacent and gapped dates allowed, including both term boundaries. | PASS · First Stats attempt returned 400. All three valid blocks saved. |
| 05 | A and B request both core modules. Leave OPT101 unselected. Check roster before approval. Approve both and repeat approval for each. | Pending students absent, approval adds core blocks, repeat cannot bill again. | PASS · Both appeared in the core rosters. Repeat returned 400. One UGX 1,500,000 charge per student. |
| 06 | In Gradebook save A's LAN101 coursework 80 and exam 70 as draft, submit, return with feedback, resubmit and release. Inspect A after each step. | Only the released result is visible. | PASS · Empty transcript at draft. No API grade at draft, submission or return. After release total 74, B, 4 points. |
| 07 | Leave B ungraded. Inspect B's own GET /api response and transcript after A's results. Visit /admin/dashboard as B. | No marks from A. Admin access denied. | PASS · B had an empty academic.grades array and no released results on screen. Admin route returned 403. |
| 08 | Submit and release A's STA101 marks 40 and 40. Inspect Progression and Transcript. | F, 0 points. Retake needed. | PASS · Retake required. Term 1 GPA and CGPA both 1.71. |
| 09 | Create Test Term 2, 1 Jan–1 May 2027. Enroll A in Year 1 Semester 2. Configure policy. Schedule STA102, 4 credits, 1–21 Jan using the **same Stats base unit**. Register and approve. | New roster and one new invoice. | PASS · Two charges overall for A. Repeat approval returned 400. |
| 10 | Submit 85 and 85 for STA102. Check A before release, then release and check both students. | Pending results leave CGPA unchanged. Latest released attempt replaces failed points only in CGPA. | PASS · 1.71 before release, 4.57 after. Term 2 GPA 5.00. Both Stats attempts retained. A ready to progress. B still had no grades. |

For duplicate approval, replay the original approval once from the admin browser's Network panel in the disposable environment if the button disappears. Check the response status and count charges on the statement. For privacy checks inspect the response from the student's own session, since hiding rows on screen alone cannot verify server filtering.

## Check the arithmetic independently

- LAN total = 80 × 0.40 + 70 × 0.60 = 74.
- Term 1 GPA = (3 × 4 + 4 × 0) / 7 = 1.71.
- Term 2 GPA = (4 × 5) / 4 = 5.00.
- CGPA after release = (3 × 4 + 4 × 5) / 7 = 4.57. Counting both Stats attempts would wrongly divide by 11.

## Record a repeat run

Copy the table below to the pull request. Use one row per check. Include the commit, system, runtime, browser, date and whether the data was fresh. For failures link a defect with a minimal reproduction. Mark skipped work **Not run** and explain why.

| Check | Expected | Actual | Pass / Fail / Not run | Defect or reason |
| --- | --- | --- | --- | --- |
| ID | | | | |
