# Team workflow

1. Clone the repository once: `git clone https://github.com/jamesevengio-coder/CampusLearn.git`.
2. Before starting work: `git switch main`, then `git pull origin main`.
3. Create your own feature branch: `git switch -c feature/short-task-name`.
4. Make changes, test locally and use meaningful commit messages.
5. Review `git status` before staging; never commit secrets, databases or real student data.
6. Stage the intended files, commit and push: `git push -u origin feature/short-task-name`.
7. Open a pull request to main and ask a teammate to review it. Resolve conflicts before merging.
8. After merging, switch to main and pull the latest changes.

Use GitHub Issues to coordinate tasks. Suggested workstreams: student portal, lecturer tools, admin/academic records, and tests/security. Agree responsibility and acceptance criteria before editing shared files.

For academic changes, run `npm test` and repeat the affected checks in the [academic test plan](docs/ACADEMIC_TEST_PLAN.md). Report any skipped checks and the reason in the pull request.
