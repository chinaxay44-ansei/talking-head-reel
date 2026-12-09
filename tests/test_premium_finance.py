import copy
import importlib.util
import json
import shutil
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('premium_finance', ROOT / 'scripts' / 'premium_finance.py')
pf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pf)
FONT = ROOT / 'assets' / 'starter' / 'public' / 'assets' / 'fonts' / 'Alexandria-Variable.ttf'


def base_project():
    cap = [{'text': 'Your salary is high', 'startMs': 0, 'endMs': 1500, 'timestampMs': None, 'confidence': None}]
    font = {'family': 'F', 'src': 'assets/fonts/a.ttf'}
    return {
        'schemaVersion': 1, 'style': 'premium-finance', 'status': 'draft', 'durationSeconds': 4, 'fps': 30,
        'width': 1080, 'height': 1920, 'sourceLocale': 'en', 'latin': font,
        'speaker': {'src': 'assets/input/talk.mp4', 'sourceWidth': 1080, 'sourceHeight': 1920, 'faceX': .5, 'faceY': .4},
        'locales': {'en': {'direction': 'ltr', 'display': font, 'body': font, 'captions': cap, 'outputName': 'pf-en'},
                    'fr': {'direction': 'ltr', 'display': font, 'body': font, 'captions': cap, 'outputName': 'pf-fr'}},
        'scenes': [
            {'id': 'hook', 'start': 0, 'end': 1.5, 'kind': 'hook', 'presenter': 'full',
             'title': {'en': 'Salary trap', 'fr': 'Piège du salaire'}, 'kicker': 'THE SALARY TRAP'},
            {'id': 'chart', 'start': 1.5, 'end': 4, 'kind': 'lineChart', 'presenter': 'circle',
             'title': {'en': 'Lifestyle creep', 'fr': 'Inflation du train de vie'},
             'series': [{'label': {'en': 'Income', 'fr': 'Revenu'}, 'values': [0.1, 0.5], 'kind': 'area', 'color': 'blue', 'at': 0}],
             }],
        'sounds': [],
        'cover': {'title': {'en': 'Salary', 'fr': 'Salaire'}, 'kicker': 'SALARY', 'frameSeconds': 1},
    }


class PremiumFinanceAuditTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        (self.tmp / 'public/assets/fonts').mkdir(parents=True)
        (self.tmp / 'public/assets/input').mkdir(parents=True)
        shutil.copy2(FONT, self.tmp / 'public/assets/fonts/a.ttf')
        (self.tmp / 'public/assets/input/talk.mp4').write_bytes(b'0')

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def run_audit(self, project):
        (self.tmp / 'project.json').write_text(json.dumps(project, ensure_ascii=False), encoding='utf-8')
        return pf.audit(self.tmp)

    def test_valid_project_passes(self):
        result = self.run_audit(base_project())
        self.assertEqual(result['errors'], [])

    def test_missing_translation_and_todo_are_errors(self):
        p = base_project()
        del p['scenes'][0]['title']['fr']
        p['cover']['title']['en'] = 'TODO'
        errors = ' '.join(self.run_audit(p)['errors'])
        self.assertIn('no fr text', errors)
        self.assertIn('TODO', errors)

    def test_chart_note_is_optional(self):
        p = base_project()
        self.assertNotIn('note', p['scenes'][1])
        self.assertEqual(self.run_audit(p)['errors'], [])

    def test_glyph_gap_detected(self):
        p = base_project()
        p['scenes'][0]['title']['fr'] = '高薪的陷阱'
        self.assertTrue(any('lacks glyphs' in e for e in self.run_audit(p)['errors']))

    def test_overlap_and_card_timing(self):
        p = base_project()
        p['scenes'][1]['start'] = 1.0
        p['scenes'][0]['cards'] = [{'title': 'x', 'at': 5}]
        errors = ' '.join(self.run_audit(p)['errors'])
        self.assertIn('overlaps', errors)
        self.assertIn('outside scene', errors)

    def test_missing_media_and_path_escape(self):
        p = base_project()
        p['speaker']['src'] = 'assets/input/none.mp4'
        p['sounds'] = [{'src': '../secret.wav', 'start': 0, 'volume': .2}]
        errors = ' '.join(self.run_audit(p)['errors'])
        self.assertIn('missing media', errors)
        self.assertIn('non-portable', errors)

    def test_localized_enumeration_covers_nested_fields(self):
        p = copy.deepcopy(base_project())
        p['scenes'].append({'id': 'cta', 'start': 4, 'end': 4.5, 'kind': 'cta', 'presenter': 'card',
                            'rows': [{'label': 'A', 'kicker': 'ASSETS', 'at': 0}],
                            'keyword': {'text': 'W', 'label': 'Comment', 'at': 0}})
        roles = {path: role for path, role, _ in pf.localized(p)}
        self.assertEqual(roles['scenes.2(cta).rows.0.kicker'], 'latin')
        self.assertEqual(roles['scenes.2(cta).keyword.text'], 'display')
        self.assertEqual(roles['scenes.1(chart).series.0.label'], 'body')


class PremiumFinanceSfxTest(unittest.TestCase):
    def test_sfx_is_deterministic(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            ra = pf.cmd_sfx(type('A', (), {'out': a})())
            rb = pf.cmd_sfx(type('A', (), {'out': b})())
            self.assertEqual(ra['files'], rb['files'])
            self.assertEqual(set(ra['files']), {'whoosh', 'tick', 'hit', 'shimmer'})


if __name__ == '__main__':
    unittest.main()
