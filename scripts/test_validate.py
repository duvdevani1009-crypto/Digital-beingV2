"""Synthetic snapshots confined to temporary directories."""
import json
import re
import tempfile
import subprocess
from shutil import which
import unittest
from pathlib import Path

from validate import ROOT, validate


class Snapshot(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / 'System').mkdir()
        (self.root / 'World').mkdir()
        self.appearance = self.root / 'World/appearance.json'
        self.appearance.write_text('{}')
        schema = 'System/STATE.schema.json'
        (self.root / schema).write_bytes((ROOT / schema).read_bytes())
        self.event = dict(id='test', session_id='fixture', timestamp='2026-01-01T00:00:00Z',
                          type='rest', summary='Test only')
        self.state = dict(schema_version=1, initialized=True, session_count=1,
                          last_session_id='fixture', last_session_at=self.event['timestamp'],
                          status='idle', identity=dict(display_name=None, avatar_asset=None),
                          activity=None, location=None, active_project=None, last_error=None)
        self.world = dict(schema_version=1, title=None, aesthetic=None, avatar=None,
                          rooms=[], objects=[])

    def check(self, log=None):
        (self.root / 'System/state.json').write_text(json.dumps(self.state))
        (self.root / 'World/world.json').write_text(json.dumps(self.world))
        (self.root / 'System/activity.jsonl').write_text(
            json.dumps(self.event)+'\n' if log is None else log)
        validate(self.root)

    def test_checkpoint(self):
        self.check()

    def test_state(self):
        original = self.state.copy()
        for key, value in [('session_count', True), ('session_count', 2), ('status', 'live'),
                           ('activity', 'x'*501), ('initialized', False), ('unexpected', 1)]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                self.state[key] = value
                self.check()
            self.state = original.copy()

    def test_log(self):
        for log in ['{\n', '', '\n', json.dumps(self.event), (json.dumps(self.event)+'\n')*2]:
            with self.assertRaises(ValueError):
                self.check(log)

    def test_date(self):
        self.event['timestamp'] = self.state['last_session_at'] = '2026-02-30T00:00:00Z'
        with self.assertRaises(ValueError):
            self.check()

    def test_paths(self):
        (self.root / 'Projects').mkdir()
        (self.root / 'Projects/link').symlink_to('../System/state.json')
        for path in ['Projects/../System/state.json', '/tmp/file', 'Projects/link',
                     'System/state.json', 'Projects/%2e%2e/file']:
            self.event['artifacts'] = [path]
            with self.assertRaises(ValueError):
                self.check()

    def test_world(self):
        self.world['objects'] = [dict(id='a', name='fixture', room='missing')]
        with self.assertRaises(ValueError):
            self.check()

    def test_navigation(self):
        for page in ROOT.rglob('*.md'):
            if 'node_modules' in page.parts:
                continue
            for link in re.findall(r'\]\(([^)]+)\)', page.read_text()):
                if '://' not in link and not link.startswith('#'):
                    target = (page.parent / link.split('#')[0]).resolve()
                    self.assertTrue(target.is_relative_to(ROOT) and target.exists(), (page, link))

    def test_blank_snapshot(self):
        self.state.update(initialized=False, session_count=0, last_session_id=None,
                          last_session_at=None, status='not_initialized')
        self.check('')
        self.appearance.write_text('{"mantle":false}')
        with self.assertRaises(ValueError):
            self.check('')
        self.appearance.write_text('{}')
        self.world['title'] = 'Fixture'
        with self.assertRaises(ValueError):
            self.check('')

    def test_appearance(self):
        self.appearance.write_text('{"hair":"#abcd12","style":"tied","mantle":true}')
        self.check()
        for value in ['null', '{"style":"url()"}', '{"skin":"red"}', '{"coat":"#12345678"}',
                      '{"style":"tied","style":"cropped"}', '{"mantle":1}', '{"file":"x"}']:
            self.appearance.write_text(value)
            with self.assertRaises(ValueError):
                self.check()

    def test_episode_and_correction(self):
        episode = self.root / 'Memory/Episodes/fixture.md'
        episode.parent.mkdir(parents=True)
        episode.write_text('Synthetic test only')
        self.event['artifacts'] = ['Memory/Episodes/fixture.md']
        correction = dict(self.event, id='fix', session_id='second', type='correction',
                          corrects='test')
        self.state.update(session_count=2, last_session_id='second')
        def records():
            return json.dumps(self.event)+'\n'+json.dumps(correction)+'\n'
        self.check(records())
        correction['corrects'] = 'missing'
        with self.assertRaises(ValueError):
            self.check(records())
        correction['corrects'] = 'test'
        episode.unlink()
        with self.assertRaises(ValueError):
            self.check(records())

    def test_failure_and_approval(self):
        self.event['type'] = 'error'
        with self.assertRaises(ValueError):
            self.check()
        self.state.update(status='error', last_error='Synthetic failure')
        self.check()
        self.event['type'] = 'request'
        self.state.update(status='needs_approval', last_error=None)
        self.check()

    def test_stale_session(self):
        self.state['last_session_id'] = 'different'
        with self.assertRaises(ValueError):
            self.check()

    @unittest.skipUnless(which('git'), 'optional Git prefix check')
    def test_history(self):
        def git(*args):
            subprocess.run(['git', *args], cwd=self.root, check=True, capture_output=True)
        self.check()
        git('init', '-q')
        git('add', 'System/activity.jsonl')
        git('-c', 'user.name=Test', '-c', 'user.email=test@localhost',
            'commit', '-qm', 'Synthetic baseline')
        validate(self.root, 'HEAD')
        second = dict(self.event, id='next')
        self.check(json.dumps(self.event)+'\n'+json.dumps(second)+'\n')
        validate(self.root, 'HEAD')
        self.event['summary'] = 'Rewritten'
        self.check()
        with self.assertRaisesRegex(ValueError, 'previous activity'):
            validate(self.root, 'HEAD')

    def test_json(self):
        for file in ROOT.rglob('*.json'):
            if 'node_modules' not in file.parts:
                with self.subTest(file=file):
                    json.loads(file.read_text(encoding='utf8'))

    def test_schema_and_malformed_state(self):
        self.check()
        state = self.root / 'System/state.json'
        for data in ['{', '{"schema_version":1,"schema_version":1}', '{}',
                     json.dumps(dict(self.state, schema_version=2)),
                     json.dumps(dict(self.state, identity={'display_name': 'x' * 81,
                                                         'avatar_asset': None}))]:
            state.write_text(data)
            with self.assertRaises(ValueError):
                validate(self.root)

    def test_unsafe_avatar(self):
        for path in ('World/Assets/../file.png', 'World/Assets/file.svg', 'https://example.org'):
            self.state['identity']['avatar_asset'] = self.world['avatar'] = path
            with self.assertRaises(ValueError):
                self.check()
