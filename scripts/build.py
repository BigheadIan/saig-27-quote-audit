from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
s=(root/'src/page.html').read_text()
s=s.replace('<title>#27 物料报价核算 · 离线原型</title>','<title>#27 自动演示 · 离线候选版</title>')
s=s.replace('</style>','\n'+(root/'src/demo.css').read_text()+'</style>')
s=s.replace('<main>','<main>'+(root/'src/demo-panel.html').read_text())
for marker,text in [('CORE',(root/'src/core.js').read_text()),('DATA','const CLEAN='+json.dumps(json.loads((root/'fixtures/clean.json').read_text()),ensure_ascii=False)+';'),('UI',(root/'src/ui.js').read_text()+'\n'+(root/'src/demo.js').read_text())]:
 s=s.replace('/* '+marker+' */',text.replace('</script','<\\/script'))
(root/'index.html').write_text(s)
print('Built offline demo:',len(s.encode()),'bytes')
