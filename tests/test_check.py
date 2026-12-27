import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / "bin"))
import check


class CheckTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)

    def write(self, path, content=""):
        (self.root / path).parent.mkdir(parents=True, exist_ok=True)
        (self.root / path).write_text(content)

    def test_the_related_tests_are_the_changed_ones_and_those_of_the_changed_classes(self):
        self.write("tests/Unit/Stock/StockItemTest.php")
        self.write("tests/Functional/Stock/ReceiveTest.php", "<?php\nuse App\\Domain\\Sales\\StockItem;\n")
        self.write("tests/Unit/Stock/StockItemsTest.php", "<?php\nuse App\\Domain\\Sales\\StockItems;\n")
        self.write("tests/Unit/Order/OrderTest.php")
        changed = ["src/Domain/Sales/StockItem.php", "tests/Unit/Order/OrderTest.php", "tests/Support/Json.php", "docs/a.md"]
        self.assertEqual(
            ["tests/Functional/Stock/ReceiveTest.php", "tests/Unit/Order/OrderTest.php", "tests/Unit/Stock/StockItemTest.php"],
            check.related_tests(self.root, changed),
        )

    def test_the_types_and_the_tests_do_not_run_while_a_house_rule_is_broken(self):
        ran = []
        with mock.patch.object(check.gate, "changed_files", return_value=["tests/bootstrap.php"]), mock.patch.object(sys, "argv", ["check.py"]), \
                mock.patch.object(check, "together", lambda steps: ran.extend(name for name, _ in steps) or "rules" not in ran):
            self.assertEqual(1, check.main())
        self.assertEqual(["cs-fix", "rules", "deptrac"], ran)

    def test_the_configuration_keeps_the_strict_options_and_runs_only_the_given_tests(self):
        source = (ROOT / "phpunit.dist.xml").read_text()
        config = check.phpunit_config(source, ["tests/Unit/Order/OrderTest.php", "tests/Functional/Stock"])
        self.assertIn('failOnWarning="true"', config)
        self.assertIn('bootstrap="../../tests/bootstrap.php"', config)
        self.assertIn("<directory>../../src</directory>", config)
        self.assertIn("<file>../../tests/Unit/Order/OrderTest.php</file><directory>../../tests/Functional/Stock</directory>", config)
        self.assertNotIn("<directory>tests/Unit</directory>", config)


if __name__ == "__main__":
    unittest.main()
