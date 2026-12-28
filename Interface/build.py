"""Bundle the game with local Three.js and embedded, offline textures."""
from pathlib import Path
from base64 import b64encode

root = Path(__file__).resolve().parent
lib = root / 'node_modules/three'
html = (root / 'index.html').read_text()
for src in ['node_modules/three/build/three.min.js','render.js','assets/island.js','assets/traveler.js','island.js']:
    js = (root / src).read_text()
    if src == 'render.js':
        for file in sorted((root / 'assets').glob('*.webp')):
            js = js.replace('assets/'+file.name, 'data:image/webp;base64,'+b64encode(file.read_bytes()).decode())
    tag = f'<script src="{src}"></script>'
    assert tag in html, src
    html = html.replace(tag, '<script>'+js+'</script>')
(root / 'Luma.html').write_text(html + '<!--'+(lib / 'LICENSE').read_text()+'-->')
