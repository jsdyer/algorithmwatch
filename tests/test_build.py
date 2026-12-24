"""Offline checks for review and publication of federal register examples."""
import json
import unittest
from scripts.build import ROOT, fingerprint, reviewed_pairs


class ComparisonTests(unittest.TestCase):
    def setUp(self):
        self.rows = [
            {'id': 'a', 'description': 'A service', 'personal': 'Yes'},
            {'id': 'b', 'description': 'Another service'},
            {'id': 'c', 'description': 'A third service'},
        ]
        self.pairs = [
            {'slug': label, 'records': [{'id': item['id'], 'reviewed': fingerprint(item)} for item in rows]}
            for label, rows in [('ab', self.rows[:2]), ('bc', self.rows[1:])]
        ]

    def test_changed_or_missing_row_suppresses_only_affected_comparison(self):
        self.assertEqual(reviewed_pairs(self.rows[1:], self.pairs), self.pairs[1:])
        for key in ['name', 'description', 'organization', 'personal', 'notice', 'status', 'statusDate']:
            changed = [dict(self.rows[0], **{key: 'changed'}), *self.rows[1:]]
            self.assertEqual(reviewed_pairs(changed, self.pairs), self.pairs[1:])
        self.rows[0]['assessment'] = {'level': 1}
        self.assertEqual(reviewed_pairs(self.rows[::-1], self.pairs), self.pairs)

    def test_rejects_duplicate_records(self):
        pair = self.pairs[0]
        pair['records'][1] = pair['records'][0]
        with self.assertRaises(ValueError):
            reviewed_pairs(self.rows, [pair])

    def test_config(self):
        pairs = json.loads((ROOT / 'data' / 'comparisons.json').read_text())
        self.assertEqual(len(set(pair['slug'] for pair in pairs)), len(pairs))
        for pair in pairs:
            self.assertTrue(pair['url'].startswith('https://'))
            self.assertEqual(len(pair['records']), 2)
            for row in pair['records']:
                self.assertRegex(row['reviewed'], r'^[a-f0-9]{64}$')


if __name__ == '__main__':
    unittest.main()
