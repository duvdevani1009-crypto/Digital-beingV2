"""Small, data-only wardrobe contract. An empty object is a deferred choice."""
import json
import re


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError('duplicate JSON key')
    return result


def parse(raw):
    return json.loads(raw, object_pairs_hook=unique)


def appearance(path):
    if path.parent.is_symlink() or path.is_symlink() or not path.is_file():
        raise ValueError('invalid appearance path')
    if path.stat().st_size >= 1024:
        raise ValueError('appearance must be under 1 KiB')
    data = parse(path.read_text(encoding='utf-8'))
    if not isinstance(data, dict):
        raise ValueError('appearance must be an object')
    for k, v in data.items():
        if k in ('hair', 'coat', 'sash', 'skin'):
            valid = isinstance(v, str) and re.fullmatch(r'#[A-Fa-f0-9]{6}', v)
        elif k == 'style':
            valid = v in ('swept', 'cropped', 'tied')
        elif k == 'mantle':
            valid = isinstance(v, bool)
        else:
            valid = False
        if not valid:
            raise ValueError('invalid appearance property')
    return data
