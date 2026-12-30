import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parents[1] / "bin"))
import ci_plan
import gate

CHECKS = ["cs", "phpstan", "deptrac", "audit", "crap", "lint-js", "test-js"]
PHP = ["cs", "phpstan", "deptrac", "crap"]
JS = ["lint-js", "test-js"]
MUTATION = ["mutation-changed"]
ORDER = "src/Sales/Domain/Order.php"


class GateTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)

    def names(self, *changed):
        return [name for name, _, _ in gate.steps(list(changed), CHECKS, MUTATION, {}, "main")]

    def test_a_change_runs_what_its_pull_request_runs(self):
        self.assertCountEqual(["rules"], self.names("docs/a.md", "tests/test_gate.py"))
        self.assertCountEqual(["rules", *PHP, "e2e", gate.MUTANTS], self.names(ORDER))
        self.assertCountEqual(["rules", *PHP], self.names("tests/Unit/Sales/Domain/OrderTest.php"))
        self.assertCountEqual(["rules", *JS, "e2e"], self.names("assets/vue/a.vue"))
        self.assertCountEqual(["rules", "e2e"], self.names("e2e/tests/a.spec.js"))
        self.assertCountEqual(["rules", *PHP, *JS, "audit-php", "audit-js", "e2e"], self.names("a-new-file"))

    def test_a_unit_test_of_the_front_does_not_start_the_browser(self):
        self.assertCountEqual(["rules", *JS], self.names("assets/vue/a.test.js"))
        self.assertIn("e2e", self.names("assets/vue/a.test.js", "assets/vue/a.js"))

    def test_the_mutants_wait_for_the_coverage_of_phpunit(self):
        self.assertEqual((gate.MUTANTS, ["make", "mutation-changed", "COVERED=1", "MUTATION_BASE=main"], ("crap",)), gate.steps([ORDER], CHECKS, MUTATION, {}, "main")[-1])

    def test_mutants_left_to_judge_run_phpunit_again_for_its_coverage(self):
        planned = gate.steps([ORDER], CHECKS, MUTATION, {}, "main")
        prints = {name: "1" for name, _, _ in planned}
        self.assertEqual(["crap", gate.MUTANTS], [step[0] for step in gate.left_to_run(planned, prints, {**prints, gate.MUTANTS: "0"})])

    def left(self, before, now):
        planned = gate.steps([ORDER, "a-new-file"], CHECKS, MUTATION, {}, "main")
        prints = lambda files: gate.fingerprints(planned, files, {}, lambda name: [])
        return [name for name, _, _ in gate.left_to_run(planned, prints(now), prints(before))]

    def test_only_the_steps_that_read_what_changed_since_they_passed_run_again(self):
        before = {ORDER: "1", "assets/vue/a.js": "1", "docs/a.md": "1"}
        for path, again in {
            "docs/a.md": ["rules"],
            "assets/vue/a.js": ["rules", *JS, "e2e"],
            "assets/vue/a.test.js": ["rules", *JS],
            "e2e/tests/a.spec.js": ["rules", "e2e"],
            "tests/Unit/Sales/Domain/OrderTest.php": ["rules", *PHP, gate.MUTANTS],
            ORDER: ["rules", *PHP, "e2e", gate.MUTANTS],
            "rules.json": ["rules", "audit-php", "audit-js", *PHP, *JS, "e2e", gate.MUTANTS],
        }.items():
            self.assertCountEqual(again, self.left(before, {**before, path: "2"}), path)
        self.assertEqual([], self.left(before, before))

    def test_a_file_only_one_check_of_this_app_reads_counts_for_it(self):
        planned = gate.steps([ORDER, "a-new-file"], CHECKS, MUTATION, {}, "main")
        prints = lambda digest: gate.fingerprints(planned, {"assets/vue/i18n/en.json": digest}, {"crap": ["assets/vue/i18n/*"]}, lambda name: [])
        self.assertNotEqual(prints("1")["crap"], prints("2")["crap"])
        self.assertEqual(prints("1")["phpstan"], prints("2")["phpstan"])

    def test_a_step_waits_for_those_it_needs_and_a_failure_does_not_hide_the_others(self):
        ran = []
        planned = [("a", ["a"], ()), ("b", ["b"], ("a",)), ("c", ["c"], ())]
        with contextlib.redirect_stdout(io.StringIO()):
            results = gate.run_all(planned, lambda step: ran.append(step[0]) or step[0] != "a")
        self.assertEqual({"a": False, "b": None, "c": True}, results)
        self.assertCountEqual(["a", "c"], ran)

    def test_a_gate_records_what_passed_on_a_checkout_nobody_edited(self):
        def run(results, edited=False):
            planned = [("rules", ["r"], ()), ("crap", ["c"], ())]
            ran = []
            trees = iter([{"a": "1"}, {"a": "2" if edited else "1"}])
            with mock.patch.multiple(
                gate, PASSED=self.root / "check/passed.json", steps=lambda *_: planned, changed_files=lambda _: [],
                surroundings=lambda _: lambda name: [], contents=lambda: next(trees), prepare=lambda: ran.append("stack") or True,
                run_all=lambda left: ran.extend(s[0] for s in left) or {s[0]: results[s[0]] for s in left},
            ), mock.patch.object(ci_plan, "make_variable", lambda _: []), contextlib.redirect_stdout(io.StringIO()):
                return gate.main("base"), ran

        passing = {"rules": True, "crap": True}
        self.assertEqual((0, ["stack", "rules", "crap"]), run(passing, edited=True))
        self.assertEqual((1, ["stack", "rules", "crap"]), run({"rules": True, "crap": False}))
        self.assertEqual((0, ["stack", "crap"]), run(passing))
        self.assertEqual((0, []), run(passing))


if __name__ == "__main__":
    unittest.main()
