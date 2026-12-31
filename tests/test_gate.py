import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / "bin"))
import gate

SETTINGS = json.loads((ROOT / "rules.json").read_text())["gate"]


class GateSettingsTest(unittest.TestCase):
    def test_the_development_image_is_the_one_of_compose(self):
        self.assertIn(SETTINGS["image"], re.findall(r"^\s+image: (\S+)", (ROOT / "compose.yaml").read_text(), re.M))

    def test_a_front_end_change_runs_the_named_specs_only(self):
        self.assertTrue(all((ROOT / spec).is_file() for spec in SETTINGS["frontSpecs"]))
        self.assertEqual(SETTINGS["frontSpecs"], gate.browser_specs(["assets/vue/app.js"], SETTINGS, ROOT))

    def test_the_journeys_exist(self):
        journeys = SETTINGS["journeys"]
        self.assertTrue((ROOT / journeys["command"].split()[0]).is_file())
        self.assertTrue(list(ROOT.glob(journeys["scripts"])))
        self.assertTrue(all(list(ROOT.glob(folder)) for folder in journeys["folders"]))


if __name__ == "__main__":
    unittest.main()
