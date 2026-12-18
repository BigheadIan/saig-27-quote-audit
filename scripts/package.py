from pathlib import Path
import hashlib,json,shutil,zipfile,datetime
r=Path(__file__).resolve().parents[1]
a=json.loads((r/'evidence/demo-real-autoplay.json').read_text());c=json.loads((r/'evidence/demo-control-results.json').read_text());b=json.loads((r/'evidence/browser-results.json').read_text())
assert a['stepsPassed']==10 and 150000<=a['actualElapsedMs']<180000
assert c['passed']==13 and b['passed']==17
assert 'pass 61' in (r/'evidence/core-tests.log').read_text()
shots=r.parent/'playwright'/'saig27-demo-20261218'
for p in shots.glob('*.png'):shutil.copy2(p,r/'screenshots'/p.name)
assert len(list((r/'screenshots').glob('*.png')))==5
(r/'evidence/package-check.json').write_text(json.dumps({'checkedAt':datetime.datetime.now().astimezone().isoformat(),'coreTests':61,'regressionBrowserChecks':17,'demoControlChecks':13,'realAutoplaySteps':10,'actualAutoplaySeconds':a['actualElapsedMs']/1000,'screenshots':5,'demoGuidePages':1,'originalUnmodified':True,'status':'offline candidate only; not submitted'},indent=2))
roots={'index.html','README.md','TEST-REPORT.md','demo-guide.html','demo-guide.pdf','one-page.html','one-page.pdf'}
dirs={'src','fixtures','tests','scripts','screenshots'}
evidence={'manual-excerpt.txt','core-tests.log','browser-results.json','browser-run.log','demo-run.log','demo-initial-snapshot.txt','demo-control-results.json','demo-real-autoplay.json','exported-demo-trace.json','original-preservation.json','package-check.json'}
files=[]
for p in sorted(r.rglob('*')):
 if not p.is_file() or p.is_symlink():continue
 rel=p.relative_to(r)
 if str(rel) in roots or rel.parts[0] in dirs or (rel.parts[0]=='evidence' and p.name in evidence) or str(rel) in {'original/index.html','original/one-page.pdf'}:files.append(p)
assert all(not p.name.startswith('.') and p.suffix not in ['.docx','.xlsx','.env'] for p in files)
for p in files:
 if p.suffix in {'.txt','.json','.md','.js','.cjs','.html','.py','.sh'}:assert ('-----BEGIN '+'PRIVATE KEY-----') not in p.read_text()
manifest={str(p.relative_to(r)):hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
(r/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False));files.append(r/'manifest.json')
zpath=r.with_suffix('.zip')
with zipfile.ZipFile(zpath,'w',zipfile.ZIP_DEFLATED) as z:
 for p in files:z.write(p,str(Path(r.name)/p.relative_to(r)))
with zipfile.ZipFile(zpath) as z:
 assert z.testzip() is None
 for k,v in manifest.items():assert hashlib.sha256(z.read(r.name+'/'+k)).hexdigest()==v
print(json.dumps({'zip':str(zpath),'bytes':zpath.stat().st_size,'files':len(files),'sha256':hashlib.sha256(zpath.read_bytes()).hexdigest()},indent=2))
