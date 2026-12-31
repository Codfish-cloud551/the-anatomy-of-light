from pathlib import Path
p=Path('近景对照.html')
s=p.read_text('utf-8-sig').replace("entry:'00 未亮'", """'detail-close':'绑扎特写','glow-close':'纸灯特写','lit-close':'花瓣特写','master-close':'红灯特写',entry:'00 未亮'""").replace('nav.children[4]','nav.children[0]').replace("  $('#full').href=pictures[1].src='work/macro/after/'+k+'.png'","  $('#full').href=pictures[1].src='work/macro/after/'+k+'.png'").replace("pictures[0].src='work/lens/clean/'+k+'.png'","pictures[0].src=(k.endsWith('-close')?'work/macro/before/':'work/lens/clean/')+k+'.png'").replace('点按画面放大，拖动查看细节。下方滑块控制左右分界。','特写由三维相机单独渲染。点按放大，拖动画面查看细节。').replace('<button>全景','<button>适屏')
p.write_text(s,'utf8')
p=Path('work/macro/review.cjs')
s=p.read_text('utf-8-sig').replace('nth(4)','nth(0)').replace("await p.locator('#zooms button').last().click()","await p.locator('#zooms button').last().click(); await p.locator('#zooms button').first().click()")
p.write_text(s,'utf8')
