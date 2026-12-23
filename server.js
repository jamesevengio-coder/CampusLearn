import { adminTools } from './admin.js'
import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
await build({
  entryPoints: ['app.jsx'],
  bundle: true,
  minify: true,
  outfile: 'public/app.js',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const databasePath = process.env.CAMPUS_DB_PATH || 'campus.db',
  db = new DatabaseSync(databasePath),
  app = express(),
  sessions = new Map()
const query = (q) => db.prepare(q),
  all = (q, ...a) => query(q).all(...a),
  one = (q, ...a) => query(q).get(...a),
  run = (q, ...a) => query(q).run(...a)
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,role TEXT,salt TEXT,hash TEXT);
CREATE TABLE IF NOT EXISTS courses(id INTEGER PRIMARY KEY,title TEXT UNIQUE,teacher INTEGER);
CREATE TABLE IF NOT EXISTS roster(course INTEGER,student INTEGER,PRIMARY KEY(course,student));
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,course INTEGER,kind TEXT,body TEXT);
CREATE TABLE IF NOT EXISTS work(post INTEGER,student INTEGER,answer TEXT,grade INTEGER,PRIMARY KEY(post,student));`)
db.exec(`BEGIN;
CREATE TABLE IF NOT EXISTS units(id INTEGER PRIMARY KEY,kind TEXT,parent INTEGER,title TEXT COLLATE NOCASE,UNIQUE(kind,parent,title));
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,detail TEXT,at INTEGER);`)
for (const [table, col] of [
  ['users', 'disabled'],
  ['courses', 'programme'],
]) {
  if (!all('PRAGMA table_info(' + table + ')').some((x) => x.name === col))
    db.exec(
      'ALTER TABLE ' + table + ' ADD COLUMN ' + col + ' INTEGER DEFAULT 0',
    )
}
db.exec('COMMIT')
const log = (detail) =>
  run('INSERT INTO events(detail,at) VALUES(?,?)', detail, Date.now())
const token = () => randomBytes(32).toString('hex')
const port = Number(process.env.PORT || 3000)
const localOrigins = new Set([
  'http://localhost:' + port,
  'http://127.0.0.1:' + port,
])
const {
  CODESPACES,
  CODESPACE_NAME,
  GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: forwardingDomain,
} = process.env
const forwardedOrigin =
  CODESPACES === 'true' && CODESPACE_NAME && forwardingDomain
    ? `https://${CODESPACE_NAME}-${port}.${forwardingDomain}`.toLowerCase()
    : null

// A forwarding proxy may replace Origin with its loopback address. The
// browser helper reports the page origin independently. Keep CORS disabled.
function checkWriteOrigin(req) {
  const { origin, referer } = req.headers
  const page = req.get('X-CampusLearn-Origin')
  const site = req.get('Sec-Fetch-Site')
  if (site && site !== 'same-origin') return { error: 'SITE' }
  if (localOrigins.has(origin) && (!page || page === origin))
    return { secure: false }
  if (!forwardedOrigin) return { error: 'CONFIG' }
  if (page && page !== forwardedOrigin) return { error: 'PAGE' }
  if (origin === forwardedOrigin) return { secure: true }

  const loopback = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\/?$/
  if (origin !== undefined && !loopback.test(origin)) return { error: 'ORIGIN' }
  if (page !== forwardedOrigin) return { error: 'REFRESH' }
  if (site !== 'same-origin' && !referer?.startsWith(forwardedOrigin + '/'))
    return { error: 'CONTEXT' }
  return { secure: true }
}
app.use(express.static('public'), express.json({ limit: '18mb' }))
function identity(req) {
  const key = req.headers.cookie?.match(/(?:^|; *)campus=([a-f0-9]+)/)?.[1],
    session = sessions.get(key)
  const me =
    session?.until > Date.now()
      ? one(
          'SELECT id,name,email,role FROM users WHERE disabled=0 AND id=?',
          session.id,
        )
      : null

  return { key, me }
}
const homeOf = (me) => '/' + me.role.toLowerCase() + '/dashboard'
app.get(['/login', '/register', '/:role/dashboard'], (req, res) => {
  res.set('Cache-Control', 'no-store')
  const { me } = identity(req)
  if (req.params.role) {
    if (!me) return res.redirect('/login')
    if (req.params.role !== me.role.toLowerCase())
      return res
        .status(403)
        .send(
          '<h1>Access denied</h1><p>This dashboard is reserved for another role.</p><a href="' +
            homeOf(me) +
            '">Return to my dashboard</a>',
        )
  } else if (me) return res.redirect(homeOf(me))
  res.sendFile(fileURLToPath(new URL('./public/index.html', import.meta.url)))
})
db.exec(`CREATE TABLE IF NOT EXISTS portal(id INTEGER PRIMARY KEY,kind TEXT,owner INTEGER,course INTEGER,ref INTEGER,payload TEXT,at INTEGER);
CREATE TABLE IF NOT EXISTS attachments(id INTEGER PRIMARY KEY,content BLOB);
CREATE INDEX IF NOT EXISTS portal_scope ON portal(kind,owner,ref);`)
function rows(where = '1', ...args) {
  return all(
    'SELECT * FROM portal WHERE ' + where + ' ORDER BY id DESC',
    ...args,
  ).map(({ payload, ...r }) => ({ ...JSON.parse(payload), ...r }))
}
function allowedFile(me, row) {
  return (
    row &&
    (me.role === 'Admin' ||
      (me.role === 'Lecturer'
        ? one(
            'SELECT id FROM courses WHERE teacher=? AND id=?',
            me.id,
            row.course,
          )
        : one(
            'SELECT student FROM roster WHERE student=? AND course=?',
            me.id,
            row.course,
          )))
  )
}
app.get('/download/:id', (req, res) => {
  const { me } = identity(req),
    r = rows("id=? AND kind='file'", Number(req.params.id))[0]
  if (!me || !allowedFile(me, r)) return res.sendStatus(403)
  res.set({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': 'attachment; filename="' + r.filename + '"',
  })
  res.send(one('SELECT content FROM attachments WHERE id=?', r.id).content)
})
function portalData(me, courses) {
  const admin = me.role === 'Admin',
    student = me.role === 'Student'
  const ids = new Set(
    courses.filter((c) => !student || c.joined).map((c) => c.id),
  )
  return rows()
    .filter((r) => {
      if (admin) return !['vote', 'photo'].includes(r.kind)
      if (['term', 'notice'].includes(r.kind)) return true
      if (['file', 'slot', 'quiz'].includes(r.kind)) return ids.has(r.course)
      if (student) return r.kind === 'poll' || r.owner === me.id
      return r.kind === 'answer' && ids.has(r.course)
    })
    .map((r) => {
      if (!admin && r.kind === 'quiz') delete r.correct
      if (r.kind === 'poll' && (admin || r.closed))
        r.counts = r.options.map(
          (_, i) =>
            one(
              "SELECT COUNT(*) n FROM portal WHERE kind='vote' AND ref=? AND json_extract(payload,'$.choice')=?",
              r.id,
              i,
            ).n,
        )
      if (r.kind === 'answer' && !student)
        r.learner = one('SELECT name FROM users WHERE id=?', r.owner)?.name
      return r
    })
}
function portalPost(me, b, res) {
  const admin = me.role === 'Admin',
    student = me.role === 'Student',
    kind = String(b.type)
  const fail = (message) => res.status(400).json({ message }),
    deny = () =>
      res
        .status(403)
        .json({ message: 'This action is unavailable for your account.' })
  const text = (k) =>
    String(b[k] ?? '')
      .trim()
      .slice(0, 4000)
  let owner = 0,
    course = 0,
    ref = 0,
    d = {},
    file
  const target = Number(b.target),
    item = rows('id=?', Number(b.ref || 0))[0]
  const exists = (k, o, r) =>
    one('SELECT id FROM portal WHERE kind=? AND owner=? AND ref=?', k, o, r)
  const term = rows("kind='term'")[0]
  const title = text('title'),
    when = text('when'),
    end = text('end')
  if (
    [
      'profile',
      'ledger',
      'term',
      'notice',
      'poll',
      'decision',
      'close',
    ].includes(kind) &&
    !admin
  )
    return deny()
  if (
    ['registerTerm', 'placement', 'review', 'vote', 'answer', 'photo'].includes(
      kind,
    ) &&
    !student
  )
    return deny()
  if (['slot', 'file', 'review', 'quiz'].includes(kind)) {
    course = Number(b.course)
    if (
      !one('SELECT id FROM courses WHERE id=?', course) ||
      !allowedFile(me, { course }) ||
      (student && kind !== 'review') ||
      (!student && kind === 'review')
    )
      return deny()
  }
  if (['profile', 'ledger'].includes(kind)) {
    if (!one("SELECT id FROM users WHERE id=? AND role='Student'", target))
      return fail('Select a student.')
    owner = target
  }
  const personal = [
    'firstName',
    'surname',
    'otherNames',
    'gender',
    'dob',
    'nationality',
    'phone',
    'emergency',
    'address',
  ]
  if (kind === 'personal') {
    if (!student) return deny()
    const prior = one(
      "SELECT id,payload FROM portal WHERE kind='profile' AND owner=?",
      me.id,
    )
    if (!prior) return fail('Please sign in again.')
    const profile = JSON.parse(prior.payload)
    for (const k of personal)
      if (Object.hasOwn(b, k)) profile[k] = text(k).slice(0, 160)
    if (
      profile.dob &&
      (!Number.isFinite(Date.parse(profile.dob)) ||
        Date.parse(profile.dob) > Date.now())
    )
      return fail('Check date of birth.')
    run(
      'UPDATE portal SET payload=? WHERE id=?',
      JSON.stringify(profile),
      prior.id,
    )
    return res.json({})
  }
  if (kind === 'profile') {
    for (const k of [
      'access',
      'registration',
      'programme',
      'campus',
      'phone',
      'year',
      'semester',
      'cgpa',
      'completed',
      'total',
    ])
      d[k] = text(k).slice(0, 160)
    if (
      ['year', 'semester', 'completed', 'total'].some(
        (k) => d[k] && !/^\d{1,4}$/.test(d[k]),
      ) ||
      (d.cgpa && !/^\d{1,2}(\.\d{1,3})?$/.test(d.cgpa)) ||
      +d.completed > +d.total
    )
      return fail('Check academic values.')
    const prior = rows("kind='profile' AND owner=?", owner)[0]
    for (const k of new Set([
      ...personal,
      'campus',
      'studyMode',
      'sponsor',
      'cgpa',
      'completed',
      'total',
      'entryYear',
    ]))
      d[k] = Object.hasOwn(b, k) ? text(k).slice(0, 160) : prior?.[k] || ''
    for (const k of ['access', 'registration']) d[k] = d[k] || prior?.[k] || ''
    for (const k of ['programme', 'year', 'semester']) d[k] = prior?.[k] || ''
    for (const k of ['access', 'registration'])
      if (
        d[k] &&
        rows("kind='profile' AND owner<>?", owner).some(
          (x) => x[k]?.toLowerCase() === d[k].toLowerCase(),
        )
      )
        return fail('This identifier is already assigned.')
  } else if (kind === 'photo') {
    owner = me.id
    const photo = String(b.photo || '')
    if (
      !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(photo) ||
      photo.length > 700000
    )
      return fail('Choose a smaller image.')
    d = { photo }
  } else if (kind === 'term') {
    if (
      !title ||
      !Number.isFinite(Date.parse(when)) ||
      !Number.isFinite(Date.parse(end)) ||
      end < when
    )
      return fail('Provide a semester name and valid date range.')
    d = { title, when, end }
  } else if (kind === 'ledger') {
    if (
      !term ||
      !title ||
      !['Charge', 'Payment'].includes(b.entry) ||
      !/^\d{1,12}$/.test(text('amount')) ||
      Number(b.amount) <= 0
    )
      return fail('Set a semester and enter a positive UGX amount.')
    ref = term.id
    const reference = text('reference').slice(0, 100)
    if (
      reference &&
      one(
        "SELECT id FROM portal WHERE kind='ledger' AND owner=? AND lower(json_extract(payload,'$.reference'))=lower(?)",
        owner,
        reference,
      )
    )
      return fail('This reference is already recorded for the student.')
    d = {
      title,
      amount: Number(b.amount),
      entry: b.entry,
      reference,
      method: text('method').slice(0, 80),
    }
  } else if (kind === 'registerTerm' || kind === 'placement') {
    owner = me.id
    ref = term?.id || 0
    if (!ref || !title)
      return fail('A semester and application details are required.')
    if (
      rows('owner=? AND kind=? AND ref=?', owner, kind, ref).some(
        (x) => x.status !== 'Returned',
      )
    )
      return fail('An application already exists.')
    d = { title, status: 'Pending' }
  } else if (kind === 'decision' || kind === 'close') {
    if (!item) return fail('Select a record.')
    if (kind === 'close' && item.kind === 'poll') item.closed = true
    else if (
      kind === 'decision' &&
      ['registerTerm', 'placement'].includes(item.kind) &&
      item.status === 'Pending' &&
      ['Approved', 'Returned'].includes(b.status)
    ) {
      item.status = b.status
      item.note = text('note')
    } else return fail('Check the request status.')
    run('UPDATE portal SET payload=? WHERE id=?', JSON.stringify(item), item.id)
    log(me.name + ' updated ' + item.kind)
    return res.json({})
  } else if (kind === 'notice') {
    if (!title) return fail('Enter a message.')
    d = { title }
  } else if (kind === 'slot') {
    if (
      !['Class', 'Exam'].includes(b.category) ||
      !title ||
      !Number.isFinite(Date.parse(when)) ||
      !Number.isFinite(Date.parse(end)) ||
      end <= when
    )
      return fail('Check the venue and times.')
    d = { title, when, end, category: b.category }
  } else if (kind === 'file') {
    const filename = text('filename')
      .replace(/[^A-Za-z0-9_. -]/g, '_')
      .slice(-140)
    file = Buffer.from(String(b.content || ''), 'base64')
    if (
      !/\.(pdf|docx|pptx|xlsx|txt|mp4)$/i.test(filename) ||
      !file.length ||
      file.length > 12582912
    )
      return fail('Use PDF, Office, TXT or MP4 up to 12 MB.')
    d = { filename, title: title || filename }
  } else if (kind === 'review') {
    owner = me.id
    ref = term?.id || 0
    if (
      ![1, 2, 3, 4, 5].includes(+b.rating) ||
      one(
        "SELECT id FROM portal WHERE owner=? AND course=? AND kind='review' AND ref=?",
        owner,
        course,
        ref,
      )
    )
      return fail('Choose 1–5 stars. One evaluation per course per semester.')
    d = { title, rating: +b.rating }
  } else if (kind === 'poll' || kind === 'quiz') {
    const options = text('options')
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean)
    if (
      !title ||
      options.length < 2 ||
      options.length > 12 ||
      new Set(options).size !== options.length
    )
      return fail('Enter 2–12 distinct options, one per line.')
    d = { title, options }
    if (kind === 'quiz') {
      const correct = Number(b.correct) - 1
      if (!Number.isInteger(correct) || !options[correct])
        return fail('Check the correct option number.')
      d.correct = correct
    }
  } else if (kind === 'vote' || kind === 'answer') {
    owner = me.id
    ref = item?.id
    if (
      !item ||
      item.kind !== (kind === 'vote' ? 'poll' : 'quiz') ||
      item.closed ||
      exists(kind, owner, ref)
    )
      return fail('Unavailable or already submitted.')
    const choice = Number(b.choice)
    if (!Number.isInteger(choice) || !item.options[choice])
      return fail('Select an option.')
    d = { choice }
    if (kind === 'answer') {
      if (!allowedFile(me, item)) return deny()
      course = item.course
      d.score = choice === item.correct ? 100 : 0
    }
  } else return deny()
  db.exec('BEGIN')
  try {
    if (['photo', 'profile'].includes(kind))
      run('DELETE FROM portal WHERE kind=? AND owner=?', kind, owner)
    const id = run(
      'INSERT INTO portal(kind,owner,course,ref,payload,at) VALUES(?,?,?,?,?,?)',
      kind,
      owner,
      course,
      ref,
      JSON.stringify(d),
      Date.now(),
    ).lastInsertRowid
    if (file) run('INSERT INTO attachments VALUES(?,?)', id, file)
    if (!student) log(me.name + ' · ' + kind)
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  return res.json({})
}

db.exec(`
CREATE TABLE IF NOT EXISTS admissions(student INTEGER,term INTEGER,programme INTEGER,level INTEGER,semester INTEGER,intake TEXT,PRIMARY KEY(student,term));
CREATE TABLE IF NOT EXISTS blocks(course INTEGER PRIMARY KEY,unit INTEGER,term INTEGER,programme INTEGER,level INTEGER,semester INTEGER,start TEXT,finish TEXT,credits INTEGER,code TEXT,optional INTEGER);
CREATE TABLE IF NOT EXISTS requests(student INTEGER,term INTEGER,choices TEXT,status TEXT,note TEXT,PRIMARY KEY(student,term));`)
const currentTerm = () => rows("kind='term'")[0]
function syncStudent(id) {
  if (!one("SELECT id FROM users WHERE id=? AND role='Student'", id)) return
  const row = one(
    "SELECT id,payload FROM portal WHERE kind='profile' AND owner=? ORDER BY id DESC LIMIT 1",
    id,
  )
  const p = row ? JSON.parse(row.payload) : {}
  const first = one(
    "SELECT a.*,json_extract(t.payload,'$.when') begins FROM admissions a JOIN portal t ON t.id=a.term WHERE student=? ORDER BY a.term LIMIT 1",
    id,
  )
  function allocate(k, prefix) {
    let value = prefix + String(id).padStart(6, '0'),
      n = 0
    while (
      one(
        "SELECT 1 FROM portal WHERE kind='profile' AND owner<>? AND lower(json_extract(payload,?))=lower(?)",
        id,
        '$.' + k,
        value,
      )
    )
      value = prefix + String(id).padStart(6, '0') + '-' + ++n
    return value
  }
  if (!p.access) p.access = allocate('access', 'CL-')
  if (first && !p.registration)
    p.registration = allocate(
      'registration',
      'REG-' + first.begins.slice(0, 4) + '-',
    )
  const data = JSON.stringify(p)
  if (!row)
    run(
      "INSERT INTO portal(kind,owner,course,ref,payload,at) VALUES('profile',?,0,0,?,?)",
      id,
      data,
      Date.now(),
    )
  else if (data !== row.payload)
    run('UPDATE portal SET payload=? WHERE id=?', data, row.id)
}
db.exec('BEGIN')
try {
  for (const u of all("SELECT id FROM users WHERE role='Student'"))
    syncStudent(u.id)
  db.exec('COMMIT')
} catch (e) {
  db.exec('ROLLBACK')
  throw e
}
function enrollmentHistory(me) {
  if (me.role === 'Lecturer') return []
  return all(
    `SELECT a.*,p.title,d.title department,f.title faculty,r.status,
 json_extract(t.payload,'$.title') termTitle,json_extract(t.payload,'$.when') starts
 FROM admissions a JOIN units p ON p.id=a.programme
 LEFT JOIN units d ON d.id=p.parent LEFT JOIN units f ON f.id=d.parent
 JOIN portal t ON t.id=a.term LEFT JOIN requests r ON r.student=a.student AND r.term=a.term
 WHERE ? OR a.student=? ORDER BY a.term DESC`,
    +(me.role === 'Admin'),
    me.id,
  )
}

function moduleData(me) {
  const term = currentTerm()?.id || 0,
    admin = me.role === 'Admin',
    student = me.role === 'Student'
  const admissions = all(
    'SELECT a.*,u.title FROM admissions a JOIN units u ON u.id=a.programme WHERE term=? AND (? OR student=?)',
    term,
    +admin,
    student ? me.id : -1,
  )
  const requests = all(
    'SELECT * FROM requests WHERE term=? AND (? OR student=?)',
    term,
    +admin,
    student ? me.id : -1,
  ).map((x) => ({ ...x, choices: JSON.parse(x.choices) }))
  const blocks = all(
    'SELECT b.*,c.title,c.teacher,u.name lecturer,p.title programmeName FROM blocks b JOIN courses c ON c.id=b.course JOIN users u ON u.id=c.teacher JOIN units p ON p.id=b.programme WHERE b.term=? ORDER BY start',
    term,
  ).filter(
    (x) =>
      admin ||
      (student
        ? one(
            'SELECT 1 FROM roster WHERE course=? AND student=?',
            x.course,
            me.id,
          ) ||
          admissions.some(
            (a) =>
              a.programme === x.programme &&
              a.level === x.level &&
              a.semester === x.semester,
          )
        : x.teacher === me.id),
  )
  return { admissions, requests, blocks }
}
db.exec(`
CREATE TABLE IF NOT EXISTS rules(term INTEGER,programme INTEGER,fee INTEGER,threshold INTEGER,weight INTEGER,pass INTEGER,scale TEXT,semesters INTEGER,years INTEGER,PRIMARY KEY(term,programme));
CREATE TABLE IF NOT EXISTS invoiced(term INTEGER,student INTEGER,entry INTEGER,PRIMARY KEY(term,student));
CREATE TABLE IF NOT EXISTS marks(course INTEGER,student INTEGER,cw REAL,exam REAL,total REAL,letter TEXT,points REAL,passed INTEGER,state TEXT,comment TEXT,PRIMARY KEY(course,student));
CREATE TABLE IF NOT EXISTS attendance(course INTEGER,student INTEGER,day TEXT,status TEXT,PRIMARY KEY(course,student,day));
CREATE TABLE IF NOT EXISTS bulletins(id INTEGER PRIMARY KEY,course INTEGER,body TEXT,at INTEGER);`)
function atom(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    fn()
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
function bill(student, term) {
  const rule = one(
    "SELECT r.* FROM rules r JOIN admissions a USING(term,programme) JOIN requests q USING(student,term) WHERE a.student=? AND a.term=? AND q.status='Approved'",
    student,
    term,
  )
  if (
    !rule ||
    !rule.fee ||
    one('SELECT entry FROM invoiced WHERE term=? AND student=?', term, student)
  )
    return
  if (
    one(
      "SELECT id FROM portal WHERE kind='ledger' AND owner=? AND ref=? AND json_extract(payload,'$.entry')='Charge'",
      student,
      term,
    )
  )
    return
  const entry = run(
    "INSERT INTO portal(kind,owner,course,ref,payload,at) VALUES('ledger',?,0,?,?,?)",
    student,
    term,
    JSON.stringify({
      entry: 'Charge',
      amount: rule.fee,
      title: 'Programme tuition',
      reference: 'INV-' + term + '-' + student,
    }),
    Date.now(),
  ).lastInsertRowid
  run('INSERT INTO invoiced VALUES(?,?,?)', term, student, entry)
}
function clearance(student, term) {
  const r = one(
    'SELECT r.* FROM rules r JOIN admissions a USING(term,programme) WHERE student=? AND a.term=?',
    student,
    term,
  )
  const registered = !!one(
    "SELECT 1 FROM requests WHERE student=? AND term=? AND status='Approved'",
    student,
    term,
  )
  const ledger = rows("kind='ledger' AND owner=?", student)
  let due = 0,
    paid = 0,
    charges = 0
  for (const x of ledger) {
    if (x.ref < term) due += x.entry === 'Charge' ? x.amount : -x.amount
    if (x.ref === term) {
      if (x.entry === 'Charge') charges += x.amount
      else paid += x.amount
    }
  }
  due = Math.max(0, due + charges)
  const required = r ? Math.ceil((due * r.threshold) / 100) : null
  const invoice = one(
    'SELECT entry FROM invoiced WHERE student=? AND term=?',
    student,
    term,
  )
  const needsReview = !!(r?.fee && registered && !invoice)
  const reason = !registered
    ? 'Registration not approved'
    : !r
      ? 'Programme policy missing'
      : needsReview
        ? 'Existing charges need administrator review'
        : paid < required
          ? 'Payment threshold unmet'
          : 'Eligible'
  return {
    student,
    registered,
    threshold: r?.threshold,
    invoice: invoice?.entry,
    needsReview,
    charges,
    paid,
    required,
    due,
    reason,
    eligible: reason === 'Eligible',
  }
}
function academicData(me, courses) {
  const term = currentTerm()?.id || 0,
    admin = me.role === 'Admin',
    student = me.role === 'Student',
    ids = new Set(courses.map((c) => c.id))
  const grades = all(
    `SELECT m.*,b.unit,b.programme,b.credits,b.code,b.term,c.title FROM marks m JOIN blocks b ON b.course=m.course JOIN courses c ON c.id=m.course ORDER BY b.term,b.start`,
  ).filter(
    (x) =>
      admin ||
      (student
        ? x.student === me.id && x.state === 'Released'
        : ids.has(x.course)),
  )
  const plans = student
    ? []
    : all('SELECT * FROM rules')
        .filter(
          (r) =>
            admin ||
            courses.some(
              (c) => c.block?.term === r.term && c.programme === r.programme,
            ),
        )
        .map((r) =>
          admin
            ? r
            : {
                term: r.term,
                programme: r.programme,
                weight: r.weight,
                pass: r.pass,
                scale: r.scale,
              },
        )
  const roll = all('SELECT * FROM attendance ORDER BY day DESC').filter(
    (x) => admin || (student ? x.student === me.id : ids.has(x.course)),
  )
  const news = all('SELECT * FROM bulletins ORDER BY id DESC').filter(
    (x) => admin || ids.has(x.course),
  )
  const permits = admin
    ? all('SELECT student FROM admissions WHERE term=?', term).map((x) =>
        clearance(x.student, term),
      )
    : student
      ? [clearance(me.id, term)]
      : []
  const paths = []
  if (admin || student) {
    for (const a of all(
      'SELECT a.*,u.title programmeName FROM admissions a JOIN units u ON u.id=a.programme WHERE (? OR student=?) ORDER BY term DESC',
      +admin,
      student ? me.id : -1,
    )) {
      if (paths.some((x) => x.student === a.student)) continue
      const rule = one(
        'SELECT * FROM rules WHERE term=? AND programme=?',
        a.term,
        a.programme,
      )
      const units = new Map()
      const list = all(
        'SELECT b.*,m.state,m.passed FROM roster r JOIN blocks b ON b.course=r.course LEFT JOIN marks m ON m.course=b.course AND m.student=r.student WHERE r.student=? AND b.programme=? ORDER BY b.term,b.start',
        a.student,
        a.programme,
      )
      for (const x of list) if (x.state === 'Released') units.set(x.unit, x)
      const failed = [...units.values()].filter((x) => !x.passed)
      const waiting = list.some((x) => x.state !== 'Released')
      const complete = units.size - failed.length
      const next =
        rule && a.semester >= rule.semesters
          ? { level: a.level + 1, semester: 1 }
          : { level: a.level, semester: a.semester + 1 }
      const reg = one(
        "SELECT 1 FROM requests WHERE student=? AND term=? AND status='Approved'",
        a.student,
        a.term,
      )
      const status = !reg
        ? 'Registration pending'
        : !list.length || waiting
          ? 'Awaiting results'
          : failed.length
            ? 'Retake required'
            : !rule
              ? 'Policy missing'
              : next.level > rule.years
                ? 'Completion review'
                : 'Ready to progress'
      paths.push({
        ...a,
        status,
        next,
        complete,
        failed: failed.map((x) => ({ unit: x.unit, code: x.code })),
      })
    }
  }
  return { grades, plans, roll, news, permits, paths }
}
function manageAcademic(me, b, res) {
  const admin = me.role === 'Admin',
    staff = admin || me.role === 'Lecturer',
    term =
      b.operation === 'policy' && b.term
        ? Number(b.term)
        : currentTerm()?.id || 0
  const fail = (message) => res.status(400).json({ message }),
    deny = () =>
      res
        .status(403)
        .json({ message: 'Not authorized for this class or action.' })
  if (!staff) return deny()
  const course = Number(b.course || 0),
    student = Number(b.student || 0),
    programme = Number(b.programme || 0),
    comment = String(b.comment || '')
      .trim()
      .slice(0, 1500)
  const action = b.operation
  if (
    ['policy', 'verify', 'release', 'return', 'advance', 'retake'].includes(
      action,
    ) &&
    !admin
  )
    return deny()
  if (action === 'policy') {
    if (
      !one("SELECT id FROM portal WHERE kind='term' AND id=?", term) ||
      !one("SELECT id FROM units WHERE kind='Programme' AND id=?", programme)
    )
      return fail('Set up a semester and programme first.')
    const keys = ['fee', 'threshold', 'weight', 'pass', 'semesters', 'years']
    if (keys.some((k) => !/^\d{1,12}$/.test(String(b[k]))))
      return fail('Enter whole numbers in every field.')
    const [fee, threshold, weight, pass, semesters, years] = keys.map((k) =>
      Number(b[k]),
    )
    if (
      threshold > 100 ||
      weight > 100 ||
      pass < 1 ||
      pass > 100 ||
      semesters < 1 ||
      semesters > 4 ||
      years < 1 ||
      years > 12
    )
      return fail('Check the percentages or programme length.')
    const scale = String(b.scale)
      .trim()
      .split(',')
      .map((row) =>
        row
          .trim()
          .split(':')
          .map((x) => x.trim()),
      )
    if (
      scale.some(
        ([min, label, point, ...rest]) =>
          rest.length ||
          !/^\d+$/.test(min) ||
          +min > 100 ||
          !label ||
          !/^\d+(\.\d+)?$/.test(point) ||
          +point > 100,
      ) ||
      +scale.at(-1)[0] !== 0 ||
      scale.some(
        (x, i) => i && (+scale[i - 1][0] <= +x[0] || +scale[i - 1][2] < +x[2]),
      )
    )
      return fail('Use descending minimum:letter:points bands ending at 0.')
    const old = one(
      'SELECT * FROM rules WHERE term=? AND programme=?',
      term,
      programme,
    )
    if (
      old &&
      one(
        'SELECT 1 FROM marks m JOIN blocks b ON m.course=b.course WHERE term=? AND programme=?',
        term,
        programme,
      )
    )
      return fail('Policy locked because grading has started.')
    if (
      old &&
      old.fee !== fee &&
      one(
        'SELECT 1 FROM invoiced JOIN admissions USING(student,term) WHERE term=? AND programme=?',
        term,
        programme,
      )
    )
      return fail('Tuition is locked after invoicing.')
    atom(() => {
      run(
        'INSERT OR REPLACE INTO rules VALUES(?,?,?,?,?,?,?,?,?)',
        term,
        programme,
        fee,
        threshold,
        weight,
        pass,
        JSON.stringify(scale),
        semesters,
        years,
      )
      for (const u of all(
        'SELECT student FROM admissions WHERE term=? AND programme=?',
        term,
        programme,
      ))
        bill(u.student, term)
    })
  } else if (action === 'verify') {
    const p = clearance(student, term)
    if (!p.needsReview || !p.charges)
      return fail('Review existing charges first.')
    run('INSERT INTO invoiced VALUES(?,?,0)', term, student)
  } else if (action === 'advance') {
    const p = academicData(me, []).paths.find((x) => x.student === student)
    if (!p || p.status !== 'Ready to progress' || p.term >= term)
      return fail(
        'Start the next semester after all required results are released.',
      )
    run(
      'INSERT INTO admissions VALUES(?,?,?,?,?,?)',
      student,
      term,
      p.programme,
      p.next.level,
      p.next.semester,
      p.intake,
    )
  } else {
    const c = one('SELECT * FROM courses WHERE id=?', course)
    if (!c || (!admin && c.teacher !== me.id)) return deny()
    const block = one('SELECT * FROM blocks WHERE course=?', course)
    const learner = one(
      'SELECT 1 FROM roster WHERE course=? AND student=?',
      course,
      student,
    )
    if (action === 'notice') {
      if (!comment) return fail('Enter a class announcement.')
      run(
        'INSERT INTO bulletins(course,body,at) VALUES(?,?,?)',
        course,
        comment,
        Date.now(),
      )
    } else if (action === 'attendance') {
      const day = String(b.day)
      if (
        !/^\d{4}-\d\d-\d\d$/.test(day) ||
        !Number.isFinite(Date.parse(day)) ||
        new Date(day).toISOString().slice(0, 10) !== day ||
        day > new Date(Date.now() + 10800000).toISOString().slice(0, 10) ||
        (block && (day < block.start || day > block.finish))
      )
        return fail(
          'Use a valid teaching day within the block, no later than today.',
        )
      const members = all('SELECT student FROM roster WHERE course=?', course)
      if (
        !members.length ||
        members.some(
          (m) =>
            !['Present', 'Absent', 'Late', 'Excused'].includes(
              b['s' + m.student],
            ),
        )
      )
        return fail('Mark every student before saving.')
      atom(() => {
        for (const m of members)
          run(
            'INSERT OR REPLACE INTO attendance VALUES(?,?,?,?)',
            course,
            m.student,
            day,
            b['s' + m.student],
          )
      })
    } else if (action === 'retake') {
      const p = academicData(me, []).paths.find((x) => x.student === student)
      if (
        !block ||
        block.term !== term ||
        p?.term !== term ||
        block.programme !== p.programme ||
        !p.failed.some((x) => x.unit === block.unit) ||
        learner ||
        !one(
          "SELECT 1 FROM requests WHERE student=? AND term=? AND status='Approved'",
          student,
          term,
        )
      )
        return fail(
          'Choose a matching failed unit after approving the new semester registration.',
        )
      if (
        one(
          'SELECT 1 FROM roster r JOIN blocks b USING(course) WHERE student=? AND term=? AND (unit=? OR (start<=? AND finish>=?))',
          student,
          term,
          block.unit,
          block.finish,
          block.start,
        )
      )
        return fail('Retake overlaps another registered block.')
      atom(() => {
        run('INSERT INTO roster VALUES(?,?)', course, student)
        run(
          "UPDATE requests SET choices=json_insert(choices,'$[#]',?) WHERE student=? AND term=?",
          course,
          student,
          term,
        )
      })
    } else {
      if (!block || !learner) return deny()
      const old = one(
        'SELECT * FROM marks WHERE course=? AND student=?',
        course,
        student,
      )
      if (action === 'release' || action === 'return') {
        if (old?.state !== 'Submitted' || (action === 'return' && !comment))
          return fail(
            'Review a submitted result. Feedback is required for returns.',
          )
        run(
          'UPDATE marks SET state=?,comment=? WHERE course=? AND student=?',
          action === 'release' ? 'Released' : 'Returned',
          comment,
          course,
          student,
        )
      } else if (action === 'marks') {
        if (['Released', 'Submitted'].includes(old?.state))
          return fail('This result is locked.')
        const rule = one(
          'SELECT * FROM rules WHERE term=? AND programme=?',
          block.term,
          block.programme,
        )
        if (!rule) return fail('Set the programme grading policy first.')
        if (
          [b.cw, b.exam].some(
            (x) => !/^\d+(\.\d{1,2})?$/.test(String(x)) || +x > 100,
          )
        )
          return fail('Enter both marks from 0 to 100.')
        const total =
          Math.round(
            +b.cw * rule.weight + +b.exam * (100 - rule.weight) + 1e-7,
          ) / 100
        const [, letter, points] = JSON.parse(rule.scale).find(
          ([n]) => total >= +n,
        )
        run(
          'INSERT OR REPLACE INTO marks VALUES(?,?,?,?,?,?,?,?,?,?)',
          course,
          student,
          +b.cw,
          +b.exam,
          total,
          letter,
          +points,
          +(total >= rule.pass),
          b.submit === 'yes' ? 'Submitted' : 'Draft',
          comment,
        )
      } else return deny()
    }
  }
  log(
    me.name +
      ' · ' +
      action +
      ' · ' +
      (course || programme || term) +
      ' / ' +
      student,
  )
  return res.json({})
}

function modular(me, b, res) {
  const term = currentTerm(),
    admin = me.role === 'Admin',
    fail = (message) => res.status(400).json({ message })
  if (!term) return fail('Start a semester in Student records first.')
  const student = admin ? Number(b.student || 0) : me.id,
    programme = Number(b.programme || 0),
    level = Number(b.level),
    semester = Number(b.semester)
  const cohort = [term.id, programme, level, semester]
  const lock = one(
    "SELECT * FROM requests WHERE student=? AND term=? AND status IN ('Pending','Approved')",
    student,
    term.id,
  )
  const validStudent = one(
    "SELECT id FROM users WHERE role='Student' AND disabled=0 AND id=?",
    student,
  )
  const validCohort =
    one("SELECT id FROM units WHERE id=? AND kind='Programme'", programme) &&
    Number.isInteger(level) &&
    level > 0 &&
    level <= 12 &&
    Number.isInteger(semester) &&
    semester > 0 &&
    semester <= 4
  if (admin && b.action === 'admit') {
    if (!validStudent || !validCohort || !String(b.intake || '').trim())
      return fail('Select a student, programme, intake, year and semester.')
    if (lock)
      return fail(
        'Return a pending request before changing programme. Approved records are locked.',
      )
    run(
      'INSERT OR REPLACE INTO admissions VALUES(?,?,?,?,?,?)',
      student,
      ...cohort,
      String(b.intake).trim().slice(0, 80),
    )
    syncStudent(student)
  } else if (admin && b.action === 'block') {
    const unit = one(
      'SELECT * FROM courses WHERE id=? AND NOT EXISTS(SELECT 1 FROM blocks WHERE course=courses.id)',
      Number(b.unit),
    )
    const { start, finish } = b,
      teacher = Number(b.teacher),
      code = String(b.code || '')
        .trim()
        .toUpperCase(),
      credits = Number(b.credits)
    if (
      !unit ||
      !validCohort ||
      (unit.programme && unit.programme !== programme) ||
      !code ||
      !Number.isInteger(credits) ||
      credits < 1 ||
      credits > 100
    )
      return fail('Check the unit, programme, code and credit units.')
    if (
      !one(
        "SELECT id FROM users WHERE role='Lecturer' AND disabled=0 AND id=?",
        teacher,
      )
    )
      return fail('Select an active lecturer.')
    if (
      ![start, finish].every(
        (v) =>
          /^\d{4}-\d\d-\d\d$/.test(v) &&
          Number.isFinite(Date.parse(v)) &&
          new Date(v).toISOString().slice(0, 10) === v,
      ) ||
      start > finish ||
      start < term.when ||
      finish > term.end
    )
      return fail('Use valid dates within the current semester.')
    const edit = Number(b.edit || 0)
    const existing = one(
      'SELECT * FROM blocks WHERE course=? AND term=?',
      edit,
      term.id,
    )
    if (edit && !existing) return fail('Unknown block.')
    if (
      existing &&
      (existing.unit !== unit.id ||
        existing.programme !== programme ||
        existing.level !== level ||
        existing.semester !== semester)
    )
      return fail('Only dates, lecturer, credits, code and type can be edited.')
    if (
      one(
        "SELECT 1 FROM requests r JOIN admissions a ON a.student=r.student AND a.term=r.term WHERE a.term=? AND programme=? AND level=? AND semester=? AND status IN ('Pending','Approved')",
        ...cohort,
      )
    )
      return fail(
        'Schedule locked after registration. Return pending requests first.',
      )
    if (
      one(
        'SELECT 1 FROM blocks WHERE term=? AND programme=? AND level=? AND semester=? AND course<>? AND (unit=? OR code=? OR (start<=? AND finish>=?))',
        ...cohort,
        edit,
        unit.id,
        code,
        finish,
        start,
      )
    )
      return fail(
        'Duplicate unit, duplicate code or overlapping teaching dates for this programme year.',
      )
    if (
      existing &&
      rows("kind='slot' AND course=?", edit).some(
        (s) => s.when.slice(0, 10) < start || s.end.slice(0, 10) > finish,
      )
    )
      return fail('Existing classes or exams fall outside those dates.')
    const title =
      unit.title +
      ' · ' +
      term.title +
      ' · Y' +
      level +
      ' S' +
      semester +
      ' · ' +
      code
    if (one('SELECT id FROM courses WHERE title=? AND id<>?', title, edit))
      return fail('Use a unique offering code.')
    db.exec('BEGIN')
    try {
      const id =
        edit ||
        run(
          'INSERT INTO courses(title,teacher,programme) VALUES(?,?,?)',
          title,
          teacher,
          programme,
        ).lastInsertRowid
      if (edit)
        run(
          'UPDATE courses SET title=?,teacher=? WHERE id=?',
          title,
          teacher,
          id,
        )
      run(
        'INSERT OR REPLACE INTO blocks VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        id,
        unit.id,
        ...cohort,
        start,
        finish,
        credits,
        code,
        +(b.optional === 'yes'),
      )
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  } else if (me.role === 'Student' && b.action === 'requestBlocks') {
    const { blocks } = moduleData(me)
    if (lock || !blocks.length)
      return fail('No available modules or already submitted.')
    const choices = blocks
      .filter((x) => !x.optional || b.choices?.includes(x.course))
      .map((x) => x.course)
    if (!choices.length) return fail('Choose at least one module.')
    run(
      "INSERT OR REPLACE INTO requests VALUES(?,?,?,'Pending','')",
      student,
      term.id,
      JSON.stringify(choices),
    )
  } else if (admin && b.action === 'reviewBlocks') {
    if (
      !validStudent ||
      lock?.status !== 'Pending' ||
      !['Approved', 'Returned'].includes(b.status)
    )
      return fail('Check the student and request status.')
    db.exec('BEGIN')
    try {
      if (b.status === 'Approved')
        for (const id of JSON.parse(lock.choices))
          run('INSERT OR IGNORE INTO roster VALUES(?,?)', id, student)
      run(
        'UPDATE requests SET status=?,note=? WHERE student=? AND term=?',
        b.status,
        String(b.note || '').slice(0, 500),
        student,
        term.id,
      )
      if (b.status === 'Approved') bill(student, term.id)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  } else return res.sendStatus(403)
  log(
    me.name +
      ' · ' +
      {
        block: 'Scheduled module',
        admit: 'Programme enrollment',
        requestBlocks: 'Registration submitted',
        reviewBlocks: 'Registration ' + b.status,
      }[b.action],
  )
  res.json({})
}

const settings = adminTools({
  db,
  databasePath,
  one,
  all,
  run,
  atom,
  log,
  sessions,
  verify(id, password) {
    const user = one(
      "SELECT salt,hash FROM users WHERE id=? AND role='Admin' AND disabled=0",
      id,
    )
    return (
      user &&
      typeof password === 'string' &&
      timingSafeEqual(
        scryptSync(password, user.salt, 64),
        Buffer.from(user.hash, 'hex'),
      )
    )
  },
})

app.all('/api', (req, res) => {
  res.set('Cache-Control', 'no-store')
  const fail = (message) => res.status(400).json({ message })
  const { key, me } = identity(req)
  const setup = !one('SELECT id FROM users LIMIT 1'),
    admin = me?.role === 'Admin',
    student = me?.role === 'Student'
  const visible = () =>
    admin
      ? all('SELECT * FROM courses')
      : student
        ? all(
            'SELECT c.*,r.student AS joined FROM courses c LEFT JOIN roster r ON r.course=c.id AND r.student=?',
            me.id,
          )
        : all('SELECT * FROM courses WHERE teacher=?', me.id)
  if (req.method === 'GET') {
    const site = settings.site()
    if (!me) return res.json({ setup, site })
    const courses = visible().filter((c) => !student || c.joined)
    for (const c of courses) {
      if (me.role !== 'Student')
        c.learners = all(
          `SELECT u.id,u.name,u.email,json_extract(p.payload,'$.access') number FROM users u JOIN roster r ON r.student=u.id LEFT JOIN portal p ON p.kind='profile' AND p.owner=u.id WHERE r.course=? ORDER BY u.name`,
          c.id,
        )
      c.block = one('SELECT * FROM blocks WHERE course=?', c.id)
      c.lecturer = one('SELECT name FROM users WHERE id=?', c.teacher)?.name
      c.count = one('SELECT COUNT(*) n FROM roster WHERE course=?', c.id).n
      c.posts =
        student && !c.joined
          ? []
          : all('SELECT * FROM posts WHERE course=? ORDER BY id DESC', c.id)
      for (const p of c.posts)
        p.work = all(
          'SELECT w.*,u.name FROM work w JOIN users u ON u.id=w.student WHERE post=? AND (?=1 OR student=?)',
          p.id,
          student ? 0 : 1,
          me.id,
        )
    }
    return res.json({
      me,
      site,
      courses,
      ...moduleData(me),
      academic: academicData(me, courses),
      history: enrollmentHistory(me),
      portal: portalData(me, courses),
      units: all('SELECT * FROM units ORDER BY title'),
      events: admin ? all('SELECT * FROM events ORDER BY id DESC LIMIT 6') : [],
      roster: admin ? all('SELECT * FROM roster') : [],
      users: admin
        ? all('SELECT id,name,email,role,disabled FROM users ORDER BY name')
        : [],
    })
  }
  if (req.method !== 'POST' || !req.is('application/json'))
    return fail('Expected a JSON POST request.')
  const source = checkWriteOrigin(req)
  if (source.error)
    return fail(
      'Reopen CampusLearn in its own browser tab and refresh. [' + source.error + ']',
    )
  const { action, password = '', role, kind } = req.body
  const field = (k) => String(req.body[k] ?? '').trim()
  const email = field('email').toLowerCase(),
    name = field('name'),
    id = Number(field('id')),
    body = field('body')
  if (action === 'logout') {
    sessions.delete(key)
    res.clearCookie('campus')
    return res.json({})
  }
  if (action === 'register' && !settings.site().signup)
    return res
      .status(403)
      .json({
        message:
          'Student self-registration is closed. Contact an administrator.',
      })
  if (['login', 'register', 'setup'].includes(action)) {
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      typeof password !== 'string' ||
      password.length < 8
    )
      return fail('Enter an email and at least 8 password characters.')
    let u = one('SELECT * FROM users WHERE email=?', email)
    if (action === 'login') {
      if (
        !u ||
        u.disabled ||
        !timingSafeEqual(
          scryptSync(password, u.salt, 64),
          Buffer.from(u.hash, 'hex'),
        )
      )
        return fail('Check your email and password.')
    } else {
      if (!name || u || setup !== (action === 'setup'))
        return fail('Check your name, use a new email or refresh the page.')
      const salt = token()
      u = {
        id: run(
          'INSERT INTO users(name,email,role,salt,hash) VALUES(?,?,?,?,?)',
          name,
          email,
          setup ? 'Admin' : 'Student',
          salt,
          scryptSync(password, salt, 64).toString('hex'),
        ).lastInsertRowid,
      }
    }
    syncStudent(u.id)
    if (action !== 'login') log(name + ' registered')
    sessions.delete(key)
    const sid = token()
    sessions.set(sid, { id: u.id, until: Date.now() + 28800000 })
    res.cookie('campus', sid, {
      httpOnly: true,
      secure: source.secure,
      sameSite: 'strict',
      maxAge: 28800000,
    })
    return res.json({})
  }
  if (!me) return fail('Please refresh and sign in.')
  if (action === 'settings') return settings.manage(me, key, req.body, res)
  if (action === 'academic') return manageAcademic(me, req.body, res)
  if (['admit', 'block', 'requestBlocks', 'reviewBlocks'].includes(action))
    return modular(me, req.body, res)
  if (
    ['join', 'roster'].includes(action) ||
    (action === 'portal' && req.body.type === 'registerTerm')
  )
    return res
      .status(403)
      .json({ message: 'Use programme and module registration.' })
  if (action === 'update' && one('SELECT 1 FROM blocks WHERE course=?', id))
    return fail('Edit this offering under Modules.')
  if (action === 'portal' && req.body.type === 'slot') {
    const x = one(
      'SELECT * FROM blocks WHERE course=?',
      Number(req.body.course),
    )
    if (
      x &&
      (field('when').slice(0, 10) < x.start ||
        field('end').slice(0, 10) > x.finish)
    )
      return fail('Schedule classes and exams within the module dates.')
  }
  if (action === 'portal') return portalPost(me, req.body, res)
  const permitted = { Student: ['join', 'submit'], Lecturer: ['grade', 'post'] }
  if (!admin && !permitted[me.role]?.includes(action))
    return res.status(403).json({ message: 'Access denied.' })
  const c = visible().find((x) => x.id === id)
  if (!admin && (!c || (action === 'submit' && !c.joined)))
    return res.status(403).json({ message: 'Course access denied.' })
  const parent = Number(field('parent')),
    teacher = Number(field('teacher')),
    programme = Number(field('programme'))
  const member = one('SELECT * FROM users WHERE id=?', id)
  if (admin && action === 'unit' && body) {
    const levels = ['Faculty', 'Department', 'Programme'],
      level = levels.indexOf(kind)
    if (
      level < 0 ||
      (level === 0
        ? parent !== 0
        : !one(
            'SELECT id FROM units WHERE id=? AND kind=?',
            parent,
            levels[level - 1],
          ))
    )
      return fail('Choose a valid parent.')
    const names = (kind === 'Department' ? body.split(/\r?\n/) : [body])
      .map((name) => name.trim())
      .filter(Boolean)
    if (
      !names.length ||
      names.length > 100 ||
      names.some((n) => n.length > 160 || /[\r\n]/.test(n))
    )
      return fail('Use 1–100 names, each up to 160 characters.')
    const seen = new Set(
      all(
        'SELECT title FROM units WHERE kind=? AND parent=?',
        kind,
        parent,
      ).map((u) => u.title.toLowerCase()),
    )
    for (const name of names) {
      const key = name.toLowerCase()
      if (seen.has(key))
        return fail('Duplicate name: ' + name + '. Nothing was added.')
      seen.add(key)
    }
    atom(() => {
      for (const name of names) {
        run(
          'INSERT INTO units(kind,parent,title) VALUES(?,?,?)',
          kind,
          parent,
          name,
        )
        log('Added ' + kind.toLowerCase() + ': ' + name)
      }
    })
  } else if (admin && ['add', 'edit'].includes(action)) {
    if (
      !name ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      !['Admin', 'Student', 'Lecturer'].includes(role)
    )
      return fail('Check account details.')
    if (
      one(
        'SELECT id FROM users WHERE email=? AND id<>?',
        email,
        action === 'edit' ? id : 0,
      )
    )
      return fail('Email already registered.')
    if (action === 'add') {
      if (typeof password !== 'string' || password.length < 8)
        return fail('Use at least 8 characters.')
      const salt = token()
      run(
        'INSERT INTO users(name,email,role,salt,hash) VALUES(?,?,?,?,?)',
        name,
        email,
        role,
        salt,
        scryptSync(password, salt, 64).toString('hex'),
      )
    } else {
      if (!member || (id === me.id && role !== me.role))
        return fail('Cannot change your own role.')
      if (
        role !== 'Lecturer' &&
        one('SELECT id FROM courses WHERE teacher=?', id)
      )
        return fail('Reassign courses first.')
      if (
        role !== 'Student' &&
        (one('SELECT student FROM roster WHERE student=?', id) ||
          one('SELECT student FROM admissions WHERE student=?', id))
      )
        return fail('Keep enrolled students separate from staff accounts.')
      run(
        'UPDATE users SET name=?,email=?,role=? WHERE id=?',
        name,
        email,
        role,
        id,
      )
    }
    if (role === 'Student')
      syncStudent(one('SELECT id FROM users WHERE email=?', email).id)
    log(
      (action === 'add' ? 'Added ' : 'Updated ') +
        role.toLowerCase() +
        ': ' +
        name,
    )
  } else if (admin && action === 'toggle' && member && id !== me.id) {
    run('UPDATE users SET disabled=1-disabled WHERE id=?', id)
    for (const [k, v] of sessions) if (v.id === id) sessions.delete(k)
    log((member.disabled ? 'Restored ' : 'Suspended ') + member.name)
  } else if (
    admin &&
    action === 'roster' &&
    c &&
    one(
      "SELECT id FROM users WHERE role='Student' AND disabled=0 AND id=?",
      parent,
    )
  ) {
    if (!run('INSERT OR IGNORE INTO roster VALUES(?,?)', id, parent).changes)
      return fail('Already enrolled.')
    log('Added a student to ' + c.title)
  } else if (
    admin &&
    body &&
    (action === 'create' || (action === 'update' && c))
  ) {
    if (
      one(
        'SELECT id FROM courses WHERE title=? AND id<>?',
        body,
        action === 'create' ? 0 : id,
      )
    )
      return fail('Course already exists.')
    if (
      teacher &&
      !one(
        "SELECT id FROM users WHERE role='Lecturer' AND disabled=0 AND id=?",
        teacher,
      )
    )
      return fail('Choose an active lecturer.')
    if (
      programme &&
      !one("SELECT id FROM units WHERE kind='Programme' AND id=?", programme)
    )
      return fail('Choose a programme.')
    if (action === 'create')
      run(
        'INSERT INTO courses(title,teacher,programme) VALUES(?,?,?)',
        body,
        teacher || null,
        programme,
      )
    else
      run(
        'UPDATE courses SET title=?,teacher=?,programme=? WHERE id=?',
        body,
        teacher || null,
        programme,
        id,
      )
    log((action === 'create' ? 'Created course: ' : 'Updated course: ') + body)
  } else if (c && action === 'join' && student)
    run('INSERT OR IGNORE INTO roster VALUES(?,?)', id, me.id)
  else if (
    c &&
    action === 'post' &&
    !student &&
    body &&
    ['Material', 'Assignment'].includes(kind)
  )
    run('INSERT INTO posts(course,kind,body) VALUES(?,?,?)', id, kind, body)
  else if (
    c &&
    one(
      "SELECT id FROM posts WHERE course=? AND id=? AND kind='Assignment'",
      id,
      Number(field('post')),
    )
  ) {
    const p = Number(field('post'))
    if (student && c.joined && action === 'submit' && body)
      run('INSERT OR IGNORE INTO work VALUES(?,?,?,NULL)', p, me.id, body)
    else if (
      !student &&
      action === 'grade' &&
      /^\d{1,3}$/.test(body) &&
      Number(body) <= 100
    )
      run(
        'UPDATE work SET grade=? WHERE post=? AND student=?',
        Number(body),
        p,
        Number(field('student')),
      )
    else return fail('Check your submission or score.')
  } else return fail('Check your input and permissions.')
  if (c && ['join', 'post', 'grade', 'submit'].includes(action))
    log(
      me.name +
        ' · ' +
        {
          join: 'Enrolled',
          post: 'Published',
          grade: 'Graded',
          submit: 'Submitted',
        }[action] +
        ' · ' +
        c.title,
    )
  res.json({})
})
app
  .listen(port, '127.0.0.1', () =>
    console.log('CampusLearn ready at http://127.0.0.1:' + port),
  )
  .on('error', (e) => {
    console.error(
      e.message,
      'Try another port with PORT=3001 npm start in Git Bash.',
    )
    process.exitCode = 1
  })
