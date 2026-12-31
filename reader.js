import {createElement, ArrowUpRight, X, ArrowLeft, ChevronLeft, ChevronRight, House, CircleHelp, Map, BookOpen} from 'lucide'
import {showMap, showTicket} from './guide.js'
import {observe} from './observer.js'
import {fieldThumbUrl, cachedFieldThumb, ensureFieldPayload} from 'al-field-view'

const $ = s => document.querySelector(s), dialog = $('dialog'), page = $('#page')
const records = window.catalog
const photos = records.filter(r => r.media.some(m => m.type === 'image'))
export const rec = id => records.find(r => r.id === id)
const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const title = r => `<h2>${esc(r.zh)}</h2><div class="sub">${esc(r.en)}</div>`

function cite(r) {
  const source = r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.source)} ↗</a>` : esc(r.source)
  return `<dl class="record-meta">
    <div><dt>资料来源</dt><dd>${source}</dd></div>
    <div><dt>核验状态</dt><dd>${esc(r.verification)}</dd></div>
    <div><dt>使用边界</dt><dd>${esc(r.rights)}</dd></div>
  </dl>${r.sourceHash && !EMBED_EDITION ? `<details class="fingerprint"><summary>查看原件 SHA-256 与内部文件位置</summary><p class="hash">SHA-256　${esc(r.sourceHash)}<br>${esc(r.sourceFile || '')}</p></details>` : ''}`
}
function button(parent, name, fn, icon = ArrowUpRight) {
  const b = document.createElement('button')
  b.className = 'textlink'; b.append(document.createTextNode(name), createElement(icon)); b.onclick = fn; parent.append(b)
  return b
}
function media(parent, r) {
  for (const {src, type, credit, caption, poster} of r.media) {
    if (!src || !['audio', 'video'].includes(type)) continue
    const item = document.createElement(type)
    if (type === 'video') {
      item.className = 'record-video'; item.controls = true; item.preload = 'none'
      if (poster) item.poster = poster
      item.src = src
      item.playsInline = true; item.setAttribute('playsinline', '')
      if (r.evidenceLevel === 'interview-audio-with-ai-illustration') {
        const note = document.createElement('p'); note.className = 'video-ai-notice'
        note.textContent = '访谈原声 × AI 艺术示意影像：画面为 AI 生成艺术示意，非传承人工艺过程实拍；字幕已内嵌于画面，可开启原声收听访谈。'
        parent.append(note)
      }
      parent.append(item)
      if (credit) { const cp = document.createElement('p'); cp.className = 'video-credit'; cp.textContent = credit; parent.append(cp) }
      continue
    }
    item.controls = true; item.preload = 'metadata'; item.src = src
    if (caption) { const track = document.createElement('track'); track.kind = 'captions'; track.src = caption; track.default = true; item.append(track) }
    parent.append(item, document.createTextNode(credit || ''))
  }
}
function chapterQuestion(r) {
  return r?.question ? `<div class="chapter-question">${esc(r.question)}</div>` : ''
}

export function readers({pause, jump, play, state, group}) {
  let stack = [], clean, returnTo, photoToken = 0
  function close() {
    clean?.(); clean = null; stack = []; page.querySelectorAll('video').forEach(v => { try { v.pause() } catch {} }); dialog.close(); page.replaceChildren()
    if (returnTo?.isConnected) returnTo.focus({preventScroll:true})
  }
  function open(id, index = 0, back = false) {
    const isSpecial = ['help', 'guide', 'ticket', 'observe', 'album', 'sources'].includes(id)
    if (!rec(id) && !isSpecial) return
    if (!dialog.open) { returnTo = document.activeElement; pause(); dialog.showModal() }
    clean?.(); clean = null
    if (!back) stack.push([id, index])
    $('#back').hidden = stack.length < 2
    const r = rec(id)
    const kind = r?.chapter === '01' ? 'label' : id
    dialog.dataset.kind = kind
    $('#caption').textContent = ({
      help:'参观帮助', guide:'全馆导览', ticket:'参观纪念票', sources:'研究来源 · 核验状态与展签索引', label:'01　骨　/　展品观察',
      time:'02　手　/　劳动时间', voice:'02　手　/　口述史阅读',
      observe:'03　形　/　结构观察 · 解释性重构', album:'03　形　/　实物灯彩图录',
      field:'04　人与城　/　FIELD ARCHIVE 001', network:'04　人与城　/　策展研究示意',
      labor:'02　手　/　工艺研究', film:'02　手　/　影院放映', form:'03　形　/　形态对照',
      C02:'02　手　/　跨技艺比较（非灯彩证据）',
    })[kind] || r?.zh || ''
    const go = n => { close(); jump(n) }
    page.querySelectorAll('video').forEach(v => { try { v.pause() } catch {} })
    page.replaceChildren()

    if (id === 'guide') showMap(page, state(), s => go(Number(s)), async () => { close(); await jump(0); play() })
    else if (id === 'ticket') showTicket(page, state())
    else if (id === 'observe') clean = observe(page, group())
    else if (id === 'help') {
      page.innerHTML = `<article class="essay"><h2>参观方式</h2><p class="record-type">沿着动线观看，也可以直接选择章节</p><p>推荐路线沿六章连续行进，在尾厅停下。再次按下按钮可暂停行进，点亮由你完成。</p><p>在画面上拖动可以转向；滚轮、进度线和左右方向键沿已验收的参观动线前进与后退。任何时候都可以从地图选择章节。</p><p>序厅触摸或拖动光束。主厅选择编号展签。结构观察中拖动旋转，滚轮、双指或加减键查看细部。</p><p>Tab 切换焦点，Esc 逐层返回。参观记录保留在当前页面会话中。</p><a class="textlink" href="Reading.html#credits" target="_blank" rel="noopener">研究来源与制作声明 ↗</a></article>`
      button($('.essay'), '返回展览入口', () => go(0), House)
    } else if (!PUBLIC_EDITION && (id === 'field' || id === 'album')) {
      const items = id === 'album' ? photos.filter(f => f.exhibits.includes('form')) : photos
      if (!items.length) return
      const archive = rec('field') || items[0]
      page.innerHTML = `<div class="folio"><div class="plate"><div class="plate-stage"><img></div><div class="plate-foot"><span class="plate-counter"></span><button id="viewOriginal" type="button" aria-pressed="false">查看原始登记文件</button></div></div><article><div class="meta">${id === 'field' ? title(archive) : '<h2>荷花灯图录</h2><div class="sub">LOTUS LANTERNS · 对照图录</div>'}<br>${esc(archive.date || '')}　/　${esc(archive.place || '')}<br>现场摄影与纪要内嵌图 · 仅内部研究，公开授权待确认</div>
      <div id="photoText" aria-live="polite"></div><div class="controls"></div><div id="related"></div></article></div>`
      const controls = $('.folio .controls'), img = $('.plate img'), originalButton = $('#viewOriginal')
      let originalView = false
      if (EMBED_EDITION) { originalButton.hidden = true; originalButton.style.display = 'none' }
      ensureFieldPayload().then(() => {
        controls.querySelectorAll('.thumb-button img').forEach(el => {
          const url = cachedFieldThumb(el.dataset.thumbId)
          if (url) el.src = url
        })
      }).catch(() => {})

      function pick(i) {
        index = (i + items.length) % items.length
        originalView = false
        stack.at(-1)[1] = index
        const f = items[index], token = ++photoToken
        $('.plate-counter').textContent = `图版 ${index + 1} / ${items.length}　·　${f.id}`
        img.alt = f.zh
        const cached = cachedFieldThumb(f.id)
        if (cached) img.src = cached
        else fieldThumbUrl(f.id).then(url => { if (url && token === photoToken && !originalView) img.src = url }).catch(() => {})
        originalButton.textContent = '查看原始登记文件'; originalButton.setAttribute('aria-pressed', 'false')
        $('#photoText').innerHTML = `<h3>${esc(f.zh)}</h3><div class="sub">${esc(f.en)}</div><p>${esc(f.body)}</p><p class="note">${esc(f.source)}　/　${esc(f.verification)}</p>`
        controls.querySelectorAll('[data-photo]').forEach((b, n) => b.setAttribute('aria-current', i === n || b.dataset.photo === String(index)))
      }
      originalButton.onclick = () => {
        if (EMBED_EDITION) return
        const f = items[index]
        originalView = !originalView
        ++photoToken
        if (originalView) img.src = f.media[0].src
        else fieldThumbUrl(f.id).then(url => { if (url) img.src = url })
        originalButton.textContent = originalView ? '返回轻量显示副本' : '查看原始登记文件'
        originalButton.setAttribute('aria-pressed', String(originalView))
      }
      for (let i = -1; i <= items.length; i++) {
        const b = document.createElement('button')
        if (i === -1 || i === items.length) {
          b.className = 'nav-button'; b.title = i < 0 ? '上一幅' : '下一幅'; b.setAttribute('aria-label', b.title)
          b.append(createElement(i < 0 ? ChevronLeft : ChevronRight)); b.onclick = () => pick(index + (i < 0 ? -1 : 1))
        } else {
          b.className = 'thumb-button'; b.dataset.photo = i
          b.setAttribute('aria-label', '查看图版 ' + items[i].id + ' ' + items[i].zh)
          const thumb = document.createElement('img'), url = cachedFieldThumb(items[i].id)
          thumb.alt = ''; thumb.dataset.thumbId = items[i].id
          if (url) thumb.src = url
          b.append(thumb)
          b.dataset.photo = i
          b.onclick = () => pick(i)
        }
        controls.append(b)
      }
      pick(index)
      controls.classList.add('filmstrip')
      if (id === 'field') button($('#related'), '谁在支撑一盏灯？', () => open('network'))
      else button($('#related'), '实物与数字重构', () => open('form'))
      const keys = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); pick(index + (e.key === 'ArrowLeft' ? -1 : 1)) } }
      dialog.addEventListener('keydown', keys)
      clean = () => dialog.removeEventListener('keydown', keys)
    } else if (id === 'sources') {
      const chapters = [['00', '00 未亮'], ['01', '01 骨'], ['02', '02 手'], ['03', '03 形'], ['04', '04 人与城'], ['05', '05 光']]
      const nHash = records.filter(r => r.sourceHash).length
      const nBounded = records.filter(r => /待|未回听|未摄制|核验中|候选/.test(String(r.verification || '') + ' ' + String(r.rights || ''))).length
      page.innerHTML = `<article class="essay sources-index"><h2>研究来源、核验状态与展签索引</h2><p class="record-type">每一条展签均可回查资料来源、核验状态与使用边界</p><p class="lead-copy">本展以田野调查、访谈纪要与非遗公开档案为内容依据。访谈纪要未经原声回听的部分明确标注「待核验」，未摄制的工艺正片不以模拟影片替代；结构观察器、概念模型与公开几何线稿均为解释性重构，不冒充真实工艺记录。</p><dl class="record-meta"><div><dt>收录研究条目</dt><dd>当前版本共 ${records.length} 条展签与档案记录，其中 ${nHash} 条附原件 SHA-256 指纹可核对。</dd></div><div><dt>核验与授权状态</dt><dd>${nBounded} 条记录带有待回听、待摄制或授权边界说明（逐条见展签「核验状态 / 使用边界」栏）。</dd></div><div><dt>比较案例边界</dt><dd>C-02 书画复制从业者访谈仅作跨技艺比较案例，不作为秦淮灯彩传承人证词；具体未核验数字不写成事实。</dd></div></dl><div class="sources-list"></div><p><a class="textlink" href="Reading.html#credits" target="_blank" rel="noopener">研究来源与制作声明全文（Reading.html#credits）↗</a></p></article>`
      const box = page.querySelector('.sources-list')
      chapters.forEach(([cid, cname]) => {
        const sec = document.createElement('section'); sec.className = 'src-ch'
        const h = document.createElement('h3'); h.textContent = cname; sec.append(h)
        records.filter(r => r.chapter === cid).forEach(r => button(sec, r.zh, () => open(r.id)))
        box.append(sec)
      })
    } else if (id === 'time') {
      page.innerHTML = `<article class="work">${title(r)}<p class="record-type">${esc(r.type)}</p>${chapterQuestion(r)}<div class="pair" role="group" aria-label="两种工作范围对照"></div><p class="telling" aria-live="polite"></p><p>${esc(r.body)}</p><div class="screen-status"><div>左屏 · 双机位工艺正片对照位<small>双机位同步工艺实录仍待摄制 · 现有成片不冒充同步实拍</small></div><div>右屏 · 访谈原声影像放映<small>已接入访谈原声 × AI 艺术示意影像 · 放映厅银幕与影院看片可播</small></div></div><button class="pending-control" id="openHandsFilm" type="button">前往影院放映（访谈原声 × AI 示意影像）</button>${cite(r)}<details class="curation-spec"><summary>双屏拍摄规范（策展方案，尚未拍摄）</summary><p>小组策展方案要求左右两屏使用同一灯型、同一机位高度与同一色彩参数，共用时间基准，不加速、不删减关键工序，也不写胜负式旁白。当前这里展示的是访谈纪要与研究界面，不是已拍成的双屏影片。</p></details></article>`
      r.pairs.forEach(([n, who, body], i) => {
        const b = document.createElement('button')
        b.type = 'button'; b.innerHTML = `<span>${esc(who)}</span><b>${esc(n)}</b>`
        b.onclick = () => { document.querySelectorAll('.pair button').forEach(o => o.setAttribute('aria-pressed', String(b === o))); $('.telling').textContent = body; stack.at(-1)[1] = i }
        $('.pair').append(b)
      })
      $('.pair').children[Math.min(index, r.pairs.length - 1)].click()
      const fb = $('#openHandsFilm'); if (fb) fb.onclick = () => open('film')
      button($('.work'), '阅读口述史摘要', () => open('voice'))
    } else if (id === 'voice') {
      page.innerHTML = `<article class="essay">${title(r)}<p class="record-type">${esc(r.type)}</p>${chapterQuestion(r)}<p class="lead-copy">${esc(r.body)}</p><div class="theme-list" role="group" aria-label="研究阅读线索"></div><p class="telling" aria-live="polite"></p><p class="note">根据智能纪要原件转述整理。原始录音尚未回听，不提供模拟声纹、配音或伪时间码。</p>${cite(r)}</article>`
      const themes = r.themes || []
      themes.forEach(([label, text], i) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = label
        b.onclick = () => { document.querySelectorAll('.theme-list button').forEach(o => o.setAttribute('aria-pressed', String(o === b))); $('.essay .telling').textContent = text }
        $('.theme-list').append(b); if (i === Math.min(index, themes.length - 1)) b.click()
      })
      media($('.essay'), r)
    } else {
      page.innerHTML = `<article class="essay">${title(r)}<p class="record-type">${esc(r.type)}</p>${chapterQuestion(r)}<p class="lead-copy">${esc(r.body)}</p><div class="extra"></div>${cite(r)}</article>`
      const detail = $('.extra')
      if (!PUBLIC_EDITION && kind === 'label' && rec('field')) button(detail, id === 'bloom' ? '对照现场荷花灯与作坊' : '延伸核对 · 作坊现场', () => open('field', id === 'bloom' ? 2 : 0))
      if (id === 'network') {
        detail.innerHTML = '<div class="spine"><svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true"></svg><b>灯彩</b></div><p class="telling" aria-live="polite"></p>'
        const svg = detail.querySelector('.spine svg')
        const positions = [[18, 24], [50, 15], [82, 24], [16, 56], [84, 56], [30, 84], [70, 84]]
        positions.forEach(([x, y]) => { svg.innerHTML += `<line x1="300" y1="150" x2="${x * 6}" y2="${y * 3}" />` })
        r.relations.forEach(([name, q], i) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = name
          b.style.left = positions[i][0] + '%'; b.style.top = positions[i][1] + '%'
          b.onclick = () => { detail.querySelectorAll('.spine button').forEach(o => o.setAttribute('aria-pressed', String(b === o))); detail.querySelector('.telling').textContent = q }
          detail.querySelector('.spine').append(b)
          if (i === 1) b.click()
        })
        button(detail, '查看官方档案与来源登记', () => window.open('Reading.html#credits', '_blank', 'noopener'))
      }
      media(detail, r)
    }
    page.scrollTop = 0
    $('#dismiss').focus({preventScroll:true})
  }
  function pop() { if (stack.length < 2) return close(); stack.pop(); open(...stack.at(-1), true) }
  dialog.oncancel = e => { e.preventDefault(); pop() }
  dialog.onclick = e => { if (e.target === dialog) close() }
  for (const [key, icon, cb] of [['dismiss', X, close], ['back', ArrowLeft, pop], ['home', House, () => jump(0)], ['help', CircleHelp, () => open('help')], ['axon', Map, () => open('guide')], ['read', BookOpen]]) {
    const el = $('#' + key)
    el.prepend(createElement(icon)); el.setAttribute('aria-label', el.title)
    if (cb) el.onclick = cb
  }
  $('#ticket').onclick = () => open('ticket')
  $('#end span').textContent = rec('end')?.body || ''
  return {open, close}
}
