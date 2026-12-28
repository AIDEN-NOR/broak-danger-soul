"""Build the desktop portal archive without changing the standalone site."""
from pathlib import Path
import re,zipfile
root=Path(__file__).resolve().parents[1]
out=root/'dist'/'broak-yandex.zip'
out.parent.mkdir(exist_ok=True)
html=(root/'index.html').read_text()
assert html.count('<head>')==1
html=html.replace('<head>','<head>\n  <script defer id="portal-sdk" src="/sdk.js"></script>')
files=[root/'styles.css']
loader=(root/'src/engine/assetLoader.js').read_text()
for folder in ('src','assets','vendor'):
    for path in sorted((root/folder).rglob('*')):
        if not path.is_file() or any(p.startswith('.') for p in path.relative_to(root).parts):continue
        if path.name in ('q_house_1.glb','q_house_3.glb','q_inn.glb','q_market.glb') and path.name not in loader:continue
        files.append(path)
for model in re.findall(r"'\./(assets/models/[^']+\.glb)'",loader):
    if root/model not in files:raise ValueError(model)
size=sum(p.stat().st_size for p in files)+len(html.encode())
if size>100000000:raise ValueError('Сборка больше 100 МБ')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('index.html',html)
    for p in files:z.write(p,p.relative_to(root).as_posix())
print(out, size,'bytes unpacked')
