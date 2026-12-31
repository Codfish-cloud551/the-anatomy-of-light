const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const questions = require('./questions.json')

function article(r, embed = false) {
  const pictures = r.media.filter(m => m.type === 'image').map(m => {
    const web = m.src.replace(/^field\//, 'field-web/').replace(/\.jpg$/i, '.webp')
    const href = embed ? (m.src.startsWith('field-web/') ? m.src : web) : m.src
    const src = embed ? href : web
    const title = embed ? '展示用 WebP 图版（经授权内嵌显示）' : '显示为 960px WebP 派生图；点击查看原始登记 JPG'
    return `<a href="${esc(href)}" title="${title}"><img src="${esc(src)}" alt="${esc(m.alt || r.zh)}" loading="lazy" decoding="async"></a>`
  }).join('')
  const pairs = r.pairs ? `<div class="pairs">${r.pairs.map(([time, who, note]) =>
    `<div><b>${esc(time)}</b><strong>${esc(who)}</strong><p>${esc(note)}</p></div>`).join('')}</div>` : ''
  const links = r.relations ? `<dl>${r.relations.map(([title, note]) =>
    `<dt>${esc(title)}</dt><dd>${esc(note)}</dd>`).join('')}</dl>` : ''
  const source = r.url ? `<a href="${esc(r.url)}" rel="noreferrer">${esc(r.source)} ↗</a>` : esc(r.source)
  return `<article id="r-${esc(r.id)}">
  <small>${esc(r.id)}　/　${esc(r.type)}${r.public ? '　·　脱敏公开候选' : '　·　内部研究'}</small>
  <h3>${esc(r.zh)}<span lang="en">${esc(r.en)}</span></h3>
  ${r.place ? `<p>${[r.date, r.place, r.subject].filter(Boolean).map(esc).join('　·　')}</p>` : ''}
  ${pictures}<p>${esc(r.body)}</p>${pairs}${links}
  <div class="cite-box"><p><b>来源：</b>${!r.place && r.date ? esc(r.date) + '　/　' : ''}${source}</p><p><b>核验与授权：</b>${esc(r.verification)}　·　${esc(r.rights)}</p>${r.sourceHash ? `<details class="hash-fold"><summary>查看原件 SHA-256 与内部文件位置</summary><p class="hash">SHA-256　${esc(r.sourceHash)}<br>${esc(r.sourceFile || '')}</p></details>` : ''}</div></article>`
}

function noglScript(isPublic, embed = false) {
  return '<script>(function(){var embed=' + (embed ? 'true' : 'false') + ';var gl=null;try{gl=document.createElement("canvas").getContext("webgl2")}catch(e){}if(!gl){var links=document.querySelectorAll(\'a[href="index.html"]\');for(var i=0;i<links.length;i++){var a=links[i];if(' + (isPublic ? 'true' : 'false') + '){var s=document.createElement("span");s.textContent="当前为纯图文读本模式（未启用 WebGL）";s.style.cssText="font-size:12px;color:#666";a.replaceWith(s)}else{a.href=(embed ? "../VISITOR.html?to=map" : "museum/VISITOR.html?to=map");a.textContent="前往母馆导览 ↗"}}}})()</script>'
}

module.exports = function (records, rooms, opts = {}) {
  const embed = !!opts.embed
  const featured = records.filter(r => r.display !== false)
  const appendix = records.filter(r => r.display === false)
  const internal = records.some(r => r.public !== true)
  const photos = featured.filter(r => r.chapter === '04' && r.exhibits.includes('form') && r.media.some(m => m.type === 'image'))
  const sections = rooms.map(room => `<section id="ch${room.id}">
  <h2><b>${room.id}</b> ${esc(room.name)} <span lang="en">${esc(room.en)}</span></h2>
  <p class="question">${esc(questions[room.id] || '')}</p>
  ${featured.filter(r => r.chapter === room.id).map(r => article(r, embed)).join('')}
  ${room.id === '03' && photos.length ? `<p class="see">实物图录　${photos.map(r => `<a href="#r-${esc(r.id)}">${esc(r.zh)} ↗</a>`).join('　')}</p>` : ''}</section>`).join('')
  const team = [['匿名成员', '一、项目依据与策展必要性（与匿名成员共同承担）'], ['匿名成员', '三、影像形式与展项设计（与匿名成员共同承担）'], ['匿名成员', '一、项目依据与策展必要性（与匿名成员共同承担）'], ['匿名成员', '四、口述史访谈与拍摄方案；七、社区参与、档案保存与后续使用（与匿名成员、匿名成员协作）'], ['匿名成员', '三、影像形式与展项设计；四、口述史访谈与拍摄方案（与匿名成员、匿名成员协作）'], ['匿名成员', '六、展陈与活动安排；八、伦理、版权与风险控制（与匿名成员协作）'], ['匿名成员', '二、策展主题、目标观众与观看路径；五、人工智能应用与人工审核']]
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
  <title>光的骨骼 · 策展读本${internal ? '（内部研究）' : ''}</title>
  <style>
  *{box-sizing:border-box}html{scroll-padding-top:20px}
  body{margin:auto;max-width:1180px;padding:26px 5% 48px;background:#f7f6f2;color:#20211e;font:16px/1.85 Arial,'Microsoft YaHei',sans-serif;overflow-wrap:anywhere}
  a,summary{color:inherit;cursor:pointer;text-underline-offset:4px}a:hover,summary:hover,small,b,section:target h2{color:#a63224}
  :focus-visible{outline:2px solid #a63224;outline-offset:4px}
  header,footer{display:flex;align-items:center;gap:14px;justify-content:space-between;padding:0 0 19px;font-size:13px}
  header{border-bottom:3px solid #20211e}header a,footer a,nav a{text-decoration:none}header b{display:block;font-size:12px;color:#a63224}header a{flex-shrink:0}
  main{display:grid;grid-template-columns:200px minmax(0,1fr);gap:8%;padding-top:28px}nav{align-self:start;position:sticky;top:22px;font-size:14px}
  h1,h2,h3{margin:0;line-height:1.35}h1{font-size:34px;margin:0 0 28px;letter-spacing:-.04em}h1 span{display:block;font-size:14px;font-weight:400;margin-top:8px;letter-spacing:.04em;color:#555}
  h2{font-size:27px;padding:0 0 12px;border-bottom:1px solid;margin-top:10px}h2 span{display:inline-block;font-size:13px}h3{font-size:21px;margin-top:4px}
  h3 span{display:block;color:#5a5c55;font-size:12px;font-weight:400;margin-top:3px}
  nav a{display:block;border-top:1px solid #c7c6c1;padding:9px 0}section{padding-bottom:48px}article{padding:22px 0 16px;max-width:72ch}
  article+article,dt,dd{border-top:1px solid #d0cfc9}img{display:block;max-width:100%;max-height:85vh;margin:20px auto;height:auto}
  p{white-space:pre-line;margin:12px 0}details{color:#4d4f49;font-size:12px}summary{width:max-content;min-height:36px;display:flex;align-items:center}small{font-size:12px}
  .cite-box{border-top:1px solid #d0cfc9;padding-top:10px;margin-top:14px;color:#4d4f49;font-size:12.5px}.cite-box p{margin:5px 0;font-size:12.5px;line-height:1.7;white-space:normal}.cite-box b{color:#333;font-weight:600}.hash-fold summary{font-size:11.5px;min-height:30px}
  .q{font-size:14px;font-weight:600;color:#a63224}.question{font-size:15px;font-weight:600;margin:12px 0 6px}
  .pairs{display:grid;grid-template-columns:1fr 1fr;gap:6%;padding:15px 0}.pairs div{border-top:2px solid #a63224}.pairs b{display:block;font-size:25px}.pairs p{margin-top:6px;font-size:14px}
  dl{display:grid;grid-template-columns:6em auto}dt,dd{padding:12px 0;margin:0}dt{font-weight:bold}.hash{font-size:11px;word-break:break-all;color:#666}
  .see{font-size:14px;line-height:2.2}.see a{display:inline-block}.credits-grid{display:grid;grid-template-columns:9em 1fr;gap:8px 18px;font-size:13px}.credits-grid div{padding:7px 0;border-bottom:1px solid #dedcd5}
  #credits p{font-size:14px}footer{border-top:2px solid;padding-top:20px;margin-top:20px}
  @media(max-width:800px),(max-height:500px){body{padding:16px 5%;font-size:15px}main{display:block;padding-top:20px}nav{position:static;display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:26px;font-size:13px}nav a:last-child,h1{grid-column:1/-1}h1{font-size:28px}h2{font-size:23px}section{padding-bottom:32px}.pairs{grid-template-columns:1fr;gap:10px}dl{grid-template-columns:5em auto}.credits-grid{grid-template-columns:1fr}}
  </style>
  <body id="top"><header><div>策展读本 / Exhibition reader<b>${internal ? '内部研究版 · 含未授权公开资料，不得外发' : '脱敏公开版 · 未收录受限照片与访谈原文'}</b></div><a href="index.html">返回展厅 ↗</a></header>
  <main><nav aria-label="读本目录"><h1>光的骨骼<span lang="en">THE ANATOMY OF LIGHT</span></h1>
  ${rooms.map(r => `<a href="#ch${r.id}"><b>${r.id}</b>　${esc(r.name)}</a>`).join('')}
  ${internal && appendix.length ? '<a href="#appendix">备查与未采用条目</a>' : ''}<a href="#credits">来源与制作声明</a></nav>
  <div>${sections}
  ${internal && appendix.length ? `<section id="appendix"><h2>备查与未采用条目</h2><p>以下条目用于核对材料关系或后续授权，不作为独立访谈证据，也不进入主展界面。</p>${appendix.map(r => article(r, embed)).join('')}</section>` : ''}
  <section id="credits"><h2>来源、分工与制作声明</h2>
  ${internal && !embed ? '<p><b>创作团队</b>　匿名成员　匿名成员　匿名成员　匿名成员　匿名成员　匿名成员　匿名成员</p>' : ''}
  <p>官方项目档案用于核对项目、申报归属与文化背景；策展问题和关系图体现本展的研究视角，实际社会关系与行业规模仍需进一步调查。</p>
  ${internal ? (embed ? `<p>现场照片与访谈研究内容的使用范围以各条展签「核验状态 / 使用边界」标注为准；访谈原始录音尚未回听，未回听数字不写作事实。本读本随授权展陈内嵌版本提供，署名以项目组最终公开确认为准。</p>` : `<p>现场照片仅供内部研究。访谈中的时间比较来自 AI 纪要转述，原始录音尚未回听；本轮已找到并逐字核对访谈 Word、要点表 XLSX 与既有提取文本，但“核对文件一致”不等于“已确认公开授权”。</p><h3>小组策展方案分工记录（内部依据）</h3><div class="credits-grid">${team.map(([n, r]) => `<div><b>${n}</b></div><div>${r}</div>`).join('')}</div><p>来源：小组策展方案共同写作稿附表。该表写明分工与权重已由组内确认；公开网络发布时的署名形式仍应以团队最终确认和授权范围为准。</p>`) : '<p>公开读本未收录授权待确认的访谈、现场照片与音视频。章节的策展研究问题与官方出处可用于公共阅读。</p>'}
  <p>三维模型用于观察材料、形态和透光关系。覆纸分区与概念点灯经过展陈处理，不能推定实物内部绑扎或标准制作顺序。尾厅四层莲花灯为本项目独立的当代数字艺术创作。</p>
  <p>AI 参与资料整理、展签辅助撰写与数字程序开发；研究事实以各条目的原件核验、来源链接和公开授权状态为限。</p>
  </section></div></main>
  <footer><a href="#top">回到目录 ↑</a><a href="index.html">返回展厅 ↗</a></footer>${noglScript(!internal, embed)}</body></html>`
}
