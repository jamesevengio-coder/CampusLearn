# CampusLearn

A collaborative learning management system prototype for students, lecturers and administrators. This repository combines the original React starter with the latest Academic source update.

## Local setup

Install Node.js 24 LTS and Git. Clone the repository, then open a terminal at its root.

```bash
npm ci
npm start
```

Open http://127.0.0.1:3000 and create your first local administrator. Each developer has an independent SQLite database. Never commit real student records, account data, database files or local backups. Use fictional test data.

## GitHub Codespaces

Run the same commands in the Codespace terminal. In **Ports** keep port **3000** private and choose **Open in Browser**. If you changed `PORT`, open that port instead. Create a fictional administrator on a new database. Anyone with access to a fresh instance could claim the first administrator account.

On startup the server reads the Codespaces name and forwarding domain from the environment. It accepts the exact HTTPS address for this Codespace and port in addition to the two local addresses. If a stale tab rejects setup, restart the server and reopen the current forwarded port in a browser tab.

## Features

- Student, lecturer and administrator portals
- Programmes, semesters, modules and registration
- Academic records, fee statements, exam permits and transcripts
- Attendance, materials, assessments, gradebook and result review

See [Academic workflow](ACADEMIC_GUIDE.md) for detailed testing instructions. The application is a local prototype; it is not an official university system or production-ready service.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Use feature branches and pull requests.

## If setup or sign-in fails in Codespaces

Open the private port in a separate browser tab. After updating the code, restart the server and hard-refresh the tab so the browser uses the rebuilt JavaScript. The bracketed code in a rejected request helps identify what to check.

| Code | Next check |
| --- | --- |
| REFRESH | Reload the latest app bundle before submitting again. |
| PAGE | Verify the tab belongs to this Codespace and the port running CampusLearn. |
| CONFIG | Check that the server runs inside Codespaces with CODESPACES set to true, CODESPACE_NAME and GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN available. |
| SITE, ORIGIN or CONTEXT | Open the forwarded URL directly instead of an embedded preview. If it persists, report only the code. |

Keep the port private. Never share passwords, cookies or an environment dump for troubleshooting.
