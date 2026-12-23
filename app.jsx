import { AdminSettings, DepartmentForm } from './AdminSettings.jsx'
import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Wallet,
  CalendarDays,
  Clock,
  Briefcase,
  Vote,
  Star,
  Megaphone,
  GraduationCap,
  BookOpen,
  Users,
  LayoutGrid,
  LogOut,
  ArrowRight,
  Library,
  NotebookPen,
  PanelLeft,
  Moon,
  Sun,
  Plus,
  Layers,
  UserRound,
  ClipboardList,
  Search,
  ArrowUpRight,
  Activity,
  Settings,
  Building2,
  RefreshCw,
} from 'lucide-react'
function Brand() {
  return (
    <strong>
      <GraduationCap size={32} />
      CampusLearn
    </strong>
  )
}
function Landing({ me, setup, site }) {
  const url = me ? '/' + me.role.toLowerCase() + '/dashboard' : '/login'
  return (
    <div className="landing">
      <div className="mast">
        <Brand />
        {!me && !setup && site.signup && (
          <a href="/register">Register as a student</a>
        )}
        <a className="cta" href={url}>
          {me ? 'My dashboard' : setup ? 'Set up CampusLearn' : 'Sign in'}{' '}
          <ArrowRight size={17} />
        </a>
      </div>
      <div className="hero">
        <div>
          <small>
            {site.name} · {site.location}
          </small>
          <h1>
            Your campus.
            <br />
            <em>One classroom.</em>
          </h1>
          <p>
            Find your courses, share learning materials and follow your progress
            from assignment to final grade.
          </p>
          <a
            className="cta"
            href={me || setup || !site.signup ? url : '/register'}
          >
            {me
              ? 'Continue to dashboard'
              : setup
                ? 'Create administrator'
                : site.signup
                  ? 'Create student account'
                  : 'Sign in'}{' '}
            <ArrowRight size={18} />
          </a>
          {!me && !setup && site.signup && (
            <p className="staff">
              Lecturers and administrators can <a href="/login">sign in here</a>
              .
            </p>
          )}
        </div>
        <div className="campusArt" aria-hidden="true">
          <div className="sunDisc" />
          <div className="hall">
            <Building2 size={176} strokeWidth={1.2} />
          </div>
          <div className="badge">
            <GraduationCap size={62} />
          </div>
          <div className="book">
            <BookOpen size={52} />
          </div>
        </div>
      </div>
      <div className="roles">
        {[
          [
            BookOpen,
            'Students',
            'Enroll, submit your work and see your marks.',
          ],
          [
            GraduationCap,
            'Lecturers',
            'Publish assignments and grade your classes.',
          ],
          [
            Building2,
            'Administrators',
            'Manage accounts, programmes and enrollments.',
          ],
        ].map(([Icon, title, detail]) => (
          <div key={title}>
            <Icon />
            <h3>{title}</h3>
            <p>{detail}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
function Workspace({
  page,
  me,
  courses,
  tasks,
  go,
  course,
  student,
  search,
  match,
}) {
  const mine = courses.filter((x) => !student || x.joined)
  const materials = mine.flatMap((x) =>
    x.posts
      .filter((p) => p.kind === 'Material')
      .map((p) => ({ ...p, title: x.title })),
  )
  const roster = mine.flatMap((x) =>
    (x.learners || []).map((u) => ({ ...u, course: x.id, title: x.title })),
  )
  const grades = tasks.flatMap((t) =>
    t.work.map((w) => ({
      ...w,
      title: t.title,
      course: t.course,
      question: t.body,
    })),
  )
  const pending = student
    ? tasks.filter((t) => !t.work.length)
    : grades.filter((w) => w.grade === null)
  const summary = student
    ? [
        [mine.length, 'My courses', 'Courses'],
        [pending.length, 'To submit', 'Assignments'],
        [grades.filter((g) => g.grade !== null).length, 'Graded', 'My results'],
      ]
    : [
        [mine.length, 'Teaching', 'Courses'],
        [new Set(roster.map((r) => r.id)).size, 'Students', 'My students'],
        [pending.length, 'To grade', 'Grading'],
      ]
  const workItem = (v, i) => (
    <div key={i} className="item">
      <div>
        <b>{v.title}</b>
        <p>
          {v.name && !student ? v.name + ' · ' : ''}
          {v.question || v.body}
        </p>
        {v.grade !== undefined && (
          <b>{v.grade === null ? 'Awaiting grade' : v.grade + '/100'}</b>
        )}
      </div>
      <button className="link" onClick={() => go('Courses', v.course)}>
        Open unit →
      </button>
    </div>
  )
  if (page === 'Overview')
    return (
      <>
        <div className="focusPanel">
          <div>
            <small>{student ? 'My learning' : 'Teaching workspace'}</small>
            <h3>{student ? 'Your study plan' : 'Your classes'}</h3>
            <button onClick={() => go(student ? 'Catalogue' : 'Grading')}>
              {student ? 'Explore courses' : 'Review submissions'}{' '}
              <ArrowRight size={16} />
            </button>
          </div>
          <div>
            {summary.map(([n, label, dest]) => (
              <button key={label} onClick={() => go(dest)}>
                <b>{n}</b>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="panels">
          <article>
            <h3>{student ? 'Continue learning' : 'Assigned courses'}</h3>
            {mine.map(course)}
            {!mine.length && (
              <p>
                {student
                  ? 'Explore the catalogue to enroll in your first course.'
                  : 'Ask an administrator to assign your courses.'}
              </p>
            )}
          </article>
          <article>
            <h3>{student ? 'To submit' : 'Needs grading'}</h3>
            {pending.slice(0, 4).map(workItem)}
            {!pending.length && (
              <p>
                {student
                  ? 'No outstanding assignments.'
                  : 'No submissions waiting for a grade.'}
              </p>
            )}
          </article>
        </div>
      </>
    )
  if (page === 'Profile')
    return (
      <article>
        <h3>{me.name}</h3>
        {me.email} · {me.role}
      </article>
    )
  const rows = {
    'My results': grades,
    Grading: [...grades].sort(
      (a, b) => Number(a.grade !== null) - Number(b.grade !== null),
    ),
    Materials: materials,
    'My students': roster,
    Catalogue: courses.filter((x) => !x.joined),
  }[page]
  if (!rows) return null
  const filtered = rows.filter((x) =>
    match(x.name, x.title, x.body, x.question),
  )
  return (
    <article>
      {search}
      {!filtered.length && (
        <p>
          {rows.length
            ? 'No matches.'
            : {
                'My results': 'Submit an assignment to track its grade here.',
                Grading: 'No submissions yet.',
                Materials: 'No notes published in your courses yet.',
                'My students': 'No students enrolled yet.',
                Catalogue: 'No additional courses available.',
              }[page]}
        </p>
      )}
      {filtered.map((v, i) =>
        page === 'Catalogue' ? (
          course(v)
        ) : page === 'My students' ? (
          <div className="item" key={i}>
            <div>
              <b>{v.name}</b>
              <p>{v.title}</p>
            </div>
            <button className="link" onClick={() => go('Courses', v.course)}>
              Open unit
            </button>
          </div>
        ) : (
          workItem(v, i)
        ),
      )}
    </article>
  )
}

function statement(ledger, termId) {
  const included = ledger
    .filter((x) => !termId || x.ref === termId)
    .sort((a, b) => a.id - b.id)
  const change = (x) => (x.entry === 'Charge' ? x.amount : -x.amount)
  const opening = ledger.reduce(
    (n, x) => n + (termId && x.ref < termId ? change(x) : 0),
    0,
  )
  let closing = opening,
    charges = 0,
    payments = 0
  const entries = included
    .map((x) => {
      closing += change(x)
      if (x.entry === 'Charge') charges += x.amount
      else payments += x.amount
      return { ...x, balance: closing }
    })
    .reverse()
  const due = opening + charges
  return {
    entries,
    opening,
    closing,
    charges,
    payments,
    percent:
      due > 0 ? (closing > 0 ? Math.floor((100 * payments) / due) : 100) : null,
  }
}
function Portal({ data, page, go, send, E }) {
  const { portal: r = [], me, courses, users } = data,
    student = me.role === 'Student',
    admin = me.role === 'Admin'
  const students = users.filter((x) => x.role === 'Student')
  const [selected, pick] = useState(0)
  const [receipt, showReceipt] = useState(null)
  const who = student ? me.id : selected || students[0]?.id
  const of = (k) => r.filter((x) => x.kind === k),
    mine = (k) => of(k).filter((x) => x.owner === who)
  const [period, setPeriod] = useState(null)
  const history = data.history.filter((x) => x.student === who),
    latest = history[0],
    first = history.at(-1)
  const admission = data.admissions.find((x) => x.student === who) || latest
  const published = latestUnits(
    data.academic.grades.filter(
      (g) => g.student === who && g.state === 'Released',
    ),
  )
  const profile = {
      ...mine('profile')[0],
      ...(published.length
        ? {
            cgpa: creditAverage(published),
            completed: published.filter((g) => g.passed).length,
          }
        : {}),
      ...(admission
        ? {
            programme: admission.title,
            year: admission.level,
            semester: admission.semester,
          }
        : {}),
    },
    term = of('term')[0],
    photo = mine('photo')[0]?.photo
  const entryYear =
    profile.entryYear ||
    first?.intake?.match(/\b(?:19|20)\d{2}\b/)?.[0] ||
    first?.starts?.slice(0, 4)
  const course = (id) => courses.find((x) => x.id === id)?.title || 'Course'
  const name = (id) =>
    id === me.id ? me.name : users.find((x) => x.id === id)?.name || 'Student'
  const day = 86400000,
    start = Date.parse(term?.when),
    days = (Date.parse(term?.end) - start) / day + 1
  const elapsed = Math.floor((Date.now() + 10800000 - start) / day)
  const done = Math.max(0, Math.min(elapsed, days))
  const status = !term
    ? 'Semester not set'
    : elapsed < 0
      ? 'Upcoming'
      : elapsed >= days
        ? 'Off-semester'
        : 'In session'
  const req = data.requests.find((x) => x.student === who)
  const money = (n) => 'UGX ' + n.toLocaleString('en-UG')
  const ledger = mine('ledger'),
    sum = (k, rs) =>
      rs.filter((x) => x.entry === k).reduce((n, x) => n + x.amount, 0)
  const current = ledger.filter((x) => x.ref === term?.id),
    billed = sum('Charge', current),
    paid = sum('Payment', current)
  const coverage = statement(ledger, term?.id).percent
  const stamp = (t) => new Date(t).toLocaleDateString('en-GB')
  const field = (key, label, type = 'text', opts = {}) => (
    <label key={key}>
      {label}
      <input type={type} required name={key} {...opts} />
    </label>
  )
  const notes = (label = 'Details') => (
    <label>
      {label}
      <textarea name="title" required maxLength="4000" />
    </label>
  )
  const selectCourse = (
    <label>
      Course
      <select name="course" required>
        <option value="">Choose course</option>
        {courses
          .filter((x) => !student || x.joined)
          .map((x) => (
            <option value={x.id} key={x.id}>
              {x.title}
            </option>
          ))}
      </select>
    </label>
  )
  const selector = admin && (
    <label>
      Student
      <select
        value={who || ''}
        onChange={(e) => {
          setPeriod(null)
          pick(+e.target.value)
        }}
      >
        {students.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} · {x.email}
          </option>
        ))}
      </select>
    </label>
  )
  const form = (type, children, label, extra = {}) => (
    <form
      className="portalForm"
      key={type + '-' + who + '-' + (extra.ref || 0)}
      onSubmit={async (e) => {
        e.preventDefault()
        const node = e.currentTarget
        if (node.dataset.sending) return
        const v = Object.fromEntries(new FormData(node))
        if (v.upload) {
          const f = v.upload
          delete v.upload
          if (f.size > 12582912) return E('Maximum upload size is 12 MB.')
          try {
            if (type === 'photo') {
              const img = await createImageBitmap(f),
                cv = document.createElement('canvas')
              cv.width = cv.height = 360
              const w = Math.min(img.width, img.height)
              cv.getContext('2d').drawImage(
                img,
                (img.width - w) / 2,
                (img.height - w) / 2,
                w,
                w,
                0,
                0,
                360,
                360,
              )
              img.close()
              v.photo = cv.toDataURL('image/jpeg', 0.86)
            } else {
              v.filename = f.name
              v.content = await new Promise((ok, bad) => {
                const fr = new FileReader()
                fr.onload = () => ok(fr.result.split(',')[1])
                fr.onerror = bad
                fr.readAsDataURL(f)
              })
            }
          } catch {
            return E('The file could not be read.')
          }
        }
        node.dataset.sending = '1'
        const btn = node.querySelector('button')
        btn.disabled = true
        try {
          await send('portal', { type, ...v, ...extra }, node)
          if (type === 'ledger') setPeriod(null)
        } finally {
          delete node.dataset.sending
          btn.disabled = false
        }
      }}
    >
      {children}
      <button>{label}</button>
    </form>
  )
  const empty = (arr, msg = 'Nothing recorded yet.') =>
    arr.length === 0 ? <p>{msg}</p> : arr
  const list = (arr, display) =>
    empty(
      arr.map((x) => (
        <div className="record" key={x.id}>
          {display(x)}
        </div>
      )),
    )
  const avatar = photo ? (
    <img className="portrait" src={photo} alt="Student" />
  ) : (
    <div className="portrait">
      {me.name
        .split(' ')
        .map((x) => x[0])
        .slice(0, 2)
        .join('')}
    </div>
  )
  const tile = (Icon, label, value, link, sub) => (
    <button className="tile" onClick={() => go(link)}>
      <i>
        <Icon />
      </i>
      <div>
        {label}
        <b>{value}</b>
        {sub}
      </div>
    </button>
  )
  const announcements = list(of('notice'), (x) => (
    <>
      <small>{stamp(x.at)}</small>
      <p>{x.title}</p>
    </>
  ))
  const quizGrades = mine('answer').map((x) => (
    <p key={x.id}>
      {course(x.course)} · {r.find((q) => q.id === x.ref)?.title} ·{' '}
      <b>{x.score}/100</b>
    </p>
  ))
  if (student && page === 'Overview') {
    const work = courses
      .flatMap((x) => x.posts)
      .filter((x) => x.kind === 'Assignment')
    const graded = work.filter((x) => x.work[0]?.grade != null).length
    return (
      <div className="studentHome">
        <div className="split">
          <div className="identity">
            <GraduationCap className="watermark" />
            <span>{status}</span>
            {avatar}
            <small>STUDENT PROFILE</small>
            <h2>{me.name}</h2>
            <b>{profile.programme || 'Programme pending'}</b>
            <p>
              {profile.campus || 'Campus pending'} · {me.email} {profile.phone}
            </p>
            <button onClick={() => go('Timeline')}>
              View timeline <ArrowRight size={16} />
            </button>
          </div>
          <div className="tiles">
            <div className="ids">
              {[
                ['Student number', profile.access],
                ['Registration no.', profile.registration],
                ['Current year', profile.year],
                ['Semester', profile.semester],
              ].map(([k, v]) => (
                <div key={k}>
                  {k}
                  <b>{v || '—'}</b>
                </div>
              ))}
            </div>
            {tile(
              GraduationCap,
              'Cumulative CGPA',
              profile.cgpa || '—',
              'My results',
            )}
            {tile(
              Wallet,
              'Tuition paid',
              coverage == null ? '—' : coverage + '%',
              'Financial statement',
              coverage != null ? <progress max={100} value={coverage} /> : null,
            )}
            {tile(
              CalendarDays,
              'Semester progress',
              term ? Math.round((100 * done) / days) + '%' : '—',
              'My timetable',
              term && done + ' / ' + days + ' days',
            )}
            {tile(
              Clock,
              'Weeks elapsed',
              term ? Math.floor(done / 7) + ' / ' + Math.ceil(days / 7) : '—',
              'Timeline',
            )}
          </div>
        </div>
        <div className="trio">
          {tile(
            CalendarDays,
            'Semester standing',
            term?.title || 'Not set',
            'Registration',
            req?.status || 'Not registered',
          )}
          {tile(
            BookOpen,
            'Academic journey',
            +profile.total
              ? Math.round((100 * profile.completed) / profile.total) + '%'
              : '—',
            'Courses',
            +profile.total
              ? profile.completed + ' / ' + profile.total + ' courses completed'
              : courses.filter((x) => x.joined).length + ' enrolled',
          )}
          {tile(
            ClipboardList,
            'Results access',
            graded + ' / ' + work.length,
            'My results',
            'Assignments graded',
          )}
        </div>
        <article>
          <h3>Announcements</h3>
          {announcements}
        </article>
      </div>
    )
  }
  const personal = {
    firstName: 'First name',
    surname: 'Surname',
    otherNames: 'Other names',
    gender: 'Gender',
    dob: 'Date of birth',
    nationality: 'Nationality',
    phone: 'Phone',
    emergency: 'Emergency contact',
    address: 'Address',
  }
  const details = (title, items) => (
    <article>
      <h3>{title}</h3>
      <dl className="facts">
        {Object.entries(items).map(([key, v]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{v || '—'}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
  const identity = (
    <div className="recordBanner">
      {student && avatar}
      <div>
        <small>
          {status} · {req?.status || 'Registration pending'}
        </small>
        <h2>{name(who)}</h2>
        <b>{profile.programme || 'No programme assigned'}</b>
        <p>
          {profile.access} ·{' '}
          {profile.registration || 'Registration number pending'}
        </p>
      </div>
    </div>
  )
  const academics = {
    'Student number': profile.access,
    'Registration number': profile.registration,
    'Year of entry': entryYear,
    Programme: profile.programme,
    'Study mode': profile.studyMode,
    Intake: latest?.intake,
    Department: latest?.department,
    Faculty: latest?.faculty,
  }
  const overview = (
    <>
      {identity}
      <div className="recordStats">
        {[
          ['Study year', profile.year],
          ['Semester', profile.semester],
          ['Campus', profile.campus],
          ['Faculty', latest?.faculty],
        ].map(([k, v]) => (
          <div key={k}>
            {k}
            <b>{v || '—'}</b>
          </div>
        ))}
      </div>
      <div className="recordGrid">
        {details('Basic information', {
          'Full name': name(who),
          'First name': profile.firstName,
          Surname: profile.surname,
          'Other names': profile.otherNames,
          Gender: profile.gender,
          'Date of birth': profile.dob,
          Nationality: profile.nationality,
        })}
        {details('Academic information', academics)}
        {details('Contact information', {
          Email: student ? me.email : students.find((x) => x.id === who)?.email,
          Phone: profile.phone,
          'Emergency contact': profile.emergency,
          Address: profile.address,
        })}
      </div>
    </>
  )
  const inputs = (fields) =>
    Object.entries(fields).map(([k, label]) =>
      field(k, label, k === 'dob' ? 'date' : 'text', {
        defaultValue: profile[k] || '',
        required: false,
        maxLength: 160,
      }),
    )
  if (student && page === 'Profile')
    return (
      <>
        {overview}
        <article>
          <h3>Update personal information</h3>
          {form('personal', inputs(personal), 'Save my details')}
          {form(
            'photo',
            field('upload', 'Update photo', 'file', { accept: 'image/*' }),
            'Save photo',
          )}
        </article>
      </>
    )
  if (page === 'Timeline')
    return (
      <article>
        <h3>My timeline</h3>
        {list(
          r.filter((x) => !['photo', 'profile', 'vote'].includes(x.kind)),
          (x) => (
            <>
              <small>
                {stamp(x.at)} · {x.kind}
              </small>
              <p>
                {x.title || x.status || course(x.course)} {x.when} {x.status}
              </p>
            </>
          ),
        )}
      </article>
    )
  if (page === 'Student records')
    return (
      <>
        <article>
          <h3>Current semester</h3>
          {term && (
            <p>
              {term.title} · {term.when} to {term.end}
            </p>
          )}
          {form(
            'term',
            <>
              {field('title', 'Semester name')}
              {field('when', 'Start', 'date')}
              {field('end', 'End', 'date')}
            </>,
            'Start new semester',
          )}
        </article>
        <article>
          <h3>Student directory</h3>
          {selector}
        </article>
        {who && (
          <>
            {overview}
            <article>
              <h3>Complete or correct the record</h3>
              <p>
                Account and programme details update automatically. Leave
                generated identifiers unchanged unless you have official
                replacements.
              </p>
              {form(
                'profile',
                inputs({
                  access: 'Student number',
                  registration: 'Registration number',
                  campus: 'Campus',
                  studyMode: 'Study mode',
                  sponsor: 'Sponsorship',
                  entryYear: 'Year of entry override',
                  cgpa: 'Previous CGPA (before releases)',
                  completed: 'Previous completions',
                  total: 'Programme courses',
                }),
                'Save record',
                { target: who },
              )}
            </article>
          </>
        )}
        <article>
          <h3>Programme enrollment history</h3>
          {list(
            history.map((x) => ({ ...x, id: x.term })),
            (x) => (
              <p>
                {x.termTitle} · {x.title} · Year {x.level} · Semester{' '}
                {x.semester} · {x.status || 'Not registered'}
              </p>
            ),
          )}
        </article>
      </>
    )
  if (page === 'Internship') {
    const k = page === 'Registration' ? 'registerTerm' : 'placement'
    return (
      <article>
        <h3>{term?.title || 'Awaiting semester setup'}</h3>
        {student &&
          term &&
          !mine(k).some((x) => x.ref === term.id && x.status !== 'Returned') &&
          form(
            k,
            notes(
              k === 'placement'
                ? 'Organisation, supervisor and dates'
                : 'Programme, year and courses requested',
            ),
            'Submit request',
          )}
        {list(of(k), (x) => (
          <>
            <b>
              {admin ? name(x.owner) + ' · ' : ''}
              {r.find((y) => y.id === x.ref)?.title} · {x.status}
            </b>
            <p>{x.title}</p>
            {x.note && <p>{x.note}</p>}
            {admin &&
              x.status === 'Pending' &&
              form(
                'decision',
                <>
                  <select name="status">
                    <option>Approved</option>
                    <option>Returned</option>
                  </select>
                  {field('note', 'Feedback', 'text', { required: false })}
                </>,
                'Save decision',
                { ref: x.id },
              )}
          </>
        ))}
      </article>
    )
  }
  if (page === 'Reports') {
    const download = (title, table) => {
      const csv = table
        .map((row) =>
          row
            .map((cell) => {
              let v = String(cell ?? '')
              if (/^\s*[=+@-]/.test(v)) v = "'" + v
              return '"' + v.replaceAll('"', '""') + '"'
            })
            .join(','),
        )
        .join('\r\n')
      const url = URL.createObjectURL(
        new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }),
      )
      const a = document.createElement('a')
      a.href = url
      a.download = title + '.csv'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    }
    const tables = [
      [
        'Student records',
        [
          [
            'Student',
            'Email',
            'Student number',
            'Registration',
            'Programme',
            'CGPA',
            'Completed',
            'Total',
          ],
          ...students.map((u) => {
            const x = of('profile').find((q) => q.owner === u.id) || {}
            return [
              u.name,
              u.email,
              x.access,
              x.registration,
              data.history.find((a) => a.student === u.id)?.title ||
                x.programme,
              data.academic.grades.some(
                (g) => g.student === u.id && g.state === 'Released',
              )
                ? creditAverage(
                    latestUnits(
                      data.academic.grades.filter(
                        (g) => g.student === u.id && g.state === 'Released',
                      ),
                    ),
                  )
                : x.cgpa,
              data.academic.grades.some(
                (g) => g.student === u.id && g.state === 'Released',
              )
                ? latestUnits(
                    data.academic.grades.filter(
                      (g) => g.student === u.id && g.state === 'Released',
                    ),
                  ).filter((g) => g.passed).length
                : x.completed,
              x.total,
            ]
          }),
        ],
      ],
      [
        'Course enrollment',
        [
          ['Course', 'Student', 'Email'],
          ...data.roster.map((x) => [
            course(x.course),
            name(x.student),
            users.find((u) => u.id === x.student)?.email,
          ]),
        ],
      ],
      [
        'Financial entries',
        [
          [
            'ID',
            'Date',
            'Student',
            'Semester',
            'Type',
            'Reference',
            'Description',
            'Method',
            'UGX',
          ],
          ...of('ledger').map((x) => [
            x.id,
            stamp(x.at),
            name(x.owner),
            r.find((y) => y.id === x.ref)?.title,
            x.entry,
            x.reference || '#' + x.id,
            x.title,
            x.method || '',
            x.amount,
          ]),
        ],
      ],
      [
        'Assignment grades',
        [
          ['Course', 'Assignment', 'Student', 'Grade'],
          ...courses.flatMap((c) =>
            c.posts.flatMap((p) =>
              p.work.map((w) => [c.title, p.body, w.name, w.grade]),
            ),
          ),
        ],
      ],
    ]
    return (
      <article>
        <h3>Export CSV</h3>
        {tables.map(([title, table]) => (
          <div key={title} className="item">
            <div>
              {title} · {table.length - 1} records
            </div>
            <button onClick={() => download(title, table)}>Download</button>
          </div>
        ))}
      </article>
    )
  }
  if (page === 'Financial statement' && receipt)
    return (
      <article>
        <small>{data.site.name} · CampusLearn</small>
        <h3>Payment receipt #{receipt.id}</h3>
        <p>
          {name(who)} · {profile.registration || profile.access}
        </p>
        <p>
          {stamp(receipt.at)} · {receipt.title} ·{' '}
          {receipt.reference || '#' + receipt.id} {receipt.method}
        </p>
        <h2>{money(receipt.amount)}</h2>
        <p>Local record of a manually entered payment.</p>
        <button onClick={() => window.print()}>Print / Save PDF</button>
        <button className="link" onClick={() => showReceipt(null)}>
          Back to statement
        </button>
      </article>
    )
  if (page === 'Financial statement') {
    if (!who)
      return <article>Add a student under People to start a statement.</article>
    const terms = of('term'),
      allTerms = period === 'all',
      selectedTerm = terms.find((t) => t.id === +period) || term
    const { entries, opening, charges, payments, closing, percent } = statement(
      ledger,
      allTerms ? null : selectedTerm?.id,
    )
    const termName = allTerms
      ? 'All semesters'
      : selectedTerm?.title || 'No semester'
    const historyRow = history.find((x) => x.term === selectedTerm?.id)
    const outstanding = closing > 0,
      credit = closing < 0
    const headline = outstanding
      ? 'Balance due'
      : credit
        ? 'Credit balance'
        : charges || payments
          ? 'Fully paid'
          : 'No charges recorded'
    const line = (title, v) => (
      <div className="moneyLine">
        <span>{title}</span>
        <b>{money(v)}</b>
      </div>
    )
    return (
      <div className="finance">
        {admin && (
          <article className="entryBox">
            {selector}
            {term ? (
              <details>
                <summary>Record a charge or payment · {term.title}</summary>
                {form(
                  'ledger',
                  <>
                    <label>
                      Entry
                      <select name="entry">
                        <option>Charge</option>
                        <option>Payment</option>
                      </select>
                    </label>
                    {field('title', 'Description')}
                    {field('amount', 'Amount (UGX)', 'number', { min: 1 })}
                    {field('reference', 'Reference', 'text', {
                      required: false,
                    })}
                    {field('method', 'Payment method', 'text', {
                      required: false,
                    })}
                  </>,
                  'Record entry',
                  { target: who },
                )}
              </details>
            ) : (
              <p>Set up a semester in Student records first.</p>
            )}
          </article>
        )}
        <div className="bar">
          <h3>
            {name(who)} · {profile.access}
          </h3>
          <button onClick={() => window.print()}>Print / Save PDF</button>
        </div>
        <div className="termTabs">
          {[...terms, { id: 'all', title: 'All semesters' }].map((t) => (
            <button
              key={t.id}
              aria-pressed={t.id === (allTerms ? 'all' : selectedTerm?.id)}
              onClick={() => setPeriod(t.id)}
            >
              {t.title}
            </button>
          ))}
        </div>
        <div className="financeGrid">
          <div>
            <div className="payHero">
              <small>{termName}</small>
              <h2>
                {headline}
                {closing !== 0 ? ' · ' + money(Math.abs(closing)) : ''}
              </h2>
              <p>
                {percent == null
                  ? 'No amount billed after credits'
                  : percent + '% of the amount due covered'}
              </p>
              <progress max="100" value={percent || 0} />
              {line('Total paid', payments)}
            </div>
            <article>
              <h3>Payments</h3>
              {empty(
                entries
                  .filter((x) => x.entry === 'Payment')
                  .map((x) => (
                    <div className="payRow" key={x.id}>
                      <div>
                        <b>{x.method || x.title}</b>
                        <p>
                          {stamp(x.at)} · {x.reference || '#' + x.id}
                        </p>
                      </div>
                      <b>{money(x.amount)}</b>
                      <button className="link" onClick={() => showReceipt(x)}>
                        View receipt
                      </button>
                    </div>
                  )),
                'No payments recorded for this selection.',
              )}
            </article>
            <article>
              <h3>What you were charged</h3>
              {!allTerms &&
                line(
                  opening < 0
                    ? 'Credit brought forward'
                    : 'Balance brought forward',
                  opening,
                )}
              {entries
                .filter((x) => x.entry === 'Charge')
                .map((x) => (
                  <div key={x.id}>{line(x.title, x.amount)}</div>
                ))}
              {line('Total before payments', opening + charges)}
            </article>
          </div>
          <div>
            {details('Account details', {
              'Student number': profile.access,
              'Registration number': profile.registration,
              'Year of entry': entryYear,
              Sponsorship: profile.sponsor || 'Not recorded',
            })}
            <article>
              <h3>Semester status</h3>
              <p>
                {allTerms
                  ? 'Select a semester for registration details.'
                  : (historyRow?.status || 'No registration recorded') +
                    ' · ' +
                    termName}
              </p>
              <p>
                {outstanding
                  ? 'An outstanding amount remains for this selection.'
                  : credit
                    ? 'The credit is included in the next opening balance.'
                    : 'There is no outstanding amount for this selection.'}
              </p>
              <p>
                {student ? (
                  <button className="link" onClick={() => go('Exam permit')}>
                    Check current exam permit →
                  </button>
                ) : (
                  'See Exam permit for current eligibility.'
                )}
              </p>
            </article>
          </div>
        </div>
        <article>
          <h3>Full statement · {termName}</h3>
          <p>Amounts in UGX · newest first · negative balance means credit</p>
          <div className="ledgerScroll">
            <table>
              <thead>
                <tr>
                  {[
                    'Date',
                    'Reference',
                    'Description',
                    'Debit',
                    'Credit',
                    'Balance',
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((x) => (
                  <tr key={x.id}>
                    <td>{stamp(x.at)}</td>
                    <td>{x.reference || '#' + x.id}</td>
                    <td>
                      {x.title}
                      {x.method ? ' · ' + x.method : ''}
                    </td>
                    <td>
                      {x.entry === 'Charge'
                        ? x.amount.toLocaleString('en-UG')
                        : '—'}
                    </td>
                    <td>
                      {x.entry === 'Payment'
                        ? x.amount.toLocaleString('en-UG')
                        : '—'}
                    </td>
                    <td>{x.balance.toLocaleString('en-UG')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!entries.length && <p>No entries in this period.</p>}
          {line('Closing balance', closing)}
        </article>
      </div>
    )
  }
  if (page === 'My timetable' || page === 'Examinations') {
    const exam = page === 'Examinations'
    const slots = of('slot')
      .filter((x) => !exam || x.category === 'Exam')
      .sort((a, b) => a.when.localeCompare(b.when))
    return (
      <>
        <article>
          <h3>
            {exam ? 'Exam schedule' : 'Classes and examinations'} · Kampala time
          </h3>
          {!student &&
            form(
              'slot',
              <>
                {selectCourse}
                <select name="category" defaultValue={exam ? 'Exam' : 'Class'}>
                  <option>Class</option>
                  <option>Exam</option>
                </select>
                {field('title', 'Venue')}
                {field('when', 'From', 'datetime-local')}
                {field('end', 'Until', 'datetime-local')}
              </>,
              'Schedule',
            )}
          {list(slots, (x) => (
            <>
              <b>
                {x.category} · {course(x.course)}
              </b>
              <p>
                {x.when.replace('T', ' ')} – {x.end.replace('T', ' ')} ·{' '}
                {x.title}
              </p>
            </>
          ))}
        </article>
        {exam && (
          <article>
            <h3>Course quizzes</h3>
            {!student &&
              form(
                'quiz',
                <>
                  {selectCourse}
                  {notes('Question')}
                  <textarea
                    name="options"
                    placeholder="One option per line"
                    required
                  />
                  {field('correct', 'Correct option number', 'number', {
                    min: 1,
                    max: 12,
                  })}
                </>,
                'Publish question',
              )}
            {list(of('quiz'), (x) => (
              <>
                <b>{course(x.course)}</b>
                <p>{x.title}</p>
                {student ? (
                  mine('answer').some((a) => a.ref === x.id) ? (
                    <p>Submitted · See My results</p>
                  ) : (
                    form(
                      'answer',
                      <select required name="choice">
                        <option value="">Choose one answer</option>
                        {x.options.map((o, i) => (
                          <option value={i} key={i}>
                            {o}
                          </option>
                        ))}
                      </select>,
                      'Submit answer',
                      { ref: x.id },
                    )
                  )
                ) : (
                  list(
                    of('answer').filter((a) => a.ref === x.id),
                    (a) => (
                      <p>
                        {a.learner} · {a.score}/100
                      </p>
                    ),
                  )
                )}
              </>
            ))}
          </article>
        )}
      </>
    )
  }
  if (student && page === 'My results')
    return (
      <article>
        <h3>Quiz results</h3>
        {empty(quizGrades)}
      </article>
    )
  if (page === 'Materials')
    return (
      <article>
        <h3>Course downloads</h3>
        {!student &&
          form(
            'file',
            <>
              {selectCourse}
              {field('upload', 'PDF, Office, MP4 or TXT · 12 MB max', 'file', {
                accept: '.pdf,.docx,.pptx,.xlsx,.mp4,.txt',
              })}
            </>,
            'Upload material',
          )}
        {list(of('file'), (x) => (
          <>
            <b>{course(x.course)}</b> ·{' '}
            <a href={'/download/' + x.id} download>
              {x.filename}
            </a>
          </>
        ))}
      </article>
    )
  if (page === 'Announcements')
    return (
      <article>
        {admin &&
          form('notice', notes('Campus announcement'), 'Publish announcement')}
        {announcements}
      </article>
    )
  if (page === 'Elections')
    return (
      <article>
        <h3>Campus polls</h3>
        <p>
          For informal voting. Responses are linked to accounts in the local
          database.
        </p>
        {admin &&
          form(
            'poll',
            <>
              {field('title', 'Position')}
              <textarea
                name="options"
                placeholder="One candidate per line"
                required
              />
            </>,
            'Open poll',
          )}
        {list(of('poll'), (x) => (
          <>
            <b>{x.title}</b>
            {x.counts
              ? x.options.map((o, i) => (
                  <p key={i}>
                    {o} · {x.counts[i]} votes
                  </p>
                ))
              : null}
            {x.closed ? (
              <p>Closed</p>
            ) : admin ? (
              <button
                onClick={() =>
                  confirm('Close voting?') &&
                  send('portal', { type: 'close', ref: x.id })
                }
              >
                Close poll
              </button>
            ) : mine('vote').some((v) => v.ref === x.id) ? (
              <p>Vote recorded</p>
            ) : (
              form(
                'vote',
                <select name="choice" required>
                  <option value="">Choose candidate</option>
                  {x.options.map((o, i) => (
                    <option key={i} value={i}>
                      {o}
                    </option>
                  ))}
                </select>,
                'Cast vote',
                { ref: x.id },
              )
            )}
          </>
        ))}
      </article>
    )
  if (page === 'Evaluation')
    return (
      <article>
        {student && (
          <>
            <p>Administrators can see your name and feedback.</p>
            {form(
              'review',
              <>
                {selectCourse}
                {field('rating', 'Rating (1–5)', 'number', { min: 1, max: 5 })}
                {notes('Feedback')}
              </>,
              'Submit evaluation',
            )}
          </>
        )}
        {list(of('review'), (x) => (
          <p>
            {admin && name(x.owner) + ' · '}
            {course(x.course)} · {x.rating}/5 · {x.title}
          </p>
        ))}
      </article>
    )
  return null
}

function Modules({ data, page, send, go }) {
  const { blocks, admissions, requests, users, me, units, courses, portal } =
    data
  const term = portal.find((x) => x.kind === 'term'),
    admin = me.role === 'Admin',
    student = me.role === 'Student'
  const [edit, setEdit] = useState(null),
    [q, search] = useState('')
  const [sid, choose] = useState(0)
  const people = users.filter((x) => x.role === 'Student' && !x.disabled)
  const chosen = sid || people[0]?.id
  const enrolled = admissions.find((x) => x.student === chosen)
  const who = (id) => users.find((x) => x.id === id)?.name
  const programmes = units.filter((x) => x.kind === 'Programme')
  const path = (id) => {
    const x = units.find((y) => y.id === id)
    return x ? (x.parent ? path(x.parent) + ' / ' : '') + x.title : ''
  }
  const today = new Date(Date.now() + 10800000).toISOString().slice(0, 10)
  const phase = (x) =>
    today < x.start ? 'Upcoming' : today > x.finish ? 'Ended' : 'In progress'
  const status = requests[0]?.status
  const confirmed = student
    ? blocks.filter(
        (x) => status === 'Approved' && requests[0].choices.includes(x.course),
      )
    : blocks
  const current =
    confirmed.find((x) => phase(x) === 'In progress') ||
    confirmed.find((x) => phase(x) === 'Upcoming')
  const active = blocks.find((x) => x.course === edit)
  const request = student ? requests[0] : null
  const ready = !request || status === 'Returned'
  const relevant =
    page === 'Modules' || page === 'Registration' || page === 'Enrollments'
  if (page === 'Overview' && student)
    return (
      <div className="moduleBanner">
        <div>
          <b>
            {current
              ? phase(current) + ' · ' + current.title
              : status === 'Approved'
                ? 'No upcoming modules'
                : status === 'Pending'
                  ? 'Registration awaiting approval'
                  : 'Semester modules'}
          </b>
          <p>
            {current
              ? current.start +
                ' to ' +
                current.finish +
                ' · ' +
                current.lecturer
              : admissions[0]?.title || 'Programme enrollment pending'}
          </p>
        </div>
        <button
          onClick={() => go(status === 'Approved' ? 'Modules' : 'Registration')}
        >
          {status === 'Approved' ? 'View modules' : 'Registration'}
        </button>
      </div>
    )
  if (!relevant) return null
  if (!term)
    return (
      <article>
        {admin
          ? 'Set up a semester in Student records first.'
          : 'No semester has been set up yet.'}
      </article>
    )
  const cohort = (x) => (
    <>
      <label>
        Programme
        <select name="programme" defaultValue={x?.programme || ''} required>
          <option value="">Choose programme</option>
          {programmes.map((p) => (
            <option key={p.id} value={p.id}>
              {path(p.id)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Study year
        <input
          type="number"
          name="level"
          required
          min="1"
          max="12"
          defaultValue={x?.level || 1}
        />
      </label>
      <label>
        Semester number
        <input
          type="number"
          name="semester"
          required
          min="1"
          max="4"
          defaultValue={x?.semester || 1}
        />
      </label>
    </>
  )
  const handle =
    (action, extra = {}) =>
    (e) => {
      e.preventDefault()
      const f = e.currentTarget,
        v = new FormData(f)
      send(
        action,
        {
          ...Object.fromEntries(v),
          choices: v.getAll('pick').map(Number),
          ...extra,
        },
        action === 'block' ? f : undefined,
      )
    }
  const find = (x) => x.toLowerCase().includes(q.toLowerCase())
  const filter = (
    <input
      type="search"
      placeholder="Search records"
      value={q}
      onChange={(e) => search(e.target.value)}
    />
  )
  const info = (
    <p>
      {term.title} · {term.when} to {term.end}
    </p>
  )
  if (page === 'Enrollments' && admin)
    return (
      <>
        <article>
          <h3>Programme enrollment</h3>
          {info}
          {!programmes.length ? (
            <p>Create a programme under Academics first.</p>
          ) : !people.length ? (
            <p>Add a student under People.</p>
          ) : (
            <>
              <label>
                Student
                <select
                  value={chosen}
                  onChange={(e) => choose(+e.target.value)}
                >
                  {people.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ·{' '}
                      {portal.find(
                        (x) => x.kind === 'profile' && x.owner === u.id,
                      )?.access || u.email}
                    </option>
                  ))}
                </select>
              </label>
              <form
                className="portalForm"
                key={chosen}
                onSubmit={handle('admit', { student: chosen })}
              >
                {cohort(enrolled)}
                <label>
                  Intake
                  <input
                    name="intake"
                    required
                    placeholder="August 2026"
                    defaultValue={enrolled?.intake}
                  />
                </label>
                <button>
                  {enrolled ? 'Update enrollment' : 'Enroll in programme'}
                </button>
              </form>
            </>
          )}
        </article>
        <article>
          <h3>Enrolled students · {admissions.length}</h3>
          {filter}
          {admissions
            .filter((x) => find(who(x.student) + ' ' + x.title))
            .map((x) => (
              <div className="record" key={x.student}>
                <b>
                  {who(x.student)} · {x.title}
                </b>
                <p>
                  Year {x.level} · Semester {x.semester} · {x.intake} ·{' '}
                  {requests.find((y) => y.student === x.student)?.status ||
                    'Awaiting registration'}
                </p>
              </div>
            ))}
        </article>
      </>
    )
  if (page === 'Registration' && admin)
    return (
      <article>
        <h3>Module approvals</h3>
        {info}
        {filter}
        {!requests.length && <p>No registration requests yet.</p>}
        {requests
          .filter((x) => find(who(x.student) + ' ' + x.status))
          .map((x) => (
            <div className="record" key={x.student}>
              <b>
                {who(x.student)} · {x.status}
              </b>
              <p>
                {x.choices
                  .map((id) => blocks.find((y) => y.course === id)?.title)
                  .join(' / ')}
              </p>
              {x.note}
              {x.status === 'Pending' && (
                <form
                  className="portalForm"
                  onSubmit={handle('reviewBlocks', { student: x.student })}
                >
                  <select name="status">
                    <option>Approved</option>
                    <option>Returned</option>
                  </select>
                  <input name="note" placeholder="Feedback" />
                  <button>Save decision</button>
                </form>
              )}
            </div>
          ))}
      </article>
    )
  const registering = page === 'Registration' && student
  const shown =
    student && !ready
      ? blocks.filter((x) => request.choices.includes(x.course))
      : blocks
  return (
    <>
      {admin && (
        <article>
          <h3>
            {active ? 'Edit teaching block' : 'Schedule a teaching block'}
          </h3>
          {info}
          <p>
            Choose a course unit and a lecturer. Each block has a separate class
            list. Finish scheduling before students submit registration.
          </p>
          <form
            className="portalForm"
            key={edit || 0}
            onSubmit={handle('block', { edit })}
          >
            {cohort(active)}
            <label>
              Course unit
              <select name="unit" required defaultValue={active?.unit || ''}>
                <option value="">Choose unit</option>
                {courses
                  .filter((x) => !x.block)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title} {path(x.programme)}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Unit code
              <input name="code" required defaultValue={active?.code} />
            </label>
            <label>
              Credit units
              <input
                name="credits"
                type="number"
                min="1"
                max="100"
                defaultValue={active?.credits || 3}
                required
              />
            </label>
            <label>
              Lecturer
              <select
                name="teacher"
                defaultValue={active?.teacher || ''}
                required
              >
                <option value="">Choose lecturer</option>
                {users
                  .filter((u) => u.role === 'Lecturer' && !u.disabled)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Type
              <select
                name="optional"
                defaultValue={active?.optional ? 'yes' : 'no'}
              >
                <option value="no">Core</option>
                <option value="yes">Elective</option>
              </select>
            </label>
            {['start', 'finish'].map((k) => (
              <label key={k}>
                {k === 'start' ? 'First day' : 'Last day'}
                <input
                  name={k}
                  type="date"
                  required
                  min={term.when}
                  max={term.end}
                  defaultValue={active?.[k]}
                />
              </label>
            ))}
            <button>{active ? 'Save changes' : 'Add module'}</button>
            {active && (
              <button type="button" className="link" onClick={() => setEdit(0)}>
                New module
              </button>
            )}
          </form>
        </article>
      )}
      <article>
        <h3>
          {registering ? 'Confirm semester registration' : 'Module schedule'}
        </h3>
        {info}
        {student && (
          <p>
            {admissions[0]?.title ||
              'Ask your administrator to enroll you in a programme.'}{' '}
            · {status || 'Not registered'} {request?.note}
          </p>
        )}
        {!registering && filter}
        {!shown.length && <p>No modules scheduled for this semester.</p>}
        <form
          onSubmit={(e) => {
            if (registering && ready) handle('requestBlocks')(e)
            else e.preventDefault()
          }}
        >
          {shown.map((x, i) =>
            !registering &&
            !find(x.title + ' ' + x.lecturer + ' ' + x.programmeName) ? null : (
              <div className="blockRow" key={x.course}>
                <i>{i + 1}</i>
                <div>
                  <small>
                    {phase(x)} · {x.optional ? 'Elective' : 'Core'} ·{' '}
                    {x.credits} CU
                  </small>
                  <h3>{x.title}</h3>
                  <p>
                    {x.start} — {x.finish} · {x.lecturer}
                  </p>
                  <p>
                    {x.programmeName} · Year {x.level} · Semester {x.semester}
                  </p>
                </div>
                {registering && ready && x.optional ? (
                  <label>
                    <input type="checkbox" name="pick" value={x.course} />
                    Include
                  </label>
                ) : admin ? (
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      setEdit(x.course)
                      window.scrollTo(0, 0)
                    }}
                  >
                    Edit
                  </button>
                ) : (
                  (!student || status === 'Approved') && (
                    <button
                      type="button"
                      onClick={() => go('Courses', x.course)}
                    >
                      Open unit
                    </button>
                  )
                )}
              </div>
            ),
          )}
          {registering && ready && shown.length > 0 && (
            <>
              <p>All core modules are included. Select any electives above.</p>
              <button>Submit registration</button>
            </>
          )}
          {!registering && student && ready && shown.length > 0 && (
            <button type="button" onClick={() => go('Registration')}>
              Register for semester
            </button>
          )}
        </form>
      </article>
    </>
  )
}

function creditAverage(rows) {
  const credits = rows.reduce((n, g) => n + g.credits, 0)
  return credits
    ? (rows.reduce((n, g) => n + g.points * g.credits, 0) / credits).toFixed(2)
    : '—'
}
function latestUnits(rows) {
  return [...new Map(rows.map((g) => [g.programme + '-' + g.unit, g])).values()]
}
function Office({ data, page, send, go }) {
  const {
    me,
    courses,
    users,
    portal,
    blocks,
    units,
    admissions,
    academic: { plans, roll, news, grades, permits, paths },
  } = data
  const admin = me.role === 'Admin',
    student = me.role === 'Student',
    lecturer = me.role === 'Lecturer'
  const terms = portal.filter((x) => x.kind === 'term'),
    term = terms[0],
    programmes = units.filter((x) => x.kind === 'Programme')
  const teaching = [...courses].sort(
    (a, b) => (b.block?.term || 0) - (a.block?.term || 0),
  )
  const [cid, choose] = useState(
      teaching.find((x) => x.block?.term === term?.id)?.id || teaching[0]?.id,
    ),
    [pid, program] = useState(programmes[0]?.id),
    [sid, pick] = useState(0)
  const [day, date] = useState(
      new Date(Date.now() + 10800000).toISOString().slice(0, 10),
    ),
    [query, search] = useState('')
  const [filter, setFilter] = useState('All')
  const classOf = (id) => courses.find((x) => x.id === id)
  const c = classOf(cid),
    members = c?.learners || [],
    block = c?.block
  const person = (id) => users.find((x) => x.id === id)?.name || 'Student'
  const studentId = student
    ? me.id
    : sid || users.find((u) => u.role === 'Student')?.id
  const profile = (id) =>
    portal.find((x) => x.kind === 'profile' && x.owner === id) || {}
  const [policyTerm, setPolicyTerm] = useState(term?.id)
  const current = plans.find(
    (x) => x.programme === pid && x.term === policyTerm,
  )
  const scheme = plans.find(
    (x) => x.programme === block?.programme && x.term === block?.term,
  )
  const title = (id) => terms.find((x) => x.id === id)?.title
  const currency = (n) => 'UGX ' + Number(n).toLocaleString('en-UG')
  const field = (label, name, value, min = 0, max = 100, step = 1) => (
    <label>
      {label}
      <input
        type="number"
        name={name}
        defaultValue={value}
        min={min}
        max={max}
        step={step}
        required
      />
    </label>
  )
  const save =
    (operation, extra = {}) =>
    async (e) => {
      e.preventDefault()
      const f = e.currentTarget
      if (f.dataset.saving) return
      if (
        operation === 'policy' &&
        !confirm(
          'Activate this policy and invoice eligible approved registrations without existing charges?',
        )
      )
        return
      f.dataset.saving = '1'
      try {
        await send('academic', {
          ...Object.fromEntries(new FormData(f)),
          operation,
          course: cid,
          ...extra,
        })
      } finally {
        delete f.dataset.saving
      }
    }
  const act = (operation, values) => send('academic', { operation, ...values })
  const match = (x) => x.toLowerCase().includes(query.toLowerCase())
  const find = (
    <input
      type="search"
      placeholder="Search by name or course"
      value={query}
      onChange={(e) => search(e.target.value)}
    />
  )
  const classes = (
    <label className="classPicker">
      Teaching group
      <select
        value={cid || ''}
        onChange={(e) => {
          choose(+e.target.value)
          search('')
        }}
      >
        {teaching.map((x) => (
          <option key={x.id} value={x.id}>
            {x.title}
          </option>
        ))}
      </select>
    </label>
  )
  const rosterSelect = admin && (
    <label className="classPicker">
      Student
      <select value={studentId || ''} onChange={(e) => pick(+e.target.value)}>
        {users
          .filter((u) => u.role === 'Student')
          .map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} · {profile(u.id).access}
            </option>
          ))}
      </select>
    </label>
  )
  const badge = (s) => <span className={'tag ' + s.split(' ')[0]}>{s}</span>
  const table = (headers, rows) => (
    <div className="ledgerScroll">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>No records yet.</p>}
    </div>
  )
  const empty = (
    <article>
      No assigned courses yet. Ask the administrator to allocate a module.
    </article>
  )
  const classGrades = grades.filter((g) => g.course === cid)
  const classRoll = roll.filter((x) => x.course === cid)
  const performance = (id) => {
    const sessions = classRoll.filter(
      (x) => x.student === id && x.status !== 'Excused',
    )
    const present = sessions.filter((x) => x.status !== 'Absent').length
    const tasks = c.posts.filter((p) => p.kind === 'Assignment')
    const submitted = tasks.flatMap((p) =>
      p.work.filter((w) => w.student === id),
    )
    const scores = submitted
      .filter((w) => w.grade !== null)
      .map((w) => w.grade)
      .concat(
        portal
          .filter(
            (x) => x.kind === 'answer' && x.course === cid && x.owner === id,
          )
          .map((x) => x.score),
      )
    return {
      attendance: sessions.length
        ? Math.round((100 * present) / sessions.length) + '%'
        : '—',
      submitted: submitted.length + '/' + tasks.length,
      avg: scores.length
        ? +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
        : undefined,
    }
  }
  if (page === 'Fee & grade policy' && admin)
    return (
      <>
        <article>
          <h3>Programme rules · {title(policyTerm) || 'No semester'}</h3>
          {!term || !pid ? (
            <p>
              Create a semester in Student records and a programme in Academics
              first.
            </p>
          ) : (
            <>
              <label>
                Policy semester
                <select
                  value={policyTerm}
                  onChange={(e) => setPolicyTerm(+e.target.value)}
                >
                  {terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Programme
                <select value={pid} onChange={(e) => program(+e.target.value)}>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {current
                  ? 'Active rules. Fees lock after invoicing and the policy locks once grading starts.'
                  : 'Example settings only. Confirm your institution’s rules before activating. Use zero tuition for a fee-free programme.'}
              </p>
              <form
                key={pid + '-' + policyTerm}
                onSubmit={save('policy', { programme: pid, term: policyTerm })}
              >
                <div className="officeGrid">
                  {field(
                    'Semester tuition · UGX',
                    'fee',
                    current?.fee,
                    0,
                    999999999999,
                  )}
                  {field(
                    'Minimum payment for permit (%)',
                    'threshold',
                    current?.threshold ?? 100,
                  )}
                  {field(
                    'Coursework weight (%)',
                    'weight',
                    current?.weight ?? 40,
                  )}
                  {field('Pass mark (%)', 'pass', current?.pass ?? 50, 1)}
                  {field(
                    'Semesters per year',
                    'semesters',
                    current?.semesters ?? 2,
                    1,
                    4,
                  )}
                  {field(
                    'Programme years',
                    'years',
                    current?.years ?? 3,
                    1,
                    12,
                  )}
                </div>
                <label>
                  Grade bands · minimum mark : letter : points
                  <input
                    required
                    name="scale"
                    defaultValue={
                      current
                        ? JSON.parse(current.scale)
                            .map((x) => x.join(':'))
                            .join(', ')
                        : '80:A:5, 75:B+:4.5, 70:B:4, 65:C+:3.5, 60:C:3, 55:D+:2.5, 50:D:2, 0:F:0'
                    }
                  />
                </label>
                <p>
                  Exam weight is the remainder. The permit threshold applies to
                  current charges plus any opening balance, including credit.
                </p>
                <button>Activate policy</button>
              </form>
            </>
          )}
        </article>
        <article>
          <h3>Semester billing · {term?.title}</h3>
          <p>
            Newly approved registrations receive one tuition charge. Review
            accounts with earlier charges in Financial statement before
            accepting the existing ledger.
          </p>
          {permits.map((p) => (
            <div className="item" key={p.student}>
              <div>
                <b>{person(p.student)}</b>
                <p>
                  {currency(p.charges)} billed ·{' '}
                  {p.invoice
                    ? 'Invoice #' + p.invoice
                    : p.invoice === 0
                      ? 'Existing entries accepted'
                      : p.reason}
                </p>
              </div>
              {p.needsReview && (
                <button
                  onClick={() =>
                    confirm(
                      'Use the existing charges as the complete invoice? No automatic tuition will be added.',
                    ) && act('verify', { student: p.student })
                  }
                >
                  Accept existing charges
                </button>
              )}
            </div>
          ))}
        </article>
      </>
    )
  if (page === 'Exam permit') {
    const permit = permits.find((p) => p.student === studentId)
    const exams = portal.filter(
      (x) =>
        x.kind === 'slot' &&
        x.category === 'Exam' &&
        classOf(x.course)?.block?.term === term?.id &&
        (student ||
          classOf(x.course)?.learners.some((y) => y.id === studentId)),
    )
    return (
      <article className="document">
        {rosterSelect}
        <small>CampusLearn · {term?.title}</small>
        <h2>Examination permit</h2>
        <h3>
          {student ? me.name : person(studentId)} · {profile(studentId).access}
        </h3>
        {permit ? (
          <>
            {badge(permit.reason)}
            <p>
              {permit.registered
                ? 'Registration approved'
                : 'Registration pending'}{' '}
              ·{' '}
              {permit.threshold == null
                ? 'No payment policy'
                : permit.threshold + '% payment required'}
            </p>
            {permit.required != null && (
              <p>
                Minimum payment {currency(permit.required)} · Paid{' '}
                {currency(permit.paid)} · Shortfall{' '}
                {currency(Math.max(0, permit.required - permit.paid))}
              </p>
            )}
            {permit.eligible && (
              <>
                <p>
                  Permit CL-{term.id}-{studentId} ·{' '}
                  {profile(studentId).registration}
                </p>
                {table(
                  ['Course unit', 'Exam date and time', 'Venue'],
                  exams.map((x) => [
                    classOf(x.course).title,
                    x.when.replace('T', ' '),
                    x.title,
                  ]),
                )}
                {exams.length > 0 ? (
                  <button onClick={() => window.print()}>
                    Print permit / Save PDF
                  </button>
                ) : (
                  <p>Eligible. Printing opens when an exam is scheduled.</p>
                )}
              </>
            )}
          </>
        ) : (
          <p>Programme enrollment is required.</p>
        )}
      </article>
    )
  }
  if (page === 'Transcript') {
    const released = grades.filter(
      (g) => g.student === studentId && g.state === 'Released',
    )
    const latest = latestUnits(released)
    return (
      <article className="document">
        {rosterSelect}
        <div className="bar">
          <small>CampusLearn · Student copy</small>
          {released.length > 0 && (
            <button onClick={() => window.print()}>Print / Save PDF</button>
          )}
        </div>
        <h2>{student ? me.name : person(studentId)}</h2>
        <p>
          {profile(studentId).access} · {profile(studentId).registration}
        </p>
        <h3>Cumulative GPA · {creditAverage(latest)}</h3>
        {terms
          .filter((t) => released.some((g) => g.term === t.id))
          .map((t) => {
            const list = released.filter((g) => g.term === t.id)
            return (
              <div className="record" key={t.id}>
                <h3>
                  {t.title} · GPA {creditAverage(list)}
                </h3>
                {table(
                  [
                    'Unit',
                    'CU',
                    'CW',
                    'Exam',
                    'Total',
                    'Grade',
                    'Points',
                    'Outcome',
                  ],
                  list.map((g) => [
                    classOf(g.unit)?.title || g.title,
                    g.credits,
                    g.cw,
                    g.exam,
                    g.total,
                    g.letter,
                    g.points,
                    g.passed ? 'Pass' : 'Retake',
                  ]),
                )}
              </div>
            )
          })}
        <p>
          {released.length
            ? 'Credit-weighted. The latest released attempt per programme and unit counts toward CGPA. Earlier attempts remain visible.'
            : 'No final module results released yet.'}
        </p>
      </article>
    )
  }
  if (page === 'Progression') {
    return (
      <article>
        <h3>Academic progression</h3>
        {admin && find}
        {!paths.length && <p>No programme enrollment yet.</p>}
        {paths
          .filter((p) => match(person(p.student) + ' ' + p.programmeName))
          .map((p) => (
            <div className="record" key={p.student}>
              <b>
                {admin ? person(p.student) : me.name} · {p.programmeName}
              </b>{' '}
              {badge(p.status)}
              <p>
                {title(p.term)} · Year {p.level}, semester {p.semester} ·{' '}
                {p.complete} units passed
              </p>
              {p.status === 'Ready to progress' && (
                <>
                  <p>
                    Next placement · Year {p.next.level}, semester{' '}
                    {p.next.semester}
                  </p>
                  {admin && p.term < term?.id && (
                    <button
                      onClick={() =>
                        confirm('Enroll this student in ' + term.title + '?') &&
                        act('advance', { student: p.student })
                      }
                    >
                      Advance to {term.title}
                    </button>
                  )}
                </>
              )}
              {p.failed.map((f) => (
                <div key={f.unit}>
                  <p>Retake · {f.code}</p>
                  {admin &&
                    blocks
                      .filter(
                        (x) =>
                          x.unit === f.unit &&
                          x.programme === p.programme &&
                          !classOf(x.course)?.learners.some(
                            (y) => y.id === p.student,
                          ),
                      )
                      .map((x) => (
                        <button
                          key={x.course}
                          onClick={() =>
                            act('retake', {
                              student: p.student,
                              course: x.course,
                            })
                          }
                        >
                          Assign {x.code} · {x.start}
                        </button>
                      ))}
                </div>
              ))}
            </div>
          ))}
        <p>
          Progression checks registered modules. Administrators confirm
          placement after starting a new semester. Retakes require an approved
          registration and a matching non-overlapping offering.
        </p>
      </article>
    )
  }
  if (page === 'Result review' && admin) {
    const rows = grades.filter(
      (g) =>
        (filter === 'All' || g.state === filter) &&
        match(g.title + ' ' + person(g.student)),
    )
    return (
      <article>
        <div className="bar">
          {find}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {['All', 'Submitted', 'Draft', 'Returned', 'Released'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
        {!rows.length && <p>No matching results.</p>}
        {rows.map((g) => (
          <div className="record" key={g.course + '-' + g.student}>
            <b>
              {person(g.student)} · {g.title}
            </b>{' '}
            {badge(g.state)}
            <p>
              Coursework {g.cw} · Exam {g.exam} · Final {g.total} · {g.letter} (
              {g.points}) · {g.passed ? 'Pass' : 'Retake'}
            </p>
            {g.comment && <p>{g.comment}</p>}
            {g.state === 'Submitted' && (
              <form
                className="portalForm"
                onSubmit={(e) => {
                  e.preventDefault()
                  const v = Object.fromEntries(new FormData(e.currentTarget))
                  if (
                    v.operation === 'release' &&
                    !confirm('Publish and lock this final result?')
                  )
                    return
                  act(v.operation, {
                    course: g.course,
                    student: g.student,
                    comment: v.comment,
                  })
                }}
              >
                <select name="operation">
                  <option value="release">Release result</option>
                  <option value="return">Return for correction</option>
                </select>
                <input name="comment" placeholder="Review note" />
                <button>Confirm review</button>
              </form>
            )}
          </div>
        ))}
      </article>
    )
  }
  if (
    page === 'Class notices' ||
    (student && page === 'Overview' && news.length > 0)
  ) {
    return (
      <article>
        <h3>Class notices</h3>
        {!student && c && (
          <>
            {classes}
            <form className="portalForm" onSubmit={save('notice')}>
              <textarea
                required
                name="comment"
                placeholder="Message for this class"
              />
              <button>Publish notice</button>
            </form>
          </>
        )}
        {!news.length && <p>No notices yet.</p>}
        {news.slice(0, page === 'Overview' ? 3 : undefined).map((x) => (
          <div className="record" key={x.id}>
            <b>{classOf(x.course)?.title}</b> ·{' '}
            {new Date(x.at).toLocaleDateString()}
            <p>{x.body}</p>
          </div>
        ))}
      </article>
    )
  }
  if (page === 'Attendance' && student)
    return (
      <article>
        {table(
          ['Day', 'Course unit', 'Attendance'],
          roll.map((x) => [x.day, classOf(x.course)?.title, x.status]),
        )}
      </article>
    )
  if (
    !student &&
    ['Attendance', 'Gradebook', 'Class analytics', 'My students'].includes(page)
  ) {
    if (!c) return empty
    const controls = (
      <article>
        {classes}
        <p>
          {members.length} enrolled ·{' '}
          {block
            ? block.start + ' to ' + block.finish
            : 'Original course group'}
        </p>
      </article>
    )
    if (page === 'My students')
      return (
        <>
          {controls}
          <article>
            <div className="bar">
              {find}
              <button onClick={() => window.print()}>Print class list</button>
            </div>
            <h3>{c.title}</h3>
            {table(
              ['Student number', 'Name', 'Campus email', 'Attendance'],
              members
                .filter((u) => match([u.name, u.number, u.email].join(' ')))
                .map((u) => [
                  u.number || '—',
                  u.name,
                  <a href={'mailto:' + u.email}>{u.email}</a>,
                  performance(u.id).attendance,
                ]),
            )}
          </article>
        </>
      )
    if (page === 'Attendance')
      return (
        <>
          {controls}
          <article>
            <label>
              Teaching date
              <input
                type="date"
                value={day}
                onChange={(e) => date(e.target.value)}
              />
            </label>
            <form key={cid + day} onSubmit={save('attendance', { day })}>
              {members.map((u) => (
                <label className="item" key={u.id}>
                  <div>{u.name}</div>
                  <select
                    required
                    name={'s' + u.id}
                    defaultValue={
                      classRoll.find((x) => x.student === u.id && x.day === day)
                        ?.status || ''
                    }
                  >
                    <option value="">Choose status</option>
                    {['Present', 'Late', 'Absent', 'Excused'].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ))}
              {members.length > 0 && <button>Save attendance</button>}
            </form>
          </article>
        </>
      )
    if (page === 'Gradebook')
      return (
        <>
          {controls}
          <article>
            {!block ? (
              <p>
                Select a scheduled module to record final marks. Original
                coursework is still available in Grading.
              </p>
            ) : !scheme ? (
              <p>
                Ask the administrator to activate a grading policy for this
                programme and semester.
              </p>
            ) : (
              <>
                <h3>
                  {scheme.weight}% coursework · {100 - scheme.weight}% exam
                </h3>
                <p>
                  Coursework starts with the mean of graded assignments and quiz
                  attempts. Check missing work before submitting. Both marks are
                  percentages.
                </p>
                {find}
                {members
                  .filter((u) => match(u.name))
                  .map((u) => {
                    const g = classGrades.find((x) => x.student === u.id),
                      perf = performance(u.id)
                    return (
                      <div
                        className="record"
                        key={cid + '-' + u.id + '-' + g?.state}
                      >
                        <b>{u.name}</b> {badge(g?.state || 'Unmarked')}
                        <p>
                          Assignments {perf.submitted} · Graded mean{' '}
                          {perf.avg ?? '—'} · Attendance {perf.attendance}
                        </p>
                        {g && (
                          <p>
                            CW {g.cw} · Exam {g.exam} · Total {g.total} ·{' '}
                            {g.letter} · {g.points} points ·{' '}
                            {g.passed ? 'Pass' : 'Retake'} {g.comment}
                          </p>
                        )}
                        {!['Submitted', 'Released'].includes(g?.state) && (
                          <form
                            className="officeGrid"
                            onSubmit={save('marks', { student: u.id })}
                          >
                            {field(
                              'Coursework',
                              'cw',
                              g?.cw ?? perf.avg,
                              0,
                              100,
                              0.01,
                            )}
                            {field('Exam', 'exam', g?.exam, 0, 100, 0.01)}
                            <label>
                              Action
                              <select name="submit">
                                <option value="no">Save draft</option>
                                <option value="yes">Submit for approval</option>
                              </select>
                            </label>
                            <button>Save marks</button>
                          </form>
                        )}
                      </div>
                    )
                  })}
              </>
            )}
          </article>
        </>
      )
    return (
      <>
        {controls}
        <article>
          <div className="bar">
            {find}
            <button onClick={() => window.print()}>Print class report</button>
          </div>
          <h3>{c.title}</h3>
          <p>
            {classGrades.length} marked ·{' '}
            {classGrades.filter((x) => x.passed).length} passed ·{' '}
            {classGrades.length
              ? Math.round(
                  classGrades.reduce((n, g) => n + g.total, 0) /
                    classGrades.length,
                ) + '% average'
              : 'No final marks'}
          </p>
          {table(
            ['Student', 'Attendance', 'Submitted', 'CW mean', 'Mark', 'Status'],
            members
              .filter((x) => match(x.name))
              .map((u) => {
                const p = performance(u.id),
                  g = classGrades.find((g) => g.student === u.id)
                return [
                  u.name,
                  p.attendance,
                  p.submitted,
                  p.avg ?? '—',
                  g?.total ?? '—',
                  g?.state || 'Unmarked',
                ]
              }),
          )}
          <p>
            Attendance includes late arrivals and excludes excused absences.
            Class totals include drafts.
          </p>
        </article>
      </>
    )
  }
  if (lecturer && page === 'Overview') {
    const pending = courses
      .flatMap((x) => x.posts)
      .flatMap((p) => p.work)
      .filter((w) => w.grade === null).length
    const agenda = portal
      .filter(
        (x) => x.kind === 'slot' && Date.parse(x.end + '+03:00') >= Date.now(),
      )
      .sort((a, b) => a.when.localeCompare(b.when))
    const assigned = teaching.filter((x) => x.block?.term === term?.id)
    return (
      <>
        <div className="teacherHero">
          <small>Teaching desk · {term?.title || 'No active term'}</small>
          <h2>{assigned.length} modules this semester</h2>
          <div className="shortcuts">
            {['Attendance', 'Gradebook', 'Materials', 'Class notices'].map(
              (p) => (
                <button key={p} onClick={() => go(p)}>
                  {p}
                </button>
              ),
            )}
          </div>
        </div>
        <div className="metrics">
          {[
            [
              Users,
              'Students',
              new Set(assigned.flatMap((c) => c.learners.map((u) => u.id)))
                .size,
              'My students',
            ],
            [NotebookPen, 'To grade', pending, 'Grading'],
            [
              ClipboardList,
              'Returned',
              grades.filter((g) => g.state === 'Returned').length,
              'Gradebook',
            ],
            [CalendarDays, 'Upcoming', agenda.length, 'My timetable'],
          ].map(([Icon, label, v, d]) => (
            <button key={d} onClick={() => go(d)}>
              <i>
                <Icon />
              </i>
              <div>
                {label}
                <b>{v}</b>
              </div>
            </button>
          ))}
        </div>
        <div className="panels">
          <article>
            <h3>Teaching groups</h3>
            {!teaching.length && <p>No assigned courses.</p>}
            {teaching.map((x) => (
              <div className="item" key={x.id}>
                <div>
                  <b>{x.title}</b>
                  <p>
                    {x.count} {x.count === 1 ? 'student' : 'students'} ·{' '}
                    {x.block
                      ? x.block.start + ' – ' + x.block.finish
                      : 'Original group'}
                  </p>
                </div>
                <button className="link" onClick={() => go('Courses', x.id)}>
                  Open unit
                </button>
              </div>
            ))}
          </article>
          <article>
            <h3>Up next</h3>
            {!agenda.length && <p>No upcoming classes or exams.</p>}
            {agenda.slice(0, 4).map((x) => (
              <div className="record" key={x.id}>
                <small>{x.when.replace('T', ' ')}</small>
                <p>
                  {classOf(x.course)?.title} · {x.title}
                </p>
              </div>
            ))}
            <button className="link" onClick={() => go('My timetable')}>
              Schedule class or exam →
            </button>
          </article>
        </div>
      </>
    )
  }
  if (student && page === 'My results')
    return (
      <article>
        <div className="bar">
          <h3>Released module results</h3>
          <button onClick={() => go('Transcript')}>View transcript</button>
        </div>
        {table(
          ['Module', 'Total', 'Grade', 'Outcome'],
          grades.map((g) => [
            g.title,
            g.total,
            g.letter,
            g.passed ? 'Pass' : 'Retake',
          ]),
        )}
      </article>
    )
  return null
}

function App() {
  const [dark, D] = useState(localStorage.theme === 'dark'),
    [mini, H] = useState(false),
    [q, Q] = useState(''),
    [edit, B] = useState(null),
    [filter, F] = useState(''),
    [notice, N] = useState('')
  useEffect(() => {
    document.body.classList.toggle('dark', dark)
    localStorage.theme = dark ? 'dark' : 'light'
  }, [dark])
  const [data, set] = useState({}),
    [mode] = useState(location.pathname === '/register' ? 'register' : 'login'),
    [page, P] = useState('Overview'),
    [error, E] = useState(''),
    [selected, S] = useState(0)
  const { me, courses = [], users = [], setup } = data,
    admin = me?.role === 'Admin',
    student = me?.role === 'Student',
    c = courses.find((x) => x.id === selected)
  const load = () =>
    fetch('/api')
      .then((r) => r.json())
      .then((d) => {
        const url = d.me
          ? '/' + d.me.role.toLowerCase() + '/dashboard'
          : '/login'
        if (
          location.pathname.endsWith('/dashboard') &&
          location.pathname !== url
        )
          return location.replace(url)
        if (d.me && ['/register', '/login'].includes(location.pathname))
          return location.replace(url)
        set(d)
      })
      .catch(() => E('Cannot reach server. Restart npm start.'))
  useEffect(() => {
    load()
    const refresh = (e) => {
      if (e.persisted) location.reload()
    }
    window.addEventListener('pageshow', refresh)
    window.addEventListener('focus', load)
    return () => {
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('focus', load)
    }
  }, [])
  async function send(action, values = {}, form) {
    E('')
    try {
      const r = await fetch('/api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CampusLearn-Origin': window.location.origin,
        },
        body: JSON.stringify({ action, ...values }),
      })
      if (!r.ok) {
        window.scrollTo(0, 0)
        return E((await r.json()).message)
      }
      if (!['profile', 'personal'].includes(values.type)) form?.reset()
      B(null)
      Q('')
      N('Changes saved')
      setTimeout(() => N(''), 2200)
      if (action === 'logout') {
        P('Overview')
        S(0)
        return location.replace('/')
      }
      await load()
      return true
    } catch {
      E('Connection lost. Refresh to check your changes.')
    }
  }
  const submit =
    (action, extra = {}) =>
    (e) => {
      e.preventDefault()
      send(
        action,
        { ...Object.fromEntries(new FormData(e.target)), ...extra },
        e.target,
      )
    }
  const alert = error && (
    <p role="alert" onClick={() => E('')}>
      {error} ×
    </p>
  )
  if (!me && setup === undefined)
    return alert || <main>Opening CampusLearn…</main>
  if (['/', '/index.html'].includes(location.pathname))
    return <Landing me={me} setup={setup} site={data.site} />
  if (!me) {
    const action = setup ? 'setup' : data.site.signup ? mode : 'login',
      title = setup
        ? 'Create administrator'
        : action === 'login'
          ? 'Sign in'
          : 'Register as a student'
    return (
      <section>
        <aside>
          <Brand />
          <div>
            <small>
              {data.site.name} · {data.site.location}
            </small>
            <h1>
              Your campus,
              <br />
              connected.
            </h1>
            <p>One place for your courses, study notes and assignments.</p>
          </div>
          <div className="art">
            <Library size={110} strokeWidth={1.3} />
          </div>
        </aside>
        <article>
          <form key={action} onSubmit={submit(action)}>
            <a href="/">← CampusLearn home</a>
            <small>{setup ? 'FIRST-TIME SETUP' : 'CAMPUS ACCOUNT'}</small>
            <h2>{title}</h2>
            {setup && <p>This account manages your local CampusLearn site.</p>}
            {action !== 'login' && (
              <label>
                Full name
                <input name="name" required />
              </label>
            )}
            <label>
              Email address
              <input type="email" name="email" required />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                placeholder="At least 8 characters"
                minLength={8}
                required
              />
            </label>
            <button>
              {title}
              <ArrowRight size={18} />
            </button>
            {alert}
            {!setup && data.site.signup && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  location.assign(mode === 'login' ? '/register' : '/login')
                  E('')
                }}
              >
                {mode === 'login'
                  ? 'Create student account'
                  : 'Back to sign in'}
              </button>
            )}
          </form>
        </article>
      </section>
    )
  }
  const { units = [], events = [], roster = [] } = data
  const go = (p, id = 0) => {
    window.scrollTo(0, 0)
    document.activeElement?.blur()
    P(p)
    S(id)
    B(null)
    Q('')
    F('')
    E('')
    load()
  }
  const officePages = [
    ...(admin ? ['Fee & grade policy', 'Result review'] : []),
    ...(student || admin ? ['Exam permit', 'Transcript', 'Progression'] : []),
    ...(!student ? ['Gradebook', 'Class analytics'] : []),
    'Attendance',
    'Class notices',
  ]
  const nav = (label, Icon) => (
    <button
      key={label}
      title={label}
      className={page === label ? 'active' : ''}
      onClick={() => go(label)}
    >
      <Icon size={18} />
      <span>
        {label === 'Courses'
          ? admin
            ? 'Course units'
            : 'My course units'
          : label === 'Enrollments'
            ? 'Programme enrollment'
            : label}
      </span>
    </button>
  )
  const byRole = (r) => users.filter((u) => u.role === r),
    students = byRole('Student'),
    teachers = byRole('Lecturer')
  const byKind = (k) => units.filter((u) => u.kind === k)
  const path = (id) => {
    const x = units.find((u) => u.id === id)
    return x ? (x.parent ? path(x.parent) + ' / ' : '') + x.title : ''
  }
  const tasks = courses.flatMap((x) =>
    x.posts
      .filter((p) => p.kind === 'Assignment')
      .map((p) => ({ ...p, title: x.title })),
  )
  const match = (...a) => a.join(' ').toLowerCase().includes(q.toLowerCase())
  const search = (
    <label className="search">
      <Search size={18} />
      <input
        placeholder={'Search ' + page.toLowerCase()}
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
    </label>
  )
  const list = (items, label) => (
    <>
      {items.map((x) => (
        <option key={x.id} value={x.id}>
          {label ? label(x) : x.name}
        </option>
      ))}
    </>
  )
  const metrics = admin
    ? [
        [Users, 'Students', students.length],
        [GraduationCap, 'Lecturers', teachers.length],
        [BookOpen, 'Courses', courses.length],
        [ClipboardList, 'Enrollments', data.admissions.length],
      ]
    : [
        [BookOpen, 'Courses', courses.length],
        [
          Library,
          student ? 'Enrolled' : 'Materials',
          student
            ? courses.filter((x) => x.joined).length
            : courses
                .flatMap((x) => x.posts)
                .filter((x) => x.kind === 'Material').length,
        ],
        [NotebookPen, 'Assignments', tasks.length],
      ]
  const course = (x) => (
    <div className="item" key={x.id}>
      <i>
        <BookOpen size={19} />
      </i>
      <div>
        <b>{x.title}</b>
        <p>
          {x.lecturer || 'Admin-led'} · {x.count} enrolled{' '}
          {x.programme ? ' · ' + path(x.programme) : ''}
        </p>
      </div>
      {student && !x.joined ? (
        <button onClick={() => go('Registration')}>Enroll</button>
      ) : (
        <button className="link" onClick={() => go('Courses', x.id)}>
          Open unit <ArrowUpRight size={16} />
        </button>
      )}
    </div>
  )
  const courseForm = (x) => (
    <form
      className="grid"
      onSubmit={submit(x ? 'update' : 'create', { id: x?.id })}
    >
      <label>
        Course unit title
        <input name="body" defaultValue={x?.title} required />
      </label>
      <label>
        Instructor
        <select name="teacher" defaultValue={x?.teacher || 0}>
          <option value="0">Admin-led</option>
          {list(teachers.filter((u) => !u.disabled || u.id === x?.teacher))}
        </select>
      </label>
      <label>
        Programme
        <select name="programme" defaultValue={x?.programme || 0}>
          <option value="0">Unassigned</option>
          {list(byKind('Programme'), (v) => path(v.id))}
        </select>
      </label>
      <button>{x ? 'Save unit' : 'Create unit'}</button>
    </form>
  )
  const roles = ['Student', 'Lecturer', 'Admin']
  const cnt = users.length || 1,
    a = (students.length / cnt) * 100,
    b = a + (teachers.length / cnt) * 100
  const people = users.filter(
    (x) => (!filter || x.role === filter) && match(x.name, x.email),
  )
  const shown = courses
    .filter((x) => !student || x.joined)
    .filter((x) => match(x.title, x.lecturer, path(x.programme)))
  return (
    <div className={'shell ' + me.role + ' ' + (mini ? 'mini' : '')}>
      <nav>
        <select
          aria-label="Go to page"
          className="phoneMenu"
          value={page}
          onChange={(e) => go(e.target.value)}
        >
          {[
            'Overview',
            ...officePages,
            ...(admin
              ? [
                  'People',
                  'Student records',
                  'Academics',
                  'Enrollments',
                  'Reports',
                  'Activity',
                  'Settings',
                ]
              : []),
            ...(student || admin
              ? ['Registration', 'Financial statement']
              : []),
            'Modules',
            'My timetable',
            'Courses',
            ...(student ? ['My results', 'Timeline'] : []),
            'Materials',
            'Assignments',
            'Examinations',
            ...(me.role === 'Lecturer'
              ? ['My students', 'Grading']
              : ['Internship', 'Elections', 'Evaluation']),
            'Announcements',
            'Profile',
          ].map((x) => (
            <option key={x} value={x}>
              {x === 'Courses'
                ? 'Course units'
                : x === 'Enrollments'
                  ? 'Programme enrollment'
                  : x}
            </option>
          ))}
        </select>
        <Brand />
        <small>{me.role} workspace</small>
        {nav('Overview', LayoutGrid)}
        <small>
          {student
            ? 'Student services'
            : admin
              ? 'Academic controls'
              : 'Teaching tools'}
        </small>
        {officePages.map((p) =>
          nav(
            p,
            {
              'Fee & grade policy': Wallet,
              'Result review': ClipboardList,
              'Exam permit': GraduationCap,
              Transcript: BookOpen,
              Progression: Layers,
              Gradebook: NotebookPen,
              'Class analytics': LayoutGrid,
              Attendance: CalendarDays,
              'Class notices': Megaphone,
            }[p],
          ),
        )}
        {admin && (
          <>
            {nav('People', Users)}
            {nav('Student records', UserRound)}
            {nav('Academics', Building2)}
            {nav('Enrollments', ClipboardList)}
            {nav('Reports', ClipboardList)}
            {nav('Activity', Activity)}
            {nav('Settings', Settings)}
          </>
        )}
        {(admin || student) && (
          <>
            <small>Registration</small>
            {nav('Registration', ClipboardList)}
            <small>{student ? 'My finance' : 'Finance'}</small>
            {nav('Financial statement', Wallet)}
          </>
        )}
        <small>Academics</small>
        {nav('Modules', Layers)}
        {nav('My timetable', CalendarDays)}
        {nav('Courses', BookOpen)}

        {nav('Materials', Library)}
        {nav('Assignments', NotebookPen)}
        {student && nav('My results', ClipboardList)}
        {nav('Examinations', NotebookPen)}
        {me.role === 'Lecturer' && (
          <>
            {nav('My students', Users)}
            {nav('Grading', ClipboardList)}
          </>
        )}
        {(student || admin) && nav('Internship', Briefcase)}
        <small>Campus</small>
        {nav('Announcements', Megaphone)}
        {(student || admin) && (
          <>
            {nav('Elections', Vote)}
            {nav('Evaluation', Star)}
          </>
        )}
        {student && nav('Timeline', Clock)}
        {nav('Profile', UserRound)}
        <button
          title="Sign out"
          onClick={() => {
            send('logout')
          }}
        >
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </nav>
      <main>
        <header>
          <button
            className="icon collapse"
            aria-label="Toggle navigation"
            onClick={() => H(!mini)}
          >
            <PanelLeft />
          </button>
          <b className="siteName">{data.site.name}</b>
          <button className="icon" title="Refresh" onClick={load}>
            <RefreshCw />
          </button>
          <button
            className="icon"
            title="Change theme"
            onClick={() => D(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <i>{me.name[0]}</i>
          <div>
            {me.name}
            <p>{me.role}</p>
          </div>
        </header>
        <div className="content">
          {alert}
          {notice && <output>{notice}</output>}
          <div className="bar">
            <div>
              <small>
                {me.role} · {page}
              </small>
              <h2>
                {c
                  ? c.title
                  : page === 'Overview'
                    ? 'Welcome, ' + me.name.split(' ')[0]
                    : page === 'Courses'
                      ? 'Course units'
                      : page === 'Enrollments'
                        ? 'Programme enrollment'
                        : page}
              </h2>
            </div>
            {admin && page === 'Overview' && (
              <button onClick={() => go('Courses')}>
                <Plus size={17} />
                New unit
              </button>
            )}
            {page === 'People' && (
              <button onClick={() => B({})}>
                <Plus size={17} />
                Add person
              </button>
            )}
          </div>
          {admin && page === 'Settings' && (
            <AdminSettings {...{ data, load, go, dark }} setDark={D} />
          )}
          <Office key={'office' + page} {...{ data, page, send, go }} />
          <Modules key={'mods' + page} {...{ data, page, send, go }} />
          <Portal key={page} {...{ data, page, go, send, E }} />
          {!admin &&
            !['Overview', 'My students'].includes(page) &&
            !(student && page === 'Profile') && (
              <Workspace
                {...{
                  page,
                  me,
                  courses,
                  tasks,
                  go,
                  course,
                  student,
                  search,
                  match,
                }}
              />
            )}
          {admin && page === 'Profile' && (
            <article>
              <h3>{me.name}</h3>
              {me.email} · {me.role}
            </article>
          )}
          {admin && page === 'Overview' && (
            <>
              <div className="metrics">
                {metrics.map(([Icon, label, n]) => (
                  <button
                    key={label}
                    onClick={() => {
                      go(
                        ['Students', 'Lecturers'].includes(label)
                          ? 'People'
                          : ['Assignments', 'Enrollments'].includes(label)
                            ? label
                            : 'Courses',
                      )
                      if (['Students', 'Lecturers'].includes(label))
                        F(label.slice(0, -1))
                    }}
                  >
                    <i>
                      <Icon />
                    </i>
                    <div>
                      {label}
                      <b>{n}</b>
                    </div>
                  </button>
                ))}
              </div>
              <div className="panels">
                <article>
                  <div className="bar">
                    <h3>Recent courses</h3>
                    <button className="link" onClick={() => go('Courses')}>
                      View all →
                    </button>
                  </div>
                  {courses.slice(-4).reverse().map(course)}
                  {!courses.length && <p>No courses yet.</p>}
                </article>
                {admin ? (
                  <article>
                    <h3>People by role</h3>
                    <div className="chart">
                      <div
                        className="ring"
                        style={{
                          background:
                            'conic-gradient(#345cec ' +
                            a +
                            '%,#11ac93 0 ' +
                            b +
                            '%,#9761dd 0)',
                        }}
                      >
                        <b>{users.length}</b>
                      </div>
                      <div>
                        {roles.map((r) => (
                          <p key={r}>
                            {r} <b>{byRole(r).length}</b>
                          </p>
                        ))}
                      </div>
                    </div>
                  </article>
                ) : (
                  <article>
                    <h3>Assignments</h3>
                    {tasks.slice(0, 4).map((t) => (
                      <button
                        key={t.id}
                        className="link"
                        onClick={() => go('Courses', t.course)}
                      >
                        {t.title} · {t.work.length} submitted
                      </button>
                    ))}
                    {!tasks.length && <p>No assignments yet.</p>}
                  </article>
                )}
              </div>
            </>
          )}
          {admin && ['Activity', 'Overview'].includes(page) && (
            <article>
              <h3>Recent activity</h3>
              {!events.length && (
                <p>New activity will appear here as you make changes.</p>
              )}
              {events.slice(0, page === 'Overview' ? 3 : 6).map((e) => (
                <div className="item" key={e.id}>
                  <Activity size={17} />
                  <div>{e.detail}</div>
                  <p>{new Date(e.at).toLocaleString()}</p>
                </div>
              ))}
            </article>
          )}
          {page === 'People' && admin && (
            <>
              {edit && (
                <article>
                  <h3>{edit.id ? 'Edit account' : 'New account'}</h3>
                  <form
                    key={edit.id || 0}
                    className="grid"
                    onSubmit={submit(edit.id ? 'edit' : 'add', { id: edit.id })}
                  >
                    <label>
                      Full name
                      <input required name="name" defaultValue={edit.name} />
                    </label>
                    <label>
                      Email
                      <input
                        type="email"
                        name="email"
                        required
                        defaultValue={edit.email}
                      />
                    </label>
                    <label>
                      Role
                      <select name="role" defaultValue={edit.role}>
                        {roles.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                    {!edit.id && (
                      <label>
                        Password
                        <input
                          type="password"
                          required
                          minLength="8"
                          name="password"
                        />
                      </label>
                    )}
                    <button>Save person</button>
                    <button
                      type="button"
                      className="link"
                      onClick={() => B(null)}
                    >
                      Cancel
                    </button>
                  </form>
                </article>
              )}
              <article>
                <div className="bar">
                  {search}
                  <select
                    aria-label="Filter roles"
                    value={filter}
                    onChange={(e) => F(e.target.value)}
                  >
                    <option value="">All roles</option>
                    {roles.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
                {!people.length && <p>No matching accounts.</p>}
                {people.map((u) => (
                  <div key={u.id} className="item">
                    <i>{u.name[0]}</i>
                    <div>
                      <b>{u.name}</b>
                      <p>
                        {u.email} · {u.role}
                        {u.disabled ? ' · Suspended' : ''}
                      </p>
                    </div>
                    <button
                      className="link"
                      onClick={() => {
                        B(u)
                        window.scrollTo(0, 0)
                      }}
                    >
                      Edit
                    </button>
                    {me.id !== u.id && (
                      <button
                        className="link"
                        onClick={() =>
                          confirm('Change access for ' + u.name + '?') &&
                          send('toggle', { id: u.id })
                        }
                      >
                        {u.disabled ? 'Restore' : 'Suspend'}
                      </button>
                    )}
                  </div>
                ))}
              </article>
            </>
          )}
          {page === 'Academics' &&
            admin &&
            ['Faculty', 'Department', 'Programme'].map((kind, j) => {
              let parents = byKind(['', 'Faculty', 'Department'][j])
              return (
                <article key={kind}>
                  <h3>{kind}</h3>
                  {kind === 'Department' ? (
                    <DepartmentForm faculties={parents} send={send} />
                  ) : (
                    <form className="grid" onSubmit={submit('unit', { kind })}>
                      {j > 0 && (
                        <select required name="parent">
                          <option value="">
                            Choose department
                          </option>
                          {list(parents, (u) => path(u.id))}
                        </select>
                      )}
                      <input
                        name="body"
                        required
                        placeholder={kind + ' name'}
                      />
                      <button disabled={j > 0 && !parents.length}>
                        Add {kind.toLowerCase()}
                      </button>
                    </form>
                  )}
                  {byKind(kind).map((u) => (
                    <p key={u.id}>{path(u.id)}</p>
                  ))}
                </article>
              )
            })}
          {page === 'Assignments' && !student && (
            <article>
              <h3>Create assignment</h3>
              <form
                className="grid"
                onSubmit={submit('post', { kind: 'Assignment' })}
              >
                <select name="id" required>
                  <option value="">Choose teaching group</option>
                  {courses.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
                </select>
                <textarea
                  name="body"
                  placeholder="Assignment instructions"
                  required
                />
                <button>Publish assignment</button>
              </form>
            </article>
          )}
          {page === 'Assignments' && (
            <article>
              {search}
              {!tasks.length && (
                <p>
                  No assignments yet.{' '}
                  {student
                    ? 'Enroll in a course to see its assignments.'
                    : 'Open a course and publish an assignment.'}
                </p>
              )}
              {tasks
                .filter((x) => match(x.title, x.body))
                .map((t) => (
                  <div key={t.id} className="item">
                    <div>
                      <b>{t.title}</b>
                      <p>{t.body}</p>
                      {student
                        ? t.work.length
                          ? t.work[0].grade === null
                            ? 'Submitted'
                            : t.work[0].grade + '/100'
                          : 'To do'
                        : t.work.length + ' submitted'}
                    </div>
                    <button onClick={() => go('Courses', t.course)}>
                      Open unit
                    </button>
                  </div>
                ))}
            </article>
          )}
          {page === 'Courses' && !c && (
            <>
              {admin && <article>{courseForm()}</article>}
              <article>
                {search}
                {student && (
                  <button className="link" onClick={() => go('Modules')}>
                    View module schedule →
                  </button>
                )}
                {shown.map(course)}
                {!shown.length && <p>No matching courses.</p>}
              </article>
            </>
          )}
          {c && (
            <>
              <button className="link" onClick={() => S(0)}>
                ← All units
              </button>
              {admin && !c.block && <article>{courseForm(c)}</article>}
              {!student && (
                <form onSubmit={submit('post', { id: c.id })}>
                  <select name="kind">
                    <option>Material</option>
                    <option>Assignment</option>
                  </select>
                  <textarea
                    name="body"
                    placeholder="Write study notes or assignment instructions"
                    required
                  />
                  <button>Publish</button>
                </form>
              )}
              {!c.posts.length && <p>No materials or assignments yet.</p>}
              {c.posts.map((p) => (
                <article key={p.id}>
                  <small>{p.kind}</small>
                  <p>{p.body}</p>
                  {student && p.kind === 'Assignment' && !p.work.length && (
                    <form onSubmit={submit('submit', { id: c.id, post: p.id })}>
                      <textarea
                        name="body"
                        placeholder="Your answer"
                        required
                      />
                      <button>Submit answer</button>
                    </form>
                  )}
                  {p.work.map((w) => (
                    <div key={w.student}>
                      <b>
                        {w.name} ·{' '}
                        {w.grade === null ? 'Awaiting grade' : w.grade + '/100'}
                      </b>
                      <p>{w.answer}</p>
                      {!student && (
                        <form
                          className="row"
                          onSubmit={submit('grade', {
                            id: c.id,
                            post: p.id,
                            student: w.student,
                          })}
                        >
                          <input
                            type="number"
                            name="body"
                            required
                            min="0"
                            max="100"
                            placeholder="Score out of 100"
                          />
                          <button>Save grade</button>
                        </form>
                      )}
                    </div>
                  ))}
                </article>
              ))}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
