#!/usr/bin/env python3
"""Build the standalone app with Python standard library only."""
from pathlib import Path
import argparse,hashlib
parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true',help='Verify without writing');args=parser.parse_args()
root=Path(__file__).resolve().parent
page=(root/'src/page.html').read_text(encoding='utf-8')
for marker,name in [('CSS','style.css'),('CORE','core.js'),('MODEL','model.js'),('UI','ui.js')]:
    token='/* '+marker+' */'
    if page.count(token)!=1:raise SystemExit('Missing or duplicate marker: '+marker)
    page=page.replace(token,(root/'src'/name).read_text(encoding='utf-8').replace('</script','<\\/script'))
data=page.encode('utf-8');target=root/'app/index.html'
if args.check:
    if not target.is_file() or target.read_bytes()!=data:raise SystemExit('Source/build mismatch')
else:
    target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
print(('Verified' if args.check else 'Built')+' app/index.html SHA256 '+hashlib.sha256(data).hexdigest())
