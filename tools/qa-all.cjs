const fs = require('fs'), path = require('path'), {spawn} = require('child_process')

const D = path.resolve(__dirname, '..')
process.chdir(D)
const logsDir = path.join(D, 'proof/qa-all')
fs.mkdirSync(logsDir, {recursive:true})
const PYTHON = process.env.AL_PYTHON || 'python'
const withPerformance = process.argv.includes('--with-performance')

const steps = [
  {name:'build', cmd:process.execPath, args:['build.cjs'], timeout:180000},
  {name:'route-clearance', cmd:process.execPath, args:['check-route.cjs'], timeout:120000},
  {name:'ui-polish', cmd:process.execPath, args:['tools/verify-ui-polish.cjs'], timeout:240000},
  {name:'desktop', cmd:process.execPath, args:['desktop.cjs'], timeout:180000},
  {name:'mobile', cmd:process.execPath, args:['mobile.cjs'], timeout:180000},
  {name:'public-qa', cmd:process.execPath, args:['public-qa.cjs'], timeout:150000},
  {name:'p0-integration', cmd:process.execPath, args:['tools/p0-integration.cjs'], timeout:480000},
  {name:'rights-static', cmd:PYTHON, args:['-B', 'tools/rights_audit.py'], timeout:90000},
  {name:'rights-runtime', cmd:process.execPath, args:['tools/rights_runtime.cjs'], timeout:150000},
  {name:'visual-review', cmd:process.execPath, args:['tools/visual-review.cjs'], timeout:180000},
  {name:'hands-film-qa', cmd:process.execPath, args:['tools/hands-film-qa.cjs'], timeout:240000},
  {name:'selected-target-qa', cmd:process.execPath, args:['tools/selected-target-qa.cjs'], timeout:300000},
  {name:'motion-performance', cmd:process.execPath, args:['tools/motion-performance-qa.cjs'], timeout:240000},
]
if (withPerformance) {
  steps.push({name:'performance-frozen', cmd:process.execPath, args:['tools/performance_phase06.cjs'], env:{AL_PERF_TAG:'qa-all-performance'}, timeout:420000})
  steps.push({name:'performance-http-cache', cmd:process.execPath, args:['tools/performance_phase06.cjs'], env:{AL_HTTP_CACHE:'aggressive', AL_EXTRA_HTTPCACHE:'1', AL_ONLY:'phase06-desktop-httpcache', AL_PERF_TAG:'qa-all-cachetest', AL_NO_SUMMARY:'1'}, timeout:200000})
}

function runStep(s) {
  return new Promise(resolve => {
    const started = Date.now(), logPath = path.join(logsDir, s.name + '.log')
    const chunks = []
    const child = spawn(s.cmd, s.args, {cwd:D, env:{...process.env, PYTHONIOENCODING:'utf-8', ...(s.env || {})}, windowsHide:true})
    let timedOut = false, finished = false
    const timer = setTimeout(() => { timedOut = true; try { child.kill('SIGKILL') } catch {} }, s.timeout)
    child.stdout.on('data', d => chunks.push(d))
    child.stderr.on('data', d => chunks.push(d))
    const finish = code => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      const text = Buffer.concat(chunks).toString('utf8')
      fs.writeFileSync(logPath, text, 'utf8')
      const seconds = +((Date.now() - started) / 1000).toFixed(1)
      const rec = {name:s.name, result:timedOut ? 'TIMEOUT' : (code === 0 ? 'PASS' : 'FAIL'), exitCode:code, timedOut, seconds, log:'proof/qa-all/' + s.name + '.log'}
      console.log(`${rec.result} ${s.name} (${seconds}s, exit=${code})`)
      if (code !== 0 || timedOut) console.log(text.slice(-1200))
      resolve(rec)
    }
    child.on('error', err => { chunks.push(Buffer.from(String(err))); finish(1) })
    child.on('close', code => finish(code == null ? 1 : code))
  })
}

;(async () => {
  const report = {startedAt:new Date().toISOString(), node:process.version, withPerformance, steps:[], result:'PASS'}
  for (const s of steps) {
    const r = await runStep(s)
    report.steps.push(r)
    if (r.result !== 'PASS') report.result = 'FAIL'
    fs.writeFileSync(path.join(D, 'proof/qa-all.json'), JSON.stringify(report, null, 2), 'utf8')
    // Stop chain after a failed build so later steps do not test half-written artifacts.
    if (r.name === 'build' && r.result !== 'PASS') break
  }
  report.finishedAt = new Date().toISOString()
  report.failed = report.steps.filter(s => s.result !== 'PASS').map(s => s.name)
  fs.writeFileSync(path.join(D, 'proof/qa-all.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log('QA-ALL RESULT:', report.result, `(${report.steps.filter(s=>s.result==='PASS').length}/${steps.length} passed)`)
  process.exit(report.result === 'PASS' ? 0 : 1)
})().catch(e => { console.error(e); process.exit(1) })
