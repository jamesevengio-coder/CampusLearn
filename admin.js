import { createHash, randomUUID } from 'node:crypto'
import { dirname, join } from 'node:path'
import { mkdirSync, chmodSync } from 'node:fs'

const defaults = {
  name: 'Victoria University',
  location: 'Kampala',
  signup: true,
}
const resetTables = [
  'work',
  'posts',
  'attachments',
  'portal',
  'attendance',
  'marks',
  'bulletins',
  'invoiced',
  'rules',
  'requests',
  'admissions',
  'roster',
  'blocks',
  'courses',
  'units',
  'events',
]
class Invalid extends Error {}
function check(ok, message) {
  if (!ok) throw new Invalid(message)
}
const clean = (value) => (typeof value === 'string' ? value.trim() : '')
const date = (s) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s

export function adminTools({
  db,
  databasePath,
  one,
  all,
  run,
  atom,
  log,
  sessions,
  verify,
}) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS preferences(id INTEGER PRIMARY KEY, value TEXT)',
  )
  const site = () =>
    JSON.parse(
      one('SELECT value FROM preferences WHERE id=1')?.value || 'null',
    ) || defaults

  function backup() {
    const folder = join(dirname(databasePath), 'backup-campuslearn')
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    const filename =
      'campus-' +
      new Date().toISOString().replace(/[:.]/g, '-') +
      '-' +
      randomUUID().slice(0, 8) +
      '.sqlite'
    const path = join(folder, filename)
    run('VACUUM INTO ?', path)
    chmodSync(path, 0o600)
    return 'backup-campuslearn/' + filename
  }

  // Use explicit record types. The browser never supplies table or column names.
  function records(kind) {
    if (kind === 'history')
      return all('SELECT id, detail title, at FROM events ORDER BY id DESC')
    if (kind === 'account')
      return all(
        "SELECT id, name title, role || ' · ' || email detail FROM users WHERE role <> 'Admin' ORDER BY name",
      )
    if (kind === 'unit')
      return all(`SELECT u.id, u.title, u.kind || coalesce(' · ' || f.title, '') ||
        coalesce(' · ' || p.title, '') detail, u.parent, u.kind
        FROM units u LEFT JOIN units p ON u.parent=p.id LEFT JOIN units f ON p.parent=f.id
        ORDER BY detail,u.title`)
    if (kind === 'course')
      return all(
        'SELECT c.id,c.title,u.name detail FROM courses c LEFT JOIN users u ON u.id=c.teacher ORDER BY c.title',
      )
    if (kind === 'enrollment')
      return all(`SELECT a.rowid id, a.term, a.student, u.name title,
        u.email || ' · ' || p.title || ' · ' || json_extract(t.payload,'$.title') || ' · Y' || a.level || ' S' || a.semester detail
        FROM admissions a JOIN users u ON u.id=a.student JOIN units p ON p.id=a.programme
        JOIN portal t ON t.id=a.term ORDER BY a.term DESC,u.name`)
    if (kind === 'post')
      return all(
        "SELECT p.id,p.body title,p.kind || ' · ' || c.title detail FROM posts p JOIN courses c ON c.id=p.course ORDER BY p.id DESC",
      )
    if (kind === 'bulletin')
      return all(
        'SELECT b.id,b.body title,b.at,c.title detail FROM bulletins b JOIN courses c ON c.id=b.course ORDER BY b.id DESC',
      )
    check(
      ['term', 'notice', 'file', 'slot', 'ledger'].includes(kind),
      'Unknown record type.',
    )
    return all(
      `SELECT p.id,p.at,p.owner,p.ref,p.course,p.payload,
      CASE WHEN p.kind='ledger' AND json_extract(p.payload,'$.entry')='Charge'
        AND EXISTS(SELECT 1 FROM invoiced i WHERE i.student=p.owner AND i.term=p.ref AND i.entry IN (0,p.id))
        THEN 1 ELSE 0 END protected,
      CASE WHEN p.kind='ledger' THEN u.name || ' · ' || u.email || ' · ' || json_extract(t.payload,'$.title')
      ELSE c.title END detail FROM portal p LEFT JOIN users u ON u.id=p.owner LEFT JOIN portal t ON t.id=p.ref
      LEFT JOIN courses c ON c.id=p.course WHERE p.kind=? ORDER BY p.id DESC`,
      kind,
    ).map(({ payload, ...row }) => ({ ...JSON.parse(payload), ...row }))
  }
  const list = (kind) =>
    records(kind).map((row) => ({
      ...row,
      version: createHash('sha256').update(JSON.stringify(row)).digest('hex'),
    }))

  function change(b, remove) {
    const { kind, id } = b
    const row = list(kind).find((r) => r.id === id)
    check(
      row && row.version === b.version,
      'This record changed. Refresh the list and check it again.',
    )
    const title = clean(b.title)
    if (!remove)
      check(
        title && title.length <= 4000,
        'Enter a value of up to 4,000 characters.',
      )
    if (kind === 'history') {
      check(remove, 'History cannot be rewritten.')
      run('DELETE FROM events WHERE id=?', id)
    } else if (kind === 'account') {
      check(remove, 'Edit this account in People.')
      const linked = [
        'courses WHERE teacher=?',
        'admissions WHERE student=?',
        'requests WHERE student=?',
        'roster WHERE student=?',
        'marks WHERE student=?',
        'attendance WHERE student=?',
        'work WHERE student=?',
        'invoiced WHERE student=?',
        "portal WHERE owner=? AND kind NOT IN ('profile','photo')",
      ].some((source) => one('SELECT 1 FROM ' + source, id))
      check(
        !linked,
        'This account has linked records. Suspend it under People instead.',
      )
      run(
        "DELETE FROM portal WHERE owner=? AND kind IN ('profile','photo')",
        id,
      )
      run("DELETE FROM users WHERE id=? AND role<>'Admin'", id)
    } else if (kind === 'unit') {
      if (remove) {
        check(
          ![
            'units WHERE parent=?',
            'courses WHERE programme=?',
            'blocks WHERE programme=?',
            'admissions WHERE programme=?',
            'rules WHERE programme=?',
          ].some((source) => one('SELECT 1 FROM ' + source, id)),
          'Remove dependent departments, programmes or academic records first.',
        )
        run('DELETE FROM units WHERE id=?', id)
      } else {
        check(
          title.length <= 160 && !/[\r\n]/.test(title),
          'Use a single name of up to 160 characters.',
        )
        check(
          !one(
            'SELECT 1 FROM units WHERE kind=? AND parent=? AND title=? AND id<>?',
            row.kind,
            row.parent,
            title,
            id,
          ),
          'That name already exists here.',
        )
        run('UPDATE units SET title=? WHERE id=?', title, id)
      }
    } else if (kind === 'enrollment') {
      check(remove, 'Edit the current enrollment in Programme enrollment.')
      check(
        !one(
          'SELECT 1 FROM requests WHERE student=? AND term=?',
          row.student,
          row.term,
        ) &&
          !one(
            "SELECT 1 FROM portal WHERE kind='ledger' AND owner=? AND ref=?",
            row.student,
            row.term,
          ) &&
          !one(
            'SELECT 1 FROM invoiced WHERE student=? AND term=?',
            row.student,
            row.term,
          ),
        'Enrollment has a registration or financial history.',
      )
      run(
        'DELETE FROM admissions WHERE student=? AND term=?',
        row.student,
        row.term,
      )
    } else if (kind === 'course') {
      check(remove, 'Edit course units or modules in their own pages.')
      const block = one('SELECT * FROM blocks WHERE course=?', id)
      if (block) {
        check(
          !one(
            `SELECT 1 FROM requests r JOIN admissions a USING(student,term)
          WHERE a.term=? AND a.programme=? AND a.level=? AND a.semester=? AND r.status IN ('Pending','Approved')`,
            block.term,
            block.programme,
            block.level,
            block.semester,
          ) &&
            !one(
              'SELECT 1 FROM requests, json_each(requests.choices) j WHERE j.value=?',
              id,
            ),
          'This module has registration history or a locked schedule.',
        )
      }
      check(
        ![
          'blocks WHERE unit=?',
          'roster WHERE course=?',
          'portal WHERE course=?',
          'posts WHERE course=?',
          'marks WHERE course=?',
          'attendance WHERE course=?',
          'bulletins WHERE course=?',
        ].some((source) => one('SELECT 1 FROM ' + source, id)),
        'This unit has a module, students or class records.',
      )
      run('DELETE FROM blocks WHERE course=?', id)
      run('DELETE FROM courses WHERE id=?', id)
    } else if (kind === 'post' || kind === 'bulletin') {
      if (kind === 'post')
        check(
          !one('SELECT 1 FROM work WHERE post=?', id),
          'This assignment has submissions.',
        )
      const table = kind === 'post' ? 'posts' : 'bulletins'
      if (remove) run('DELETE FROM ' + table + ' WHERE id=?', id)
      else run('UPDATE ' + table + ' SET body=? WHERE id=?', title, id)
    } else {
      const data = JSON.parse(
        one('SELECT payload FROM portal WHERE id=?', id).payload,
      )
      data.title = title
      if (kind === 'term') {
        check(
          !['admissions', 'requests', 'rules', 'invoiced', 'blocks'].some((t) =>
            one('SELECT 1 FROM ' + t + ' WHERE term=?', id),
          ) && !one('SELECT 1 FROM portal WHERE ref=?', id),
          'This semester has linked records.',
        )
        if (!remove) {
          check(
            date(b.when) && date(b.end) && b.when <= b.end,
            'Check the semester dates.',
          )
          data.when = b.when
          data.end = b.end
        }
      }
      if (kind === 'ledger') {
        check(
          !row.protected,
          'Automatic tuition and verified charges are protected.',
        )
        if (!remove) {
          const reference = clean(b.reference)
          check(
            /^\d{1,12}$/.test(b.amount) && Number(b.amount) > 0,
            'Enter a positive whole UGX amount.',
          )
          check(
            reference.length <= 100 && clean(b.method).length <= 80,
            'Shorten the reference or method.',
          )
          check(
            !reference ||
              !one(
                "SELECT 1 FROM portal WHERE kind='ledger' AND owner=? AND id<>? AND lower(json_extract(payload,'$.reference'))=lower(?)",
                row.owner,
                id,
                reference,
              ),
            'This payment reference is already recorded.',
          )
          Object.assign(data, {
            amount: Number(b.amount),
            reference,
            method: clean(b.method),
          })
        }
      }
      if (remove) {
        if (kind === 'file') run('DELETE FROM attachments WHERE id=?', id)
        run('DELETE FROM portal WHERE id=? AND kind=?', id, kind)
      } else
        run('UPDATE portal SET payload=? WHERE id=?', JSON.stringify(data), id)
    }
  }

  function manage(me, key, b, res) {
    if (me.role !== 'Admin')
      return res.status(403).json({ message: 'Administrator access required.' })
    const { operation, kind, id } = b
    try {
      if (operation === 'list') return res.json({ records: list(kind) })
      if (operation === 'preferences') {
        const name = clean(b.name),
          location = clean(b.location)
        check(
          name &&
            name.length <= 90 &&
            location &&
            location.length <= 90 &&
            typeof b.signup === 'boolean',
          'Enter an institution and location of up to 90 characters each.',
        )
        atom(() => {
          run(
            'INSERT OR REPLACE INTO preferences VALUES(1,?)',
            JSON.stringify({ name, location, signup: b.signup }),
          )
          log(me.name + ' updated general settings')
        })
        return res.json({})
      }
      check(
        ['backup', 'remove', 'edit', 'clear', 'reset'].includes(operation),
        'Choose a settings action.',
      )
      const remove = operation === 'remove'
      const protect = operation !== 'edit' || kind === 'ledger'
      if (protect)
        check(verify(me.id, b.password), 'Check your administrator password.')
      if (operation === 'clear' || operation === 'reset')
        check(
          b.confirmation === operation.toUpperCase(),
          'Type the exact confirmation word.',
        )
      // Validate before taking a snapshot so failed requests do not fill the disk.
      if (remove || (operation === 'edit' && protect)) {
        db.exec('SAVEPOINT preview')
        try {
          change(b, remove)
        } finally {
          db.exec('ROLLBACK TO preview; RELEASE preview')
        }
      }
      const file = protect ? backup() : undefined
      if (operation !== 'backup') {
        atom(() => {
          if (operation === 'reset') {
            for (const table of resetTables) db.exec('DELETE FROM ' + table)
            run("DELETE FROM users WHERE role<>'Admin'")
          } else if (operation === 'clear') {
            run('DELETE FROM events')
          } else change(b, remove)
          log(
            me.name +
              ' · ' +
              operation +
              (['edit', 'remove'].includes(operation)
                ? ' ' + kind + ' #' + id
                : ' · site maintenance'),
          )
        })
        if (operation === 'reset') {
          for (const k of sessions.keys()) if (k !== key) sessions.delete(k)
        } else if (remove && kind === 'account') {
          for (const [k, s] of sessions) if (s.id === id) sessions.delete(k)
        }
      }
      return res.json({ file })
    } catch (error) {
      if (error instanceof Invalid)
        return res.status(400).json({ message: error.message })
      console.error('Admin operation failed', error.code)
      return res.status(500).json({
        message:
          'Could not save or create the backup. Check server storage and permissions.',
      })
    }
  }
  return { site, manage }
}
