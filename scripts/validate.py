"""Validate the Phase 1 snapshot using only the standard library."""
import argparse
import subprocess
from appearance import appearance, parse
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOMAINS = 'Identity Memory Interests Projects Library Journal World Communication'.split()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_schema(value, rule, key='state'):
    """Check the subset of JSON Schema used by STATE.schema.json."""
    types = {dict: 'object', int: 'integer', bool: 'boolean', str: 'string', type(None): 'null'}
    allowed = rule['type']
    if isinstance(allowed, str):
        allowed = [allowed]
    require(types.get(type(value)) in allowed, key)
    if isinstance(value, dict):
        require(set(value) == set(rule['required']), key + ' keys')
        for k, child in value.items():
            check_schema(child, rule['properties'][k], key + '.' + k)
    if isinstance(value, str):
        require(value.strip() and len(value) <= rule.get('maxLength', 64), key)
        if 'pattern' in rule:
            require(re.search(rule['pattern'], value), key)
    if 'minimum' in rule:
        require(value >= rule['minimum'], key)
    require(value == rule.get('const', value) and value in rule.get('enum', [value]), key)


def label(value, limit=120):
    require(isinstance(value, str) and value.strip() and len(value) <= limit, 'invalid text')


def identifier(value):
    label(value, 64)
    require(re.fullmatch('[a-zA-Z0-9_-]+', value), 'invalid ID')


def fields(row, keys, optional=''):
    required = set(keys.split())
    require(isinstance(row, dict) and required <= row.keys() <= required.union(optional.split()),
            'expected ' + keys)


def artifact(root, path, prefix=None):
    label(path, 240)
    parts = path.split('/')
    require(len(parts) > 1 and parts[0] in DOMAINS and
            (not prefix or path.startswith(prefix)), 'wrong directory')
    target = root
    for part in parts:
        require(re.fullmatch(r'[\w-][\w .-]*', part) and not part.endswith((' ', '.')),
                'unsafe path')
        target /= part
        require(not target.is_symlink(), 'symlink')
    require(target.is_file(), 'missing artifact')
    return target


def world(root, w, state):
    fields(w, 'schema_version title aesthetic avatar rooms objects')
    require(type(w['schema_version']) is int and w['schema_version'] == 1, 'world version')
    for key in ('title', 'aesthetic'):
        if w[key] is not None:
            label(w[key])
    require(w['avatar'] == state['identity']['avatar_asset'], 'avatar mismatch')
    if w['avatar'] is not None:
        asset = artifact(root, w['avatar'], 'World/Assets/')
        require(asset.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp'} and
                0 < asset.stat().st_size <= 5 * 1024**2, 'avatar format or size')
    rooms, ids = set(), set()
    for group in ('rooms', 'objects'):
        require(isinstance(w[group], list), group)
        for item in w[group]:
            if group == 'rooms':
                fields(item, 'id name')
            else:
                fields(item, 'id name room', 'artifact')
                identifier(item['room'])
                require(item['room'] in rooms, 'unknown room')
                if 'artifact' in item:
                    artifact(root, item['artifact'])
            identifier(item['id'])
            label(item['name'])
            require(item['id'] not in ids, 'duplicate world ID')
            ids.add(item['id'])
            if group == 'rooms':
                rooms.add(item['id'])
    require(state['location'] is None or state['location'] in rooms, 'unknown location')


def history_prefix(root, base, raw):
    """Only compare against an explicitly selected, local Git baseline."""
    commit = subprocess.check_output(
        ['git', 'rev-parse', '--verify', '--end-of-options', base + '^{commit}'],
        cwd=root, text=True).strip()
    prefix = subprocess.check_output(
        ['git', 'show', commit + ':System/activity.jsonl'], cwd=root)
    require(raw.startswith(prefix), 'previous activity changed or deleted')


def validate(root=ROOT, base=None):
    def read(path):
        file = root / path
        require(not file.parent.is_symlink() and not file.is_symlink(), 'unsafe snapshot path')
        return file.read_bytes().decode('utf-8')

    s = parse(read('System/state.json'))
    check_schema(s, parse(read('System/STATE.schema.json')))
    w = parse(read('World/world.json'))
    world(root, w, s)
    outfit = appearance(root / 'World/appearance.json')
    if s['active_project'] is not None:
        artifact(root, s['active_project'], 'Projects/')
    seen, sessions = set(), set()
    last = stamp = None
    log = read('System/activity.jsonl')
    if base:
        history_prefix(root, base, log.encode('utf-8'))
    require(not log or log.endswith('\n'), 'end each event with a newline')
    last_type = None
    for number, line in enumerate(log.split('\n')[:-1], 1):
        try:
            e = parse(line)
            fields(e, 'id session_id timestamp type summary', 'artifacts corrects')
            identifier(e['id'])
            identifier(e['session_id'])
            require(e['id'] not in seen, 'duplicate event')
            if e['type'] == 'correction':
                identifier(e.get('corrects'))
                require(e['corrects'] in seen, 'unknown correction target')
            else:
                require('corrects' not in e, 'only corrections have a target')
            last_type = e['type']
            seen.add(e['id'])
            sid = e['session_id']
            require(sid == last or sid not in sessions, 'interleaved sessions')
            sessions.add(sid)
            last = sid
            label(e['timestamp'], 20)
            require(re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z',
                                 e['timestamp']), 'UTC required')
            datetime.strptime(e['timestamp'], '%Y-%m-%dT%H:%M:%SZ')
            require(stamp is None or stamp <= e['timestamp'], 'out of order')
            stamp = e['timestamp']
            require(e['type'] in 'decision tool creation rest request error correction fiction'.split(),
                    'event type')
            label(e['summary'], 500)
            paths = e.get('artifacts', [])
            require(isinstance(paths, list) and len(paths) <= 20, 'artifacts')
            for path in paths:
                artifact(root, path)
        except ValueError as exc:
            raise ValueError(f'activity.jsonl line {number}: {exc}') from exc
    require((len(sessions), last, stamp) ==
            (s['session_count'], s['last_session_id'], s['last_session_at']), 'checkpoint mismatch')
    require(bool(sessions) == s['initialized'] == (s['status'] != 'not_initialized'), 'initialization')
    require((s['status'] == 'error') == (s['last_error'] is not None), 'error status')
    for status, event in [('error', 'error'), ('needs_approval', 'request')]:
        require((s['status'] == status) == (last_type == event), 'final event and status disagree')
    if not sessions:
        require(not outfit and not w['objects'] and not w['rooms'] and
                w['title'] is None and w['aesthetic'] is None, 'premature world')
        require(all(v is None for v in s['identity'].values()) and
                all(s[k] is None for k in ('activity', 'location', 'active_project')), 'premature state')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', help='approved local Git commit to check append-only history')
    args = parser.parse_args()
    try:
        validate(base=args.base)
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit(f'Invalid workspace: {exc}')
    print('Valid state, world, appearance and activity log')
