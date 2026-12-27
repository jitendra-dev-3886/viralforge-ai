import unittest

from app.services.compliance_service import normalize, script_similarity


class ComplianceSimilarityTests(unittest.TestCase):
    def test_normalized_exact_duplicate(self):
        self.assertEqual(script_similarity("A useful story!", "a useful story"), 1.0)

    def test_near_duplicate_scores_higher_than_unrelated_script(self):
        source = "A careful guide explains how plants use sunlight to grow."
        near = "A careful guide explains how plants use sunlight to grow each day."
        unrelated = "The ocean contains deep trenches and many unusual animals."
        self.assertGreater(script_similarity(source, near), script_similarity(source, unrelated))

    def test_normalization_removes_case_and_punctuation(self):
        self.assertEqual(normalize("Hello, WORLD!"), "hello world")


if __name__ == "__main__":
    unittest.main()
