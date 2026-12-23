import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let directory, server, base, adminCookie, lecturerCookie, studentOneCookie, studentTwoCookie
let ids = {}

async function api(cookie, body, origin = base, headers = {}) {
  const response = await fetch(base + '/api', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(origin ? { origin } : {}),
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: JSON.stringify(body),
  })
  const data = await response.json()
  return { status: response.status, data }
}
async function get(cookie) {
  const response = await fetch(base + '/api', {
    headers: cookie ? { cookie } : {},
  })
  return response.json()
}
async function account(action, name, email, role) {
  const result = await api(adminCookie, {
    action,
    name,
    email,
    role,
    password: 'Fictional-Test-Password-2026',
  })
  assert.equal(result.status, 200, JSON.stringify(result.data))
}
async function login(email, origin = base, headers = {}) {
  const response = await fetch(base + '/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, ...headers },
    body: JSON.stringify({
      action: 'login',
      email,
      password: 'Fictional-Test-Password-2026',
    }),
  })
  assert.equal(response.status, 200)
  const cookie = response.headers.get('set-cookie')
  const pageOrigin = headers['x-campuslearn-origin'] ?? origin
  assert.equal(cookie.includes('; Secure'), pageOrigin.startsWith('https:'))
  return cookie.split(';')[0]
}

before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'campuslearn-test-'))
  const port = 31000 + Math.floor(Math.random() * 20000)
  base = `http://127.0.0.1:${port}`
  server = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      CODESPACES: 'true',
      CODESPACE_NAME: 'course-demo',
      GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: 'forward.example.test',
      CAMPUS_DB_PATH: join(directory, 'test.sqlite'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let output = ''
  server.stdout.on('data', (chunk) => { output += chunk })
  server.stderr.on('data', (chunk) => { output += chunk })
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`CampusLearn exited: ${output}`)
    try {
      const response = await fetch(base + '/api')
      if (response.ok) break
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
  const setupBody = {
    action: 'setup',
    name: 'Fictional Campus Admin',
    email: 'admin@example.test',
    password: 'Fictional-Test-Password-2026',
  }
  const forwarded = `https://course-demo-${port}.forward.example.test`
  for (const origin of [
    null,
    'https://unrelated.example.test',
    `https://other-${port}.forward.example.test`,
    `https://course-demo-${port + 1}.forward.example.test`,
    forwarded.replace('https:', 'http:'),
    forwarded + '.example.org',
  ]) {
    const rejected = await api('', setupBody, origin)
    assert.equal(rejected.status, 400, String(origin))
  }
  assert.equal((await get('')).setup, true)
  const setup = await api('', setupBody, `https://localhost:${port}`, {
    'x-campuslearn-origin': forwarded,
    referer: forwarded + '/login',
  })
  assert.equal(setup.status, 200, JSON.stringify(setup.data))
  adminCookie = await login('admin@example.test')

  await account('add', 'Fictional Lecturer', 'lecturer@example.test', 'Lecturer')
  await account('add', 'Fictional Student One', 'student1@example.test', 'Student')
  await account('add', 'Fictional Student Two', 'student2@example.test', 'Student')
  lecturerCookie = await login('lecturer@example.test')
  studentOneCookie = await login('student1@example.test')
  studentTwoCookie = await login('student2@example.test')

  const faculty = await api(adminCookie, { action: 'unit', kind: 'Faculty', parent: 0, body: 'Test Faculty' })
  assert.equal(faculty.status, 200)
  ids.faculty = (await get(adminCookie)).units.find((x) => x.title === 'Test Faculty').id
  const department = await api(adminCookie, { action: 'unit', kind: 'Department', parent: ids.faculty, body: 'Test Department' })
  assert.equal(department.status, 200)
  ids.department = (await get(adminCookie)).units.find((x) => x.title === 'Test Department').id
  const programme = await api(adminCookie, { action: 'unit', kind: 'Programme', parent: ids.department, body: 'Test Programme' })
  assert.equal(programme.status, 200)
  ids.programme = (await get(adminCookie)).units.find((x) => x.title === 'Test Programme').id

  const term = await api(adminCookie, {
    action: 'portal', type: 'term', title: 'Fictional Test Semester',
    when: '2026-09-01', end: '2026-12-20',
  })
  assert.equal(term.status, 200)
  const state = await get(adminCookie)
  ids.term = state.portal.find((x) => x.kind === 'term').id
  ids.lecturer = state.users.find((x) => x.email === 'lecturer@example.test').id
  ids.studentOne = state.users.find((x) => x.email === 'student1@example.test').id
  ids.studentTwo = state.users.find((x) => x.email === 'student2@example.test').id
  const admitted = await api(adminCookie, {
    action: 'admit', student: ids.studentOne, programme: ids.programme,
    intake: 'Fictional 2026 Intake', level: 1, semester: 1,
  })
  assert.equal(admitted.status, 200, JSON.stringify(admitted.data))
  const admittedSecond = await api(adminCookie, {
    action: 'admit', student: ids.studentTwo, programme: ids.programme,
    intake: 'Fictional 2026 Intake', level: 1, semester: 1,
  })
  assert.equal(admittedSecond.status, 200, JSON.stringify(admittedSecond.data))

  for (const [title, code, start, finish] of [
    ['Fictional LAN', 'LAN101', '2026-09-01', '2026-09-21'],
    ['Fictional Statistics', 'STA101', '2026-09-22', '2026-10-12'],
    ['Fictional Overlap', 'OVL101', '2026-09-15', '2026-10-01'],
  ]) {
    const created = await api(adminCookie, {
      action: 'create', body: title, teacher: ids.lecturer, programme: ids.programme,
    })
    assert.equal(created.status, 200, JSON.stringify(created.data))
    const course = (await get(adminCookie)).courses.find((x) => x.title === title)
    const scheduled = await api(adminCookie, {
      action: 'block', unit: course.id, teacher: ids.lecturer, programme: ids.programme,
      level: 1, semester: 1, code, credits: 3, start, finish,
    })
    if (code === 'OVL101') ids.overlapResult = scheduled
    else {
      assert.equal(scheduled.status, 200, JSON.stringify(scheduled.data))
      const offering = (await get(adminCookie)).courses.find((x) => x.block?.code === code)
      assert.ok(offering, `scheduled offering ${code} should be visible`)
      ids[code] = offering.id
    }
  }
})

after(async () => {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM')
    await new Promise((resolve) => server.once('exit', resolve))
  }
  if (directory) await rm(directory, { recursive: true, force: true })
})

test('forwarded page survives loopback rewriting and missing Origin', async () => {
  const { port } = new URL(base)
  const page = `https://course-demo-${port}.forward.example.test`
  const headers = { 'x-campuslearn-origin': page, 'sec-fetch-site': 'same-origin' }
  const cookie = await login('admin@example.test', base, headers)
  assert.equal((await get(cookie)).me.role, 'Admin')
  const logout = await api(cookie, { action: 'logout' }, null, headers)
  assert.equal(logout.status, 200)
  assert.equal((await get(cookie)).me, undefined)
})

test('forwarding checks reject mismatched pages and cross-site requests', async () => {
  const { port } = new URL(base)
  const page = `https://course-demo-${port}.forward.example.test`
  const marker = { 'x-campuslearn-origin': page }
  const same = { ...marker, 'sec-fetch-site': 'same-origin' }
  const other = 'https://different.example.test'
  for (const [origin, headers] of [
    [base, { ...marker, 'sec-fetch-site': 'cross-site' }],
    [page, { ...marker, 'sec-fetch-site': 'same-site' }],
    [base, { ...same, 'x-campuslearn-origin': other }],
    [other, same],
    ['null', same],
    [null, marker],
    [null, { ...marker, referer: page + '.example.org/login' }],
    [null, { 'sec-fetch-site': 'same-origin' }],
  ]) {
    const res = await api(adminCookie, { action: 'logout' }, origin, headers)
    assert.equal(res.status, 400)
    assert.equal((await get(adminCookie)).me.role, 'Admin')
  }
})

test('login works through the private forwarding origin and localhost', async () => {
  const { port } = new URL(base)
  for (const origin of [
    `https://course-demo-${port}.forward.example.test`,
    `http://localhost:${port}`,
  ]) {
    const cookie = await login('admin@example.test', origin)
    assert.equal((await get(cookie)).me.role, 'Admin')
  }
})

test('academic schedule rejects overlaps but allows consecutive blocks and gaps', () => {
  assert.equal(ids.overlapResult.status, 400)
})

test('registration approval invoices once; drafts stay private until release', async () => {
  const studentRequest = await api(studentOneCookie, { action: 'requestBlocks' })
  assert.equal(studentRequest.status, 200, JSON.stringify(studentRequest.data))

  const policy = await api(adminCookie, {
    action: 'academic', operation: 'policy', term: ids.term, programme: ids.programme,
    fee: 1500000, threshold: 50, weight: 40, pass: 50,
    scale: '80:A:5,70:B:4,60:C:3,50:D:2,0:F:0',
    semesters: 2, years: 3,
  })
  assert.equal(policy.status, 200, JSON.stringify(policy.data))

  const request = (await get(adminCookie)).requests.find((x) => x.student === ids.studentOne)
  assert.ok(request)
  assert.ok(request.choices.includes(ids.LAN101), `registration should include LAN101: ${JSON.stringify(request.choices)}`)
  const approved = await api(adminCookie, {
    action: 'reviewBlocks', student: ids.studentOne, status: 'Approved',
  })
  assert.equal(approved.status, 200, JSON.stringify(approved.data))
  const repeated = await api(adminCookie, {
    action: 'reviewBlocks', student: ids.studentOne, status: 'Approved',
  })
  assert.equal(repeated.status, 400)

  const secondRequest = await api(studentTwoCookie, { action: 'requestBlocks' })
  assert.equal(secondRequest.status, 200, JSON.stringify(secondRequest.data))
  const secondApproval = await api(adminCookie, {
    action: 'reviewBlocks', student: ids.studentTwo, status: 'Approved',
  })
  assert.equal(secondApproval.status, 200, JSON.stringify(secondApproval.data))

  const ledger = (await get(adminCookie)).portal.filter(
    (x) => x.kind === 'ledger' && x.owner === ids.studentOne && x.entry === 'Charge',
  )
  assert.equal(ledger.length, 1)
  assert.equal(ledger[0].amount, 1500000)

  const lecturerView = await get(lecturerCookie)
  assert.equal(lecturerView.me?.role, 'Lecturer')
  assert.ok(lecturerView.courses.some((x) => x.id === ids.LAN101), 'lecturer must own the tested module')
  assert.ok((await get(adminCookie)).roster.some((x) => x.course === ids.LAN101 && x.student === ids.studentOne), 'approved registration must populate the class roster')

  const draft = await api(lecturerCookie, {
    action: 'academic', operation: 'marks', course: ids.LAN101,
    student: ids.studentOne, cw: 80, exam: 70, submit: 'no',
  })
  assert.equal(draft.status, 200, JSON.stringify(draft.data))
  assert.equal((await get(studentOneCookie)).academic.grades.length, 0)
  assert.equal((await get(studentTwoCookie)).academic.grades.length, 0)

  const submitted = await api(lecturerCookie, {
    action: 'academic', operation: 'marks', course: ids.LAN101,
    student: ids.studentOne, cw: 80, exam: 70, submit: 'yes',
  })
  assert.equal(submitted.status, 200, JSON.stringify(submitted.data))
  assert.equal((await get(studentOneCookie)).academic.grades.length, 0)

  const release = await api(adminCookie, {
    action: 'academic', operation: 'release', course: ids.LAN101,
    student: ids.studentOne,
  })
  assert.equal(release.status, 200, JSON.stringify(release.data))
  const oneStudent = (await get(studentOneCookie)).academic.grades
  const otherStudent = (await get(studentTwoCookie)).academic.grades
  assert.equal(oneStudent.length, 1)
  assert.equal(oneStudent[0].student, ids.studentOne)
  assert.equal(otherStudent.length, 0)
})
