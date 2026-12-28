"""Build an offline game, optionally with a reviewed private wardrobe."""
import argparse
import json
import sys
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parent
lib = root / 'node_modules/three'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--appearance', action='store_true',
                    help='include validated private World/appearance.json in a local build')
args = parser.parse_args()
look = {}
if args.appearance:
    sys.path.insert(0, str(root.parent / 'scripts'))
    from appearance import appearance
    look = appearance(root.parent / 'World/appearance.json')

html = (root / 'index.html').read_text()
for src in ['node_modules/three/build/three.min.js', 'render.js', 'assets/island.js',
            'assets/traveler.js', 'island.js']:
    js = (root / src).read_text()
    if src == 'render.js':
        for name in ['sky', 'grove', 'surfaces', 'portrait', 'regalia']:
            file = root / 'assets' / (name + '.webp')
            data = b64encode(file.read_bytes()).decode()
            js = js.replace('assets/' + file.name, 'data:image/webp;base64,' + data)
    if src == 'assets/traveler.js':
        assert '/*appearance*/ {}' in js
        js = js.replace('/*appearance*/ {}', json.dumps(look))
    tag = f'<script src="{src}"></script>'
    assert tag in html, src
    html = html.replace(tag, '<script>' + js + '</script>')
name = 'Luma-private.html' if args.appearance else 'Luma.html'
(root / name).write_text(html + '<!--' + (lib / 'LICENSE').read_text() + '-->')
