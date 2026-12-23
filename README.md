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
