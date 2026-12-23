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

## Administrator settings

After updating CampusLearn, restart the server and refresh the dashboard. **Settings** appears below **Activity** for administrators and in the mobile page menu. The first startup adds an empty `preferences` table. Existing accounts, enrollment history and academic data stay in place.

- **General** changes the institution, location and student self-registration. The theme applies to the current browser. Use the links to edit accounts, student records, course units and teaching blocks in their usual pages.
- **Records** lets you search by type, correct names, announcements, materials, venues, unused semesters and manual financial entries, and remove selected items. Linked academic records, submitted work, verified charges and automatic tuition are protected. Suspend an account in **People** if its history must remain.
- **History** shows all activity. Remove one event or type `CLEAR` to clear prior activity. Both actions record a new cleanup event. Removing a log entry leaves the source data intact.
- **Backup & reset** creates a server-side SQLite snapshot. Formatting requires the signed-in administrator's password and `RESET`. It removes all non-admin accounts, academic and finance records, uploads and previous activity. It keeps administrator accounts and institution preferences, signs out other sessions and records the reset. Use only for a deliberate fresh start on a test database.

CampusLearn takes a backup before removal, history cleanup, financial corrections and reset. If the backup fails, the operation stops. Backups live in the ignored `backup-campuslearn/` folder next to the database (normally `campus.db`). They contain personal data, password hashes and uploaded files. Keep this folder private, outside the public web directory. Monitor disk use and retain a separate private copy before deleting a Codespace.

To restore, stop the server. Preserve the current database and any companion files together in a separate folder. Copy the chosen backup to the configured database path, keeping the backup itself intact. Restart CampusLearn and verify the accounts and records. Restoring replaces changes made after the snapshot.

### Add several departments

In **Academics → Department**, select the faculty once and enter up to 100 department names, one per line. Click **Add departments**. Blank lines are skipped. A duplicate in the list or in that faculty rejects the entire batch so you can correct it. Other faculties can use the same names. Create programmes under each department as usual.
