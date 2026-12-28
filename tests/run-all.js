#!/usr/bin/env node
// Runs every check, compares the counts with tests/baseline.json and prints a JSON record.
// Usage: NODE_PATH=$(npm root -g) node tests/run-all.js [index.html]
// Fails on any failing check OR if a count fell below the baseline (a removed test or library entry is a regression).
const { spawnSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const page = process.argv[2] || 'index.html'; const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'baseline.json'), 'utf8'));
const run = (name, args) => { const t = Date.now(); const r = spawnSync('node', args, { encoding: 'utf8', maxBuffer: 1 << 26 }); return { name, ok: r.status === 0, seconds: +((Date.now() - t) / 1000).toFixed(1), out: (r.stdout || '') + (r.stderr || '') }; };
const checks = [run('e2e', [path.join(__dirname, 'e2e.js'), page]), run('library', [path.join(__dirname, 'kb-integrity.js'), page]), run('proxy', [path.join(__dirname, 'proxy.test.mjs')]), run('sync', [path.join(__dirname, 'sync.test.js')]), run('accounts', [path.join(__dirname, 'accounts.e2e.js'), page]), run('intake', [path.join(__dirname, 'intake.test.js')]), run('intakeE2e', [path.join(__dirname, 'intake.e2e.js'), page]), run('link', [path.join(__dirname, 'link.test.mjs')]), run('catalog', [path.join(__dirname, 'catalog.test.js')]), run('ocr', [path.join(__dirname, 'ocr.e2e.js'), page]), run('gaps', [path.join(__dirname, 'gaps.test.mjs')]), run('team', [path.join(__dirname, 'team.test.mjs')]), run('coverage', [path.join(__dirname, 'coverage.js')]), run('design', [path.join(__dirname, 'design.e2e.js'), page]), run('mastery', [path.join(__dirname, 'mastery.e2e.js'), page]), run('move', [path.join(__dirname, 'move.e2e.js'), page]), run('design2', [path.join(__dirname, 'design2.e2e.js'), page]), run('themes', [path.join(__dirname, 'themes.e2e.js'), page]), run('qa', [path.join(__dirname, 'qa.e2e.js'), page]), run('a11y', [path.join(__dirname, 'a11y.e2e.js'), page]), run('personas', [path.join(__dirname, 'personas.e2e.js'), page]), run('edge', [path.join(__dirname, 'edge.e2e.js'), page]), run('qlib', [path.join(__dirname, 'qlib.test.js'), page]), run('pwa', [path.join(__dirname, 'pwa.e2e.js'), page]), run('dashboard', [path.join(__dirname, 'dashboard.e2e.js'), page]), run('autonomy', [path.join(__dirname, 'autonomy.test.mjs')]), run('welcome', [path.join(__dirname, 'welcome.e2e.js'), page]), run('phase4', [path.join(__dirname, 'phase4.e2e.js'), page]), run('premium', [path.join(__dirname, 'premium.test.mjs')]), run('premiumE2e', [path.join(__dirname, 'premium.e2e.js'), page]), run('student', [path.join(__dirname, 'student.e2e.js'), page]), run('billing', [path.join(__dirname, 'billing.test.mjs')]), run('videos', [path.join(__dirname, 'videos.test.mjs')]), run('calendar', [path.join(__dirname, 'calendar.e2e.js'), page]), run('calculus', [path.join(__dirname, 'calculus.e2e.js'), page]), run('split', [path.join(__dirname, 'split.e2e.js'), page]), run('datasafety', [path.join(__dirname, 'datasafety.e2e.js'), page]), run('codex-review', [path.join(__dirname, 'codex-review.test.mjs')]), run('hosting', [path.join(__dirname, 'hosting.test.mjs')]), run('quality', [path.join(__dirname, 'quality.test.js')]), run('quality-plan', [path.join(__dirname, 'quality-plan.e2e.js'), page]), run('together', [path.join(__dirname, 'together.e2e.js'), page]), run('premiumState', [path.join(__dirname, 'premium-state.test.js')]), run('premiumPay', [path.join(__dirname, 'premium-pay.e2e.js'), page]), run('material', [path.join(__dirname, 'material.test.js'), page]), run('autodays', [path.join(__dirname, 'autodays.e2e.js'), page]), run('goal', [path.join(__dirname, 'goal.test.js')]), run('goalE2e', [path.join(__dirname, 'goal.e2e.js'), page]), run('listday', [path.join(__dirname, 'listday.e2e.js'), page])];
const m = (re, s) => { const x = re.exec(s); return x ? x.slice(1).map(Number) : null; };
const e2e = m(/(\d+) passed, (\d+) failed/, checks[0].out); const kb = m(/(\d+) entries, (\d+) terms, (\d+) questions/, checks[1].out);
const sy = m(/(\d+) passed, (\d+) failed/, checks[3].out);
const ac = m(/(\d+) passed, (\d+) failed/, checks[4].out);
const ie = m(/(\d+) passed, (\d+) failed/, checks[5].out), ie2 = m(/(\d+) passed, (\d+) failed/, checks[6].out), lk = m(/(\d+) passed/, checks[7].out);
const cg = m(/(\d+) passed, (\d+) failed/, checks[8].out), cgT = m(/^(\d+) topics$/m, checks[8].out);
const tm = m(/(\d+) passed, (\d+) failed/, checks[11].out);
const oc = m(/(\d+) passed, (\d+) failed/, checks[9].out), gp = m(/passed (\d+)/, checks[10].out);
const dg = m(/(\d+) passed, (\d+) failed/, checks[13].out), ms = m(/(\d+) passed, (\d+) failed/, checks[14].out), mv = m(/(\d+) passed, (\d+) failed/, checks[15].out), d2 = m(/(\d+) passed, (\d+) failed/, checks[16].out);
const th = m(/(\d+) passed, (\d+) failed/, checks[17].out);
const qa = m(/(\d+) passed, (\d+) failed/, checks[18].out);
const ax = m(/(\d+) passed, (\d+) failed/, checks[19].out);
const pe = m(/(\d+) passed, (\d+) failed/, checks[20].out), ed = m(/(\d+) passed, (\d+) failed/, checks[21].out);
const cv = m(/^TOTAL \d+\/\d+ = ([\d.]+)%/m, checks[12].out);
const ql = m(/(\d+) passed, (\d+) failed/, checks[22].out);
const pw = m(/(\d+) passed, (\d+) failed/, checks[23].out);
const db = m(/(\d+) passed, (\d+) failed/, checks[24].out);
const au = m(/(\d+) passed, (\d+) failed/, checks[25].out);
const wl = m(/(\d+) passed, (\d+) failed/, checks[26].out);
const phase4 = m(/(\d+) passed, (\d+) failed/, checks[27].out);
const pr = m(/(\d+) passed, (\d+) failed/, checks[28].out), pr2 = m(/(\d+) passed, (\d+) failed/, checks[29].out), su = m(/(\d+) passed, (\d+) failed/, checks[30].out);
const bl = m(/(\d+) passed, (\d+) failed/, checks[31].out);
const vd = m(/(\d+) passed, (\d+) failed/, checks[32].out);
const ca = m(/(\d+) passed, (\d+) failed/, checks[33].out);
const cl = m(/(\d+) passed, (\d+) failed/, checks[34].out);
const sl = m(/(\d+) passed, (\d+) failed/, checks[35].out);
const ds = m(/(\d+) passed, (\d+) failed/, checks[36].out);
const cr = m(/(\d+) passed, (\d+) failed/, checks[37].out);
const ho = m(/(\d+) passed, (\d+) failed/, checks[38].out);
const ql2 = m(/(\d+) passed, (\d+) failed/, checks[39].out), qp = m(/(\d+) passed, (\d+) failed/, checks[40].out), qpr = m(/quality precision (\d+)[\d.]*% recall (\d+)/, checks[39].out);
const tg = m(/(\d+) passed, (\d+) failed/, checks[41].out);
const ps = m(/(\d+) passed, (\d+) failed/, checks[42].out);
const pp = m(/(\d+) passed, (\d+) failed/, checks[43].out), mt = m(/(\d+) passed, (\d+) failed/, checks[44].out), ad = m(/(\d+) passed, (\d+) failed/, checks[45].out);
const gl = m(/(\d+) passed, (\d+) failed/, checks[46].out), gl2 = m(/(\d+) passed, (\d+) failed/, checks[47].out);
const counts = { goalPassed: gl ? gl[0] : 0, goalE2ePassed: gl2 ? gl2[0] : 0, autodaysPassed: ad ? ad[0] : 0, materialPassed: mt ? mt[0] : 0, premiumPayPassed: pp ? pp[0] : 0, premiumStatePassed: ps ? ps[0] : 0, togetherPassed: tg ? tg[0] : 0, qualityPassed: ql2 ? ql2[0] : 0, qualityPrecisionPct: qpr ? qpr[0] : 0, qualityRecallPct: qpr ? qpr[1] : 0, qualityPlanPassed: qp ? qp[0] : 0, hostingPassed: ho ? ho[0] : 0, codexReviewPassed: cr ? cr[0] : 0, datasafetyPassed: ds ? ds[0] : 0, splitPassed: sl ? sl[0] : 0, calculusPassed: cl ? cl[0] : 0, calendarPassed: ca ? ca[0] : 0, videosPassed: vd ? vd[0] : 0, billingPassed: bl ? bl[0] : 0, studentPassed: su ? su[0] : 0, premiumPassed: pr ? pr[0] : 0, premiumE2ePassed: pr2 ? pr2[0] : 0, phase4Passed: phase4 ? phase4[0] : 0, welcomePassed: wl ? wl[0] : 0, autonomyPassed: au ? au[0] : 0, dashboardPassed: db ? db[0] : 0, pwaPassed: pw ? pw[0] : 0, qlibPassed: ql ? ql[0] : 0, personasPassed: pe ? pe[0] : 0, edgePassed: ed ? ed[0] : 0, a11yPassed: ax ? ax[0] : 0, qaPassed: qa ? qa[0] : 0, themesPassed: th ? th[0] : 0, design2Passed: d2 ? d2[0] : 0, designPassed: dg ? dg[0] : 0, masteryPassed: ms ? ms[0] : 0, movePassed: mv ? mv[0] : 0, coveragePct: cv ? Math.floor(cv[0]) : 0, teamPassed: tm ? tm[0] : 0, gapsPassed: gp ? gp[0] : 0, ocrPassed: oc ? oc[0] : 0, catalogPassed: cg ? cg[0] : 0, catalogTopics: cgT ? cgT[0] : 0, intakePassed: ie ? ie[0] : 0, intakeE2ePassed: ie2 ? ie2[0] : 0, linkPassed: lk ? lk[0] : 0, accountsPassed: ac ? ac[0] : 0, syncPassed: sy ? sy[0] : 0, e2ePassed: e2e ? e2e[0] : 0, e2eFailed: e2e ? e2e[1] : -1, kbEntries: kb ? kb[0] : 0, kbTerms: kb ? kb[1] : 0, kbQuestions: kb ? kb[2] : 0 };
/* newer suites, one line each, so that branches do not all change the long lines above */
for (const [name, file] of [['minitest', 'minitest.e2e.js'], ['checkpoints', 'checkpoints.e2e.js'], ['notes', 'notes.e2e.js'], ['suggest', 'suggest.e2e.js'], ['launch', 'launch.e2e.js'], ['focus', 'focus.test.js'], ['ask', 'ask.e2e.js'], ['practice', 'practice.e2e.js'], ['practiceServer', 'practice.test.mjs'], ['autosave', 'autosave.e2e.js'], ['profile', 'profile.e2e.js'], ['onepage', 'onepage.e2e.js'], ['civil', 'civil.test.js']]) { const c = run(name, [path.join(__dirname, file), page]), r = m(/(\d+) passed, (\d+) failed/, c.out); checks.push(c); counts[name + 'Passed'] = r ? r[0] : 0; }
const regress = Object.keys(base).filter(k => k[0] !== '_' && counts[k] < base[k]).map(k => `${k}: ${counts[k]} is below baseline ${base[k]}`);
const failed = checks.filter(c => !c.ok).map(c => c.name); const fails = checks.flatMap(c => c.out.split('\n').filter(l => /^FAIL/.test(l)));
const rec = { date: new Date().toISOString(), counts, baseline: base, seconds: Object.fromEntries(checks.map(c => [c.name, c.seconds])), failedChecks: failed, regressions: regress };
console.log(JSON.stringify(rec, null, 2)); fails.forEach(l => console.log(l)); checks.filter(c => !c.ok).forEach(c => console.log('--- last lines of ' + c.name + ' ---\n' + c.out.split('\n').slice(-15).join('\n')));
const raised = Object.keys(base).filter(k => k[0] !== '_' && counts[k] > base[k]);
if (raised.length) console.log('Note: ' + raised.map(k => `${k} ${counts[k]} > baseline ${base[k]}`).join(', ') + ' (raise tests/baseline.json)');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Test results\n```json\n' + JSON.stringify(rec, null, 2) + '\n```\n');
if (process.env.RECORD_PATH) fs.writeFileSync(process.env.RECORD_PATH, JSON.stringify(rec, null, 2));
process.exit(failed.length || regress.length ? 1 : 0);
