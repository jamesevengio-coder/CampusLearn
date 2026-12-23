import React, { useEffect, useState } from 'react'
import {
  Building2,
  Folders,
  History,
  Database,
  Pencil,
  Trash2,
  ArrowRight,
  Plus,
} from 'lucide-react'

export function DepartmentForm({ faculties, send }) {
  const [names, setNames] = useState('')
  const [busy, setBusy] = useState(false)
  const count = names.split('\n').filter((n) => n.trim()).length
  return (
    <form
      className="departmentBatch"
      onSubmit={async (e) => {
        e.preventDefault()
        const parent = e.currentTarget.elements.parent.value
        setBusy(true)
        if (await send('unit', { kind: 'Department', parent, body: names }))
          setNames('')
        setBusy(false)
      }}
    >
      <label>
        Faculty
        <select required name="parent" defaultValue="">
          <option value="" disabled>
            Choose faculty
          </option>
          {faculties.map((f) => (
            <option key={f.id} value={f.id}>
              {f.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Department names · one per line
        <textarea
          name="body"
          rows={3}
          required
          placeholder={'Computer Science\nInformation Technology\nData Science'}
          value={names}
          onChange={(e) => setNames(e.target.value)}
        />
      </label>
      <button disabled={busy || !faculties.length || !count}>
        <Plus size={17} />
        {count > 1 ? 'Add ' + count + ' departments' : 'Add department'}
      </button>
    </form>
  )
}

const tabs = [
  ['General', Building2],
  ['Records', Folders],
  ['History', History],
  ['Backup & reset', Database],
]
const types = {
  unit: 'Faculties, departments & programmes',
  account: 'Student & lecturer accounts',
  enrollment: 'Programme enrollments',
  term: 'Semesters',
  course: 'Course units & modules',
  ledger: 'Financial entries',
  notice: 'Announcements',
  bulletin: 'Class notices',
  file: 'Uploaded materials',
  post: 'Assignments & posts',
  slot: 'Classes & exams',
}
const actions = {
  remove: 'Remove record',
  edit: 'Save changes',
  backup: 'Create backup',
  clear: 'Clear history',
  reset: 'Reset site',
}
const hints = {
  account:
    'Only unused accounts can be removed. The profile and photo will also be deleted. Suspend linked accounts in People.',
  enrollment:
    'Only enrollments without registration or financial history can be removed. Student identifiers stay on the profile.',
  course:
    'Only unused units and unlocked modules without class or registration records can be removed.',
  ledger:
    'Corrections affect balances and permit eligibility. Automatic tuition and verified charges are protected.',
  term: 'Only unused semesters can be changed. Removing the current semester makes the previous one active.',
  slot: 'Edit the venue here. To reschedule, remove the entry and create a new one in the timetable or examinations.',
  file: 'Removing a material also deletes its attachment.',
  history:
    'Review all activity. Removing a log entry leaves the underlying record unchanged. Cleanup actions create a new event.',
}
async function request(values) {
  const res = await fetch('/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CampusLearn-Origin': location.origin,
    },
    body: JSON.stringify({ action: 'settings', ...values }),
  })
  const result = await res.json()
  if (!res.ok) throw new Error(result.message)
  return result
}
function General({ site, go, dark, setDark, save, busy }) {
  return (
    <>
      <article>
        <h3>Institution</h3>
        <form
          key={JSON.stringify(site)}
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            save({
              operation: 'preferences',
              name: form.get('name'),
              location: form.get('location'),
              signup: form.has('signup'),
            })
          }}
        >
          <div className="grid">
            <label>
              Institution name
              <input
                name="name"
                required
                maxLength={90}
                defaultValue={site.name}
              />
            </label>
            <label>
              Campus location
              <input
                name="location"
                required
                maxLength={90}
                defaultValue={site.location}
              />
            </label>
          </div>
          <label className="checkLine">
            <input type="checkbox" name="signup" defaultChecked={site.signup} />
            Allow students to create their own accounts
          </label>
          <p>
            When disabled, an administrator can still add students under People.
          </p>
          <button disabled={busy}>Save settings</button>
        </form>
      </article>
      <article>
        <h3>Appearance</h3>
        <label className="checkLine">
          <input
            type="checkbox"
            checked={dark}
            onChange={(e) => setDark(e.target.checked)}
          />
          Use dark mode on this device
        </label>
      </article>
      <article>
        <h3>Manage CampusLearn</h3>
        <div className="settingsLinks">
          {[
            'People',
            'Student records',
            'Academics',
            'Programme enrollment',
            'Course units',
            'Modules',
            'Fee & grade policy',
            'Reports',
          ].map((name) => (
            <button
              className="link"
              key={name}
              onClick={() =>
                go(
                  name === 'Course units'
                    ? 'Courses'
                    : name === 'Programme enrollment'
                      ? 'Enrollments'
                      : name,
                )
              }
            >
              {name}
              <ArrowRight size={16} />
            </button>
          ))}
        </div>
      </article>
    </>
  )
}
function description(r) {
  return [
    r.detail,
    r.entry && r.entry + ' · UGX ' + Number(r.amount).toLocaleString('en-US'),
    r.reference,
    r.method,
    r.filename,
    r.category,
    r.when && r.when + ' – ' + r.end,
    r.at && new Date(r.at).toLocaleString(),
  ]
    .filter(Boolean)
    .join(' · ')
}
function Records({ kind, setKind, choose, history, go, data }) {
  const [rows, setRows] = useState(null),
    [error, setError] = useState(''),
    [q, setQ] = useState(''),
    [limit, setLimit] = useState(25)
  useEffect(() => {
    let active = true
    request({ operation: 'list', kind })
      .then((result) => {
        if (active) setRows(result.records)
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [kind, data])
  const matches = (rows || []).filter((r) =>
    (r.title + ' ' + description(r)).toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <article>
      <div className="settingLine">
        <h3>{history ? 'Activity history' : 'Manage records'}</h3>
        {history && (
          <button
            className="dangerButton"
            disabled={!rows?.length}
            onClick={() => choose('clear')}
          >
            Clear history
          </button>
        )}
      </div>
      <div className="grid">
        {!history && (
          <label>
            Record type
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {Object.entries(types).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Search
          <input
            type="search"
            placeholder="Search these records"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setLimit(25)
            }}
          />
        </label>
      </div>
      {hints[kind] && <p className="settingsHint">{hints[kind]}</p>}
      {error ? (
        <p role="alert">{error}</p>
      ) : !rows ? (
        <p>Loading…</p>
      ) : (
        <p className="settingsHint">
          {matches.length} matching{' '}
          {matches.length === 1 ? 'record' : 'records'}
        </p>
      )}
      {matches.slice(0, limit).map((r) => (
        <div className="record settingLine" key={r.id}>
          <div>
            <b>{r.title}</b>
            <p>{description(r)}</p>
          </div>
          {r.protected ? (
            <b>Protected charge</b>
          ) : (
            <div className="settingButtons">
              {kind === 'account' && (
                <button className="link" onClick={() => go('People')}>
                  Manage in People
                </button>
              )}
              {kind === 'enrollment' && (
                <button className="link" onClick={() => go('Enrollments')}>
                  Programme enrollment
                </button>
              )}
              {kind === 'course' && (
                <button
                  className="link"
                  onClick={() =>
                    go(
                      data.courses.find((c) => c.id === r.id)?.block
                        ? 'Modules'
                        : 'Courses',
                    )
                  }
                >
                  Manage
                </button>
              )}
              {!['history', 'course', 'account', 'enrollment'].includes(
                kind,
              ) && (
                <button className="link" onClick={() => choose('edit', r)}>
                  <Pencil size={15} />
                  Edit
                </button>
              )}
              <button
                className="removeLink"
                onClick={() => choose('remove', r)}
              >
                <Trash2 size={15} />
                Remove
              </button>
            </div>
          )}
        </div>
      ))}
      {matches.length > limit && (
        <button onClick={() => setLimit(limit + 25)}>Show more</button>
      )}
    </article>
  )
}
function Maintenance({ choose, data }) {
  return (
    <>
      <article>
        <h3>Database backup</h3>
        <p>
          Save a private SQLite copy in the backup-campuslearn folder beside the
          server database. It includes accounts, password hashes, uploaded files
          and student data. Keep copies private and monitor disk space.
        </p>
        <button onClick={() => choose('backup')}>Create backup</button>
        <details>
          <summary>How to restore a backup</summary>
          <p>
            Stop CampusLearn. Keep a separate copy of the current database and
            any companion files. With the server stopped, move those files out
            of the way. Copy the selected backup to the configured database path
            (normally campus.db), then restart the server. Verify your records
            before continuing.
          </p>
        </details>
      </article>
      <article className="resetPanel">
        <h3>Format CampusLearn</h3>
        <p>
          Reset this database to start a new test. Keep administrator accounts
          and site preferences. Remove all other accounts, academic and
          financial records, files and activity. Sign out all other sessions.
        </p>
        <p>
          <b>
            {data.users.filter((u) => u.role !== 'Admin').length} non-admin
            accounts · {data.units.length} academic entries ·{' '}
            {data.courses.length} units and modules
          </b>
        </p>
        <button className="dangerButton" onClick={() => choose('reset')}>
          Review reset
        </button>
      </article>
    </>
  )
}
function ConfirmAction({ choice, kind, cancel, save, busy }) {
  const { operation, row } = choice
  const edit = operation === 'edit'
  const bulk = ['clear', 'reset'].includes(operation)
  const protectedAction = !edit || kind === 'ledger'
  return (
    <article>
      <h3>{edit ? 'Edit record' : actions[operation]}</h3>
      {row && (
        <div className="record">
          <b>{row.title}</b>
          <p>{description(row)}</p>
        </div>
      )}
      {operation === 'reset' && (
        <p>
          <b>
            All student and lecturer accounts, records, files and history will
            be deleted.
          </b>{' '}
          Only administrator accounts and site preferences remain. Other
          sessions will end.
        </p>
      )}
      {operation === 'clear' && (
        <p>
          This removes all previous activity entries, including those hidden by
          search. A new event records this cleanup. Other records stay in place.
        </p>
      )}
      {row && hints[kind] && <p>{hints[kind]}</p>}
      {operation === 'remove' && (
        <p>Remove this entry permanently from the active database?</p>
      )}
      {protectedAction && (
        <p>
          {operation === 'backup'
            ? 'This stores a complete server-side copy.'
            : 'CampusLearn will create a private server backup before changing the data.'}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const form = e.currentTarget
          const values = Object.fromEntries(new FormData(form))
          if (form.elements.password) form.elements.password.value = ''
          save({
            ...values,
            operation,
            kind,
            id: row?.id,
            version: row?.version,
          })
        }}
      >
        {edit && (
          <>
            <label>
              {kind === 'slot'
                ? 'Venue'
                : kind === 'ledger'
                  ? 'Description'
                  : 'Name or text'}
              <textarea
                name="title"
                rows={2}
                required
                maxLength={kind === 'unit' ? 160 : 4000}
                defaultValue={row.title}
              />
            </label>
            {kind === 'term' && (
              <div className="grid">
                <label>
                  Start date
                  <input
                    name="when"
                    type="date"
                    required
                    defaultValue={row.when}
                  />
                </label>
                <label>
                  End date
                  <input
                    name="end"
                    type="date"
                    required
                    defaultValue={row.end}
                  />
                </label>
              </div>
            )}
            {kind === 'ledger' && (
              <div className="grid">
                <label>
                  Amount (UGX)
                  <input
                    name="amount"
                    required
                    type="number"
                    min="1"
                    max="999999999999"
                    defaultValue={row.amount}
                  />
                </label>
                <label>
                  Reference
                  <input
                    name="reference"
                    maxLength={100}
                    defaultValue={row.reference}
                  />
                </label>
                <label>
                  Method
                  <input
                    name="method"
                    maxLength={80}
                    defaultValue={row.method}
                  />
                </label>
              </div>
            )}
          </>
        )}
        {protectedAction && (
          <label>
            Administrator password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
        )}
        {bulk && (
          <label>
            Type {operation.toUpperCase()} to confirm
            <input
              name="confirmation"
              autoComplete="off"
              required
              pattern={operation.toUpperCase()}
            />
          </label>
        )}
        <div className="settingButtons">
          <button
            type="button"
            disabled={busy}
            onClick={cancel}
            className="link"
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className={bulk || operation === 'remove' ? 'dangerButton' : ''}
          >
            {busy ? 'Saving…' : actions[operation]}
          </button>
        </div>
      </form>
    </article>
  )
}
export function AdminSettings({ data, load, go, dark, setDark }) {
  const [tab, setTab] = useState('General'),
    [type, setType] = useState('unit')
  const [choice, setChoice] = useState(null),
    [busy, setBusy] = useState(false)
  const [error, setError] = useState(''),
    [message, setMessage] = useState('')
  const kind = tab === 'History' ? 'history' : type
  function choose(operation, row) {
    setError('')
    setMessage('')
    setChoice(operation ? { operation, row } : null)
    window.scrollTo(0, 0)
  }
  async function save(values) {
    if (busy) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await request(values)
      await load()
      setChoice(null)
      setMessage(
        (values.operation === 'backup' ? 'Backup created.' : 'Changes saved.') +
          (result.file ? ' Server backup saved to ' + result.file : ''),
      )
    } catch (e) {
      setError(e.message || 'Refresh and check your changes.')
    } finally {
      setBusy(false)
      window.scrollTo(0, 0)
    }
  }
  return (
    <div className="adminSettings">
      <div className="settingsTabs">
        {tabs.map(([name, Icon]) => (
          <button
            key={name}
            disabled={busy}
            aria-pressed={tab === name}
            onClick={() => {
              choose()
              setTab(name)
            }}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {message && (
        <p className="settingsSuccess" role="status">
          {message}
        </p>
      )}
      {choice ? (
        <ConfirmAction
          {...{ choice, kind, save, busy }}
          cancel={() => choose()}
        />
      ) : tab === 'General' ? (
        <General site={data.site} {...{ go, dark, setDark, save, busy }} />
      ) : tab === 'Backup & reset' ? (
        <Maintenance {...{ choose, data }} />
      ) : (
        <Records
          key={kind}
          {...{ kind, choose, go, data }}
          history={tab === 'History'}
          setKind={(v) => {
            setMessage('')
            setType(v)
          }}
        />
      )}
    </div>
  )
}
