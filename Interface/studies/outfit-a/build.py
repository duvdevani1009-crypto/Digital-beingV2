"""Bundle Outfit A with the shared island scenery and the pinned Three.js build."""
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parent
lib = root.parents[1] / 'node_modules/three'
html = (root / 'index.html').read_text()
for src in ['../../node_modules/three/build/three.min.js', 'render.js',
            '../../assets/island.js', 'assets/traveler.js', 'island.js']:
    js = (root / src).read_text()
    if src == 'render.js':
        for asset in ['../../assets/sky.webp', '../../assets/grove.webp',
                      '../../assets/surfaces.webp', 'assets/portrait.webp']:
            assert asset in js, asset
            data = b64encode((root / asset).read_bytes()).decode('ascii')
            js = js.replace(asset, 'data:image/webp;base64,' + data)
    tag = f'<script src="{src}"></script>'
    assert tag in html, src
    html = html.replace(tag, '<script>' + js + '</script>')
(root / 'Luma.html').write_text(html + '<!--' + (lib / 'LICENSE').read_text() + '-->')
