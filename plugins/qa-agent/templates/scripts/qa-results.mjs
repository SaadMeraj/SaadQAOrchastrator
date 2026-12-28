#!/usr/bin/env node
// Builds results/<epic>-<env>-results.json and applies the strict-pass rule in code, so no one marks an AC by hand.
//
//   node scripts/qa-results.mjs <epic>                 merge results/last-run.json (env is read from the run itself)
//   node scripts/qa-results.mjs <epic> --flaky-check   same, but a test that failed before and passes now stays Fail, marked flaky
//   node scripts/qa-results.mjs <epic> --env <env>     no new run: only re-apply manual results and changed cases
//
// Only the cases in the new run change. Results of other stories stay as they were.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const epic = args[0];
const flagEnv = args.includes('--env') ? args[args.indexOf('--env') + 1] : undefined;
const flakyCheck = args.includes('--flaky-check');
const die = (m) => { console.error(`Error: ${m}`); process.exit(1); };
if (!epic || epic.startsWith('--')) die('usage: node scripts/qa-results.mjs <epic> [--flaky-check | --env <env>]');
if (args.includes('--env') && !flagEnv) die('--env needs an environment name');

const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { die(`${f}: ${e.message}`); } };
const need = (f) => (fs.existsSync(f) ? f : die(`${f} not found`));

function parseCsv(text) {
  const rows = [[]]; let cell = '', quoted = false;
  text = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else cell += c;
  }
  if (quoted) die('the test cases CSV has an unclosed quote');
  rows.at(-1).push(cell);
  const [head, ...body] = rows.filter((r) => r.some((v) => v.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const { acs } = read(need(`data/${epic}-acs.json`));
const cases = parseCsv(fs.readFileSync(need(`test-cases/${epic}.csv`), 'utf8'));
const ids = new Set();
for (const c of cases) {
  if (!c.tc_id || !c.story || !c.ac_id) die('every row of the test cases CSV needs tc_id, story and ac_id');
  if (ids.has(c.tc_id)) die(`test case ID ${c.tc_id} is used twice`);
  if (!acs.some((a) => a.story === c.story && a.ac_id === c.ac_id)) die(`${c.tc_id} points to ${c.story} ${c.ac_id}, which is not in the AC file`);
  ids.add(c.tc_id);
}

// Playwright empties test-results/ on every run, so screenshots and videos are copied to a lasting folder.
function keepEvidence(id, attachments, testEnv) {
  const dir = `results/evidence/${epic}-${testEnv}/${id}`;
  const files = attachments.filter((a) => a.path && /^(image|video)\//.test(a.contentType) && fs.existsSync(a.path));
  fs.rmSync(dir, { recursive: true, force: true });
  if (files.length) fs.mkdirSync(dir, { recursive: true });
  return files.map((a, i) => {
    const to = `${dir}/${i + 1}-${path.basename(a.path)}`;
    fs.copyFileSync(a.path, to);
    return to;
  });
}

const warnings = [];
let env = flagEnv, run = null;
if (!flagEnv) {
  run = read(need('results/last-run.json'));
  env = run.config?.metadata?.qa_env;
  if (!env) die('results/last-run.json does not say which environment was tested. Run with the plugin\'s playwright.config.ts');
  if (run.errors?.length) warnings.push(`the run reported ${run.errors.length} error(s) outside the tests`);
}
const out = `results/${epic}-${env}-results.json`;
const before = fs.existsSync(out) ? read(out) : { cases: {} };
const auto = Object.fromEntries(Object.entries(before.cases).filter(([id]) => ids.has(id)));

if (run) {
  if (before.last_run === run.stats.startTime) warnings.push('this run was already merged');
  const seen = {};
  const walk = (s) => {
    for (const x of s.suites ?? []) walk(x);
    for (const spec of s.specs ?? []) {
      if (!spec.file.replaceAll('\\', '/').split('/').includes(epic)) continue;
      const id = spec.title.match(/^[A-Za-z]+-\d+/)?.[0];
      if (!id || !ids.has(id)) { warnings.push(`"${spec.title}" matches no test case and was ignored`); continue; }
      for (const t of spec.tests) {
        const last = t.results.at(-1);
        const blocked = (last?.errors ?? []).some((e) => /is read-only\. If this request only reads data/.test(e.message ?? ''));
        const reason = blocked ? `Needs a data change, which is blocked on ${env}` : t.annotations.find((a) => a.type === 'fixme' || a.type === 'skip')?.description;
        const status = !last || last.status === 'interrupted' ? 'Not run'
          : blocked ? "Can't test yet"
          : last.status === 'skipped' ? (reason ? "Can't test yet" : 'Not run')
          : t.status === 'expected' && last.status === 'passed' ? 'Pass' : 'Fail';
        (seen[id] ??= []).push({
          status, project: t.projectName, run_date: last?.startTime ?? run.stats.startTime,
          ...(status === 'Fail' ? { error: (last.error?.message ?? 'failed').replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0] } : {}),
          ...(status === "Can't test yet" ? { reason } : {}),
          attachments: last?.attachments ?? [],
        });
      }
    }
  };
  walk(run);
  const order = ['Fail', 'Not run', "Can't test yet", 'Pass'];
  for (const [id, list] of Object.entries(seen)) {
    const { attachments, ...now } = list.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))[0];
    const old = auto[id];
    // "Not run" (e.g. login expired) never replaces an earlier real result.
    if (now.status === 'Not run' && old) { warnings.push(`${id} did not run this time; its earlier result was kept`); continue; }
    if (!(flakyCheck && old?.status === 'Fail')) now.evidence = keepEvidence(id, attachments, env);
    else now.evidence = old.evidence;
    if (flakyCheck && old?.status === 'Fail' && now.status === 'Pass') auto[id] = { ...old, flaky: true, second_run: now };
    else auto[id] = { ...now, ...(now.status === 'Fail' && old?.bug ? { bug: old.bug } : {}) };
  }
  if (!Object.keys(seen).length) warnings.push(`the run has no tests for ${epic}`);
}

// Manual results: newest entry per case for this environment.
const manualFile = `manual-results/${epic}.json`;
const manual = {};
if (fs.existsSync(manualFile)) {
  for (const m of read(manualFile).results ?? []) {
    if (!ids.has(m.tc_id)) die(`${manualFile}: ${m.tc_id} is not a test case`);
    if (!['Pass', 'Fail', "Can't test yet", 'Not run'].includes(m.status)) die(`${manualFile}: ${m.tc_id} has unknown status "${m.status}"`);
    if (!m.tester || Number.isNaN(Date.parse(m.date)) || !m.env) die(`${manualFile}: ${m.tc_id} needs env, tester and a valid date`);
    if (m.env !== env) continue;
    if (!manual[m.tc_id] || Date.parse(m.date) >= Date.parse(manual[m.tc_id].date)) manual[m.tc_id] = m;
  }
}

const conflicts = [];
function caseResult(c) {
  const a = auto[c.tc_id], m = manual[c.tc_id];
  if (!m) return { status: a?.status ?? 'Not run', note: a?.bug || (a?.flaky && 'Flaky: failed, then passed on the second run') || a?.error || a?.reason || '' };
  const mine = { status: m.status, note: m.bug || m.note || '' };
  if (!a || a.status === m.status) return mine;
  // An override covers the automated result it was written about, not a later run.
  if (m.override_reason && new Date(m.date).toISOString().slice(0, 10) >= a.run_date.slice(0, 10)) {
    conflicts.push({ tc_id: c.tc_id, automated: a.status, manual: m.status, used: m.status, reason: m.override_reason });
    return mine;
  }
  // A Fail is never hidden: without a written reason, the failing side wins.
  if (a.status === 'Fail' || m.status === 'Fail') {
    conflicts.push({ tc_id: c.tc_id, automated: a.status, manual: m.status, used: 'Fail', reason: m.override_reason ? 'the override is older than the automated run' : 'no override_reason given' });
    return a.status === 'Fail' ? { status: 'Fail', note: a.bug || a.error || '' } : mine;
  }
  return m.status === 'Pass' || m.status === "Can't test yet" ? mine : { status: a.status, note: a.reason || '' };
}

const results = acs.map((ac) => {
  const own = cases.filter((c) => c.story === ac.story && c.ac_id === ac.ac_id).map((c) => ({ tc_id: c.tc_id, type: c.type, ...caseResult(c) }));
  const by = (s) => own.filter((c) => c.status === s);
  let status, note = '';
  if (by('Fail').length) { status = 'Fail'; note = by('Fail').map((c) => `${c.tc_id}: ${c.note}`).join('; '); }
  else if (ac.testable === 'blocked' || ac.testable === 'partly') { status = "Can't test yet"; note = ac.blocked_reason ?? ''; }
  else if (!own.length) { status = 'Not run'; note = 'No test case covers this AC'; }
  else if (by("Can't test yet").length) { status = "Can't test yet"; note = by("Can't test yet").map((c) => `${c.tc_id}: ${c.note}`).join('; '); }
  else if (by('Not run').length) { status = 'Not run'; note = `Not run: ${by('Not run').map((c) => `${c.tc_id} (${c.type})`).join(', ')}`; }
  else status = 'Pass';
  return { story: ac.story, ac_id: ac.ac_id, status, note, cases: own };
});

const totals = { ACs: results.length, Pass: 0, Fail: 0, "Can't test yet": 0, 'Not run': 0 };
for (const r of results) totals[r.status]++;

fs.mkdirSync('results', { recursive: true });
fs.writeFileSync(out, JSON.stringify({ epic, env, last_run: run?.stats.startTime ?? before.last_run, totals, conflicts, acs: results, cases: auto }, null, 2) + '\n');
console.log(`${out}\n${Object.entries(totals).map(([k, v]) => `${k}: ${v}`).join(' | ')}`);
for (const c of conflicts) console.log(`Conflict ${c.tc_id}: automated ${c.automated}, manual ${c.manual} -> used ${c.used} (${c.reason})`);
for (const w of new Set(warnings)) console.log(`Warning: ${w}`);
