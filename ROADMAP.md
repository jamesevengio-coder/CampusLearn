# CampusLearn development roadmap

Use [issues](https://github.com/jamesevengio-coder/CampusLearn/issues) for ownership and [pull requests](https://github.com/jamesevengio-coder/CampusLearn/pulls) for review. The sequence below is proposed. Confirm scope with the team when picking the next task.

## 1. Establish a reliable starting point

- [Academic validation #2](https://github.com/jamesevengio-coder/CampusLearn/issues/2) — Repeat the two-semester example documented in [PR #6](https://github.com/jamesevengio-coder/CampusLearn/pull/6). Verify the original attempt remains visible after a retake.
- [Styling #5](https://github.com/jamesevengio-coder/CampusLearn/issues/5) — A clean checkout must serve the referenced stylesheet and display a usable student transcript on phone and desktop.
- [Security and build checks #1](https://github.com/jamesevengio-coder/CampusLearn/pull/1) — Coordinate with the existing draft. Retain the isolated tests introduced in [#4](https://github.com/jamesevengio-coder/CampusLearn/pull/4). Treat deployment readiness as a separate decision.

## 2. Protect current behaviour before reorganizing files

Add regression coverage for a shared date boundary, a real gap between modules, returned marks, different credit weights and a released retake. Include a check that the stylesheet referenced by the homepage loads. Use a temporary database and verify that two students in the same class see only their own final grades.

**Completion check** — The automated suite reproduces the manual baseline, including GPA 1.71 before the retake and CGPA 4.57 after release. It runs locally and on a pull request without touching a developer database.

## 3. Make parallel work easier

Start with one self-contained React view such as the transcript. Move the view and calculation helpers behind a small interface while preserving navigation and printing. Separately extract one Express domain after the corresponding tests exist. Avoid changing routes, data shapes or SQLite schema during these moves.

**Completion check** — The same fixtures produce the same screens, grades and authorization decisions before and after each extraction. Each change can be reviewed and reverted independently.

## 4. Choose the next product feature

Review outstanding administrator tasks first. Possible follow-ups include admissions, registrar and finance permissions, and examination management. Agree on one workflow, its owner and a testable outcome before implementation. Keep fees and grading examples configurable until official policy is confirmed.

Before using real records, review access control, data retention, backup restoration and deployment with the institution. Use fictional data for all demos.
