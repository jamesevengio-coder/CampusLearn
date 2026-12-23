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

const password = 'Fictional-Test-Password-2026'
const settings = (operation, values = {}, cookie = adminCookie) =>
  api(cookie, { action: 'settings', operation, ...values })
async function records(kind) {
  const r = await settings('list', { kind })
  assert.equal(r.status, 200, JSON.stringify(r.data))
  return r.data.records
}
const target = (kind, { id, version }) => ({ kind, id, version, password })

test('admin controls reject students and lecturers, including list and reset', async () => {
  for (const cookie of [studentOneCookie, lecturerCookie]) {
    for (const operation of ['list', 'preferences', 'edit', 'remove', 'backup', 'clear', 'reset']) {
      const r = await settings(operation, { kind: 'history', password, confirmation: 'RESET' }, cookie)
      assert.equal(r.status, 403)
    }
    assert.equal((await api(cookie, { action: 'unit', kind: 'Department', parent: ids.faculty, body: 'A\nB' })).status, 403)
  }
  assert.equal((await settings('list', { kind: 'users' })).status, 400)
})

test('batch departments have one parent and reject duplicates atomically', async () => {
  const add = (body, parent = ids.faculty) =>
    api(adminCookie, { action: 'unit', kind: 'Department', parent, body })
  assert.equal((await add(' History \r\n\nArts\n')).status, 200)
  assert.equal((await add('New A\narts')).status, 400)
  assert.equal((await add('New B\nNEW B')).status, 400)
  assert.equal((await add('New C', ids.department)).status, 400)
  const units = await records('unit')
  assert.equal(units.filter(x => x.parent === ids.faculty && ['History','Arts'].includes(x.title)).length, 2)
  assert.equal(units.some(x => x.title.startsWith('New ')), false)
  const art = target('unit', units.find(x => x.title === 'Arts'))
  assert.equal((await settings('edit', { ...art, title: 'Humanities' })).status, 200)
  assert.equal((await settings('remove', art)).status, 400)
  const updated = target('unit', (await records('unit')).find(x => x.id === art.id))
  assert.equal((await settings('remove', { ...updated, password: 'wrong' })).status, 400)
  assert.equal((await settings('remove', updated)).status, 200)
  assert.ok(!(await records('unit')).some(x => x.id === art.id))
  assert.equal((await settings('remove', target('unit',units.find(x=>x.id===ids.faculty)))).status, 400)
})

test('preserve academic dependencies and invoices, correct manual payments', async () => {
  for (const [kind,id] of [['term',ids.term],['course',ids.LAN101],['account',ids.studentOne]]) {
    const row = (await records(kind)).find(x => x.id === id)
    assert.equal((await settings('remove',target(kind,row))).status,400)
  }
  const bill = (await records('ledger')).find(x => x.owner === ids.studentOne && x.entry === 'Charge')
  assert.equal((await settings('remove', target('ledger',bill))).status,400)
  assert.equal((await settings('edit',{...target('ledger',bill),title:'Edit',amount:'15'})).status,400)
  const r = await api(adminCookie,{action:'portal',type:'ledger',target:ids.studentOne,
    entry:'Payment',title:'Payment test',amount:'500',reference:'ST-001'})
  assert.equal(r.status,200)
  const row = (await records('ledger')).find(x=>x.reference==='ST-001')
  const values = {...target('ledger',row),title:'Corrected',amount:'800',reference:'ST-002'}
  assert.equal((await settings('edit',{...values,amount:'-1'})).status,400)
  assert.equal((await settings('edit',values)).status,200)
  const updated = (await records('ledger')).find(x=>x.id===row.id)
  assert.equal(updated.amount,800)
  assert.equal(updated.owner,ids.studentOne)
  assert.equal((await settings('remove',target('ledger',updated))).status,200)
  assert.ok(!(await records('ledger')).some(x=>x.reference==='ST-002'))
})

test('cleanup removes only selected records and revokes an unused account session', async () => {
  const op = async (kind, row) => settings('remove', target(kind,row))
  await account('add', 'Test Spare', 'spare@example.test', 'Student')
  const cookie = await login('spare@example.test')
  const user = (await get(cookie)).me
  const unused = (await records('account')).find(x => x.id===user.id)
  assert.equal((await op('account', unused)).status, 200)
  assert.ok(!(await get(adminCookie)).portal.some(x=>x.owner===user.id && x.kind==='profile'))
  await account('add','Next account','next@example.test','Student')
  assert.ok(!(await get(cookie)).me)
  const course = ids.LAN101
  const upload = await api(lecturerCookie,{action:'portal',type:'file',course,filename:'demo.txt',content:Buffer.from('Test').toString('base64')})
  assert.equal(upload.status,200)
  const [file] = await records('file')
  assert.equal((await op('file',file)).status,200)
  assert.equal((await records('file')).length,0)
  const fileResponse = await fetch(base+'/download/'+file.id,{headers:{cookie:adminCookie}})
  assert.equal(fileResponse.status,403)
  assert.equal((await api(adminCookie,{action:'portal',type:'notice',title:'Test announcement'})).status,200)
  const [notice] = await records('notice')
  assert.equal((await settings('edit',{...target('notice',notice),title:'New announcement'})).status,200)
  assert.ok((await get(studentOneCookie)).portal.some(x=>x.title==='New announcement'))
  assert.equal((await op('notice',(await records('notice'))[0])).status,200)
  for(const kind of ['enrollment','post','bulletin','slot']) assert.ok(Array.isArray(await records(kind)))
})

test('cleanup, settings, reset, recovery and session revocation', async () => {
  const { DatabaseSync } = await import('node:sqlite')
  const { mkdir, rename, writeFile, unlink } = await import('node:fs/promises')
  const site = { name:'Test University',location:'Demo',signup:false }
  assert.equal((await settings('preferences',site)).status,200)
  assert.deepEqual((await get('')).site,site)
  assert.equal((await api('',{action:'register',email:'test@example.test',name:'Test',password})).status,403)
  const old = (await records('history'))[0]
  assert.equal((await settings('remove',target('history',old))).status,200)
  assert.ok(!(await records('history')).some(x=>x.version===old.version))
  assert.equal((await settings('clear',{password})).status,400)
  assert.equal((await settings('clear',{password,confirmation:'CLEAR'})).status,200)
  assert.equal((await records('history')).length,1)
  assert.equal((await settings('reset',{password,confirmation:'CLEAR'})).status,400)
  assert.equal((await settings('reset',{password:'bad',confirmation:'RESET'})).status,400)
  const folder = join(directory,'backup-campuslearn')
  await mkdir(folder,{recursive:true})
  await rename(folder,folder+'-old')
  await writeFile(folder,'Simulate unavailable backup directory')
  const reset = () => settings('reset',{password,confirmation:'RESET'})
  assert.equal((await reset()).status,500)
  assert.ok((await get(studentOneCookie)).me)
  await unlink(folder)
  const before = await get(adminCookie)
  assert.equal((await settings('backup',{password})).status,200)
  const result = await reset()
  assert.equal(result.status,200,JSON.stringify(result.data))
  const backup = new DatabaseSync(join(directory,result.data.file),{readOnly:true})
  try {
    assert.equal(backup.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
    assert.equal(backup.prepare('SELECT COUNT(*) n FROM users').get().n,before.users.length)
    assert.equal(backup.prepare('SELECT COUNT(*) n FROM units').get().n,before.units.length)
    assert.equal(backup.prepare('SELECT COUNT(*) n FROM marks').get().n,before.academic.grades.length)
  } finally {backup.close()}
  const afterReset = await get(adminCookie)
  assert.deepEqual(afterReset.site,site)
  assert.equal(afterReset.users.length,1)
  assert.equal(afterReset.me.role,'Admin')
  for (const name of ['units','courses','portal','roster','history','blocks','requests'])
    assert.equal(afterReset[name].length,0)
  assert.equal(afterReset.academic.grades.length,0)
  assert.equal(afterReset.events.length,1)
  await account('add','Replacement Lecturer','second@example.test','Lecturer')
  assert.ok(!(await get(lecturerCookie)).me)
  assert.ok(!(await get(studentOneCookie)).me)
  assert.ok(await login('admin@example.test'))
})
