import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { browserHarness, memoryStorage } from './browserHarness.mjs'
import { resolveWorkspace, syntheticData, refreshExampleDates } from '../src/utils/workspace.js'
import { getTotalCorpus, getMonthlyIncome } from '../src/utils/calculations.js'

test('root and public deep links are demo; owner URLs remain personal on refresh', () => {
  for (const path of ['/', '/dashboard', '/expenses', '/settings', '/?demo=1', '/?demo=0']) assert.equal(resolveWorkspace('https://synthetic.invalid' + path), 'demo')
  for (const path of ['/personal', '/personal/', '/personal/dashboard', '/personal/settings?demo=1']) assert.equal(resolveWorkspace('https://synthetic.invalid' + path), 'personal')
  assert.equal(resolveWorkspace('https://synthetic.invalid/personality'), 'demo')
})
test('default public URL ignores stale personal session markers and never reads private keys', async () => {
  const storage = memoryStorage({ fft_data: 'private sentinel', fft_demo_data_v1: 'legacy demo retained' })
  const read = storage.getItem, write = storage.setItem
  storage.getItem = key => { if (!key.startsWith('fft_demo_')) throw Error('Private storage read forbidden'); return read(key) }
  storage.setItem = (key, value) => { if (!key.startsWith('fft_demo_')) throw Error('Private storage write forbidden'); write(key, value) }
  const h = await browserHarness({ href: 'https://synthetic.invalid/', localStorage: storage, sessionStorage: memoryStorage({ fft_workspace: 'personal', fft_personal_unlocked: 'mother' }) })
  assert.equal(h.workspace.workspaceMode, 'demo')
  await h.login.unlockProfile(h.store.getState().users[0])
  h.store.getState().updateBudget('groceries', 123)
  assert.equal(storage.values.get('fft_data'), 'private sentinel')
  assert.equal(storage.values.get('fft_demo_data_v1'), 'legacy demo retained')
  assert.ok(storage.values.get('fft_demo_data_v2'))
  assert.equal(h.sessionStorage.getItem('fft_personal_unlocked'), 'mother')
})
test('owner URL ignores a stale demo marker and retains private records without importing examples', async () => {
  const original = JSON.stringify({ expenses: [{ id: 'private-synthetic-fixture', date: '2026-10-01', amount: 17 }] })
  const h = await browserHarness({ href: 'https://synthetic.invalid/personal/settings', localStorage: memoryStorage({ fft_data: original }), sessionStorage: memoryStorage({ fft_workspace: 'demo' }) })
  assert.equal(h.workspace.workspaceMode, 'personal')
  assert.equal(h.workspace.workspacePath('/assets'), '/personal/assets')
  assert.equal(h.store.getState().expenses.length, 1)
  assert.equal(h.store.getState().expenses[0].id, 'private-synthetic-fixture')
  assert.equal(h.localStorage.getItem('fft_data'), original)
})
test('synthetic examples have consistent totals, distinct IDs and no real household names', () => {
  const data = syntheticData()
  assert.equal(getTotalCorpus(data), 267500)
  assert.equal(getMonthlyIncome(data), 70000)
  assert.equal(data.expenses.reduce((sum, row) => sum + row.amount, 0), 23580)
  assert.equal(new Set(data.expenses.map(row => row.id)).size, data.expenses.length)
  assert.ok(data.users.every(user => user.name.startsWith('Demo ')))
  assert.ok(data.expenses.every(row => row.id.startsWith('demo-')))
})
test('a demo saved in an earlier month opens on the current month, keeping visitor changes', async () => {
  const old = syntheticData(new Date(2025, 9, 21))
  old.expenses = old.expenses.filter(row => row.id !== 'demo-lunch')
  old.expenses.find(row => row.id === 'demo-transport').amount = 950
  old.expenses.push({ id: 'visitor-row', date: '2025-10-09', amount: 11, category: 'other', userId: 'mother' })
  old.fixedDeposits[0].maturityDate = '2030-05-05'
  const h = await browserHarness({ demo: true, localStorage: memoryStorage({ fft_demo_data_v2: JSON.stringify(old) }) })
  const now = syntheticData(), state = h.store.getState(), month = now.expenses[0].date.slice(0, 7)
  assert.equal(state.expenses.filter(row => row.date.startsWith(month)).length, 7)
  assert.equal(state.expenses.some(row => row.id === 'demo-lunch'), false)
  assert.equal(state.expenses.find(row => row.id === 'demo-transport').amount, 950)
  assert.equal(state.expenses.find(row => row.id === 'visitor-row').date, '2025-10-09')
  assert.equal(state.fixedDeposits[0].maturityDate, '2030-05-05')
  assert.equal(state.milestones[0].date, now.milestones[0].date)
  assert.equal(state.jobApplications[0].appliedDate, now.jobApplications[0].appliedDate)
})
test('example dates are left alone within the same month, for older data shapes and without example rows', () => {
  const now = new Date(2026, 11, 24), data = syntheticData(now)
  assert.equal(refreshExampleDates(data, now), data)
  assert.deepEqual(refreshExampleDates({}, now), {})
  const own = { expenses: [{ id: 'visitor-row', date: '2026-10-02', amount: 1 }] }
  assert.equal(refreshExampleDates(own, now), own)
  assert.equal(syntheticData(new Date(2027, 0, 1, 1)).expenses[0].date, '2027-01-02')
})
test('demo reset restores only synthetic collections; no private data or PIN key is accessed', async () => {
  const storage = memoryStorage({ fft_data: 'private sentinel', fft_pin_v1_mother: 'private pin sentinel' })
  const h = await browserHarness({ demo: true, localStorage: storage })
  const before = syntheticData()
  h.store.getState().addExpense({ id: 'demo-extra', date: '2026-10-02', amount: 11, category: 'other', userId: 'mother' })
  // The actual exported reset is exercised in the same isolated module as the real store.
  h.resetDemoWorkspace()
  assert.equal(JSON.stringify(h.store.getState().expenses), JSON.stringify(before.expenses))
  assert.equal(storage.getItem('fft_data'), 'private sentinel')
  assert.equal(storage.getItem('fft_pin_v1_mother'), 'private pin sentinel')
})
test('personal mode cannot invoke the demo reset', async () => {
  const h = await browserHarness()
  assert.throws(() => h.resetDemoWorkspace(), /unavailable in personal/)
})

test('Netlify explicitly serves owner deep links and keeps API paths outside SPA rewrites', () => {
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8')
  const rules = redirects.split(/\r?\n/).filter(line => line.trim() && !line.trim().startsWith('#')).map(line => line.trim().split(/\s+/))
  for (const path of ['/personal', '/personal/', ...['dashboard', 'expenses', 'assets', 'budgets', 'milestones', 'employment', 'report', 'settings'].map(page => '/personal/' + page)]) {
    assert.ok(rules.some(rule => rule[0] === path && rule[1] === '/index.html' && rule[2] === '200'), path)
  }
  assert.equal(rules.some(rule => rule[0] === '/*' || rule[0].startsWith('/api')), false)
  assert.match(readFileSync(new URL('../public/_headers', import.meta.url), 'utf8'), /\/personal\/\*\r?\n\s+Cache-Control: no-store/)
})
