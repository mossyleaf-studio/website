import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / "bin"))
import rules
import rules_local

PAGE = "assets/vue/presentation/admin/pages/APage.vue"
SHARED = "assets/vue/presentation/ui/AThing.vue"
SCRIPT = "assets/vue/application/useThing.ts"
SITE = "assets/vue/presentation/site/pages/APage.vue"
CONFIG = json.loads((ROOT / "rules.json").read_text(encoding="utf-8"))


class BackendRulesTest(unittest.TestCase):
    def test_a_file_outside_a_context_and_a_layer_is_refused(self):
        def scan(path):
            return list(rules_local.PER_FILE["layout"](path, "", {}))

        for path in ("src/Domain/Sales/Order.php", "src/Media/Domain/Picture.php", "src/Sales/Order.php", "src/Sales/Web/Page.php", "src/Other.php"):
            self.assertEqual(1, len(scan(path)), path)
        self.assertEqual([], scan("src/Sales/Domain/Order.php"))
        self.assertEqual([], scan("src/Kernel.php"))

    def test_json_is_decoded_outside_domain_and_application(self):
        def scan(layer):
            return list(rules.PER_FILE["json-decode"]("src/Sales/%s/A.php" % layer, "json_decode($a);", CONFIG))

        self.assertEqual(1, len(scan("Domain")))
        self.assertEqual(1, len(scan("Application")))
        self.assertEqual([], scan("Infrastructure"))
        self.assertEqual([], scan("Presentation"))

    def test_a_long_file_of_src_or_assets_is_refused_and_tests_are_left_out(self):
        def scan(path, lines, limits=None):
            return list(rules_local.PER_REPO["file-size"](str(ROOT), [(path, "x\n" * lines)], {"layout": CONFIG["layout"], "fileLimits": limits or {}}))

        for path, limit in (("src/Sales/Domain/A.php", 300), ("src/Sales/Application/A/AHandler.php", 120), ("assets/A.vue", 250), ("assets/A.test.js", 150)):
            self.assertEqual([], scan(path, limit), path)
            self.assertEqual([path], [problem[0] for problem in scan(path, limit + 1)])
        self.assertEqual([], scan("tests/A.php", 301))

    def test_too_many_parameters_or_public_methods_are_refused(self):
        def params(count):
            text = "function f(%s) {}" % ", ".join("$a%d" % n for n in range(count))
            return list(rules.rule_params(str(ROOT), [("src/Sales/Domain/A.php", text)], {"paramLimits": {}}))

        def public(count):
            text = "".join("public function f%d() {}\n" % n for n in range(count))
            config = {"layout": CONFIG["layout"], "publicMethodLimits": {}}
            return list(rules.rule_public_methods(str(ROOT), [("src/Sales/Application/A.php", text)], config))

        self.assertEqual([], params(7))
        self.assertEqual(1, len(params(8)))
        self.assertEqual([], public(5))
        self.assertEqual(1, len(public(6)))

    def test_a_frozen_entry_above_the_value_or_of_something_gone_is_refused(self):
        path = "src/Sales/Application/A.php"
        text = "public function f($a) {}\n"
        for rule, key, entries in (
            (rules_local.PER_REPO["file-size"], "fileLimits", ({path: 2}, {"src/Gone.php": 2})),
            (rules.rule_params, "paramLimits", ({path + "::f": 2}, {"src/Gone.php::f": 2})),
            (rules.rule_public_methods, "publicMethodLimits", ({path: {"max": 2}}, {"src/Gone.php": {"max": 2}})),
        ):
            for entry in entries:
                problems = list(rule(str(ROOT), [(path, text)], {"layout": CONFIG["layout"], key: entry}))
                self.assertEqual(["rules.json"], [problem[0] for problem in problems], entry)


class DesignRulesTest(unittest.TestCase):
    def hits(self, rule, text, path=PAGE, config=None):
        return list(rules_local.PER_REPO[rule](str(ROOT), [(path, text)], config or {}))

    def restricted(self, text, path=PAGE):
        return self.hits("restricted", text, path, {"restricted": CONFIG["restricted"]})

    def test_each_rule_refuses_its_offence_in_the_admin_and_leaves_the_public_site_alone(self):
        offences = {
            "spacing-scale": "<style>.a { padding: 0.9rem; }</style>",
            "font-size-scale": "<style>.a { font-size: 1.1rem; }</style>",
            "computed-default": '<input :placeholder="other.name">',
            "accent-border": "<style>.a { border-left: 0.25rem solid var(--color-accent); }</style>",
            "data-table": "<template><table /></template>",
            "plain-list": '<li v-for="a in list" />',
            "form-dirty": "<form />",
        }
        for rule, text in offences.items():
            for path in (PAGE, SHARED):
                self.assertEqual(1, len(self.hits(rule, text, path)), (rule, path))
            self.assertEqual([], self.hits(rule, text, SITE), rule)
        self.assertEqual([], self.hits("data-table", "<table />", "assets/vue/presentation/ui/DataTable.vue"))
        self.assertEqual([], self.restricted('<BaseModal variant="drawer" />', SITE))

    def test_a_script_of_the_admin_is_still_held_to_the_form_rule(self):
        self.assertEqual(1, len(self.hits("form-dirty", "<form />", SCRIPT)))

    def test_the_new_folders_keep_the_form_rule_and_the_restricted_rules(self):
        for folder in ("application", "presentation/composables"):
            composable = ("assets/vue/%s/useGuarded.js" % folder, "useFormDirty(() => 1)")
            form = (PAGE, "useGuarded();<form />")
            self.assertEqual([], list(rules_local.PER_REPO["form-dirty"](str(ROOT), [composable, form], {})), folder)
        moved = "assets/vue/presentation/composables/a.js"
        self.assertTrue(any(rules_local.within(moved, entry["paths"]) for entry in CONFIG["restricted"]))
        for entry in CONFIG["restricted"]:
            if "assets/vue/presentation/admin/*" in entry["paths"]:
                self.assertTrue(rules_local.within(moved, entry["paths"]), entry["pattern"])

    def test_the_public_site_refuses_what_old_browsers_paint_badly(self):
        for path in (SITE, "assets/vue/presentation/site/thing.js", "assets/styles/site/a.css"):
            for text in ("mix-blend-mode: multiply", "background-blend-mode: multiply", "backdrop-filter: blur(1px)", ".a:has(b) {}"):
                self.assertEqual(1, len(list(rules.rule_banned([(path, text)], CONFIG))), (path, text))

    def test_what_follows_the_rules_passes(self):
        self.assertEqual([], self.hits("spacing-scale", "<style>.a { padding: 0 var(--space-4) 0.0625rem; }</style>"))
        self.assertEqual([], self.hits("font-size-scale", "<style>.a { font-size: var(--font-size-sm); }</style>"))
        self.assertEqual([], self.hits("computed-default", "<input :placeholder=\"t('admin.example')\">"))
        self.assertEqual([], self.hits("accent-border", "<style>.a--selected { border-color: var(--color-accent); }</style>"))
        self.assertEqual([], self.hits("form-dirty", "useFormDirty(() => name.value);<form />"))

    def test_a_frozen_count_only_goes_down(self):
        text = "<style>.a { gap: 0.9rem; }</style>"
        self.assertEqual([], self.hits("spacing-scale", text, config={"spacingScale": {PAGE: 1}}))
        self.assertEqual("rules.json", self.hits("spacing-scale", text, config={"spacingScale": {PAGE: 2}})[0][0])

    def test_a_reason_nobody_needs_any_more_is_refused(self):
        self.assertEqual("rules.json", self.hits("data-table", "<DataTable />", config={"dataTable": {PAGE: "until #1"}})[0][0])
        entry = {"paths": ["assets/vue/presentation/admin/*"], "pattern": "bad", "reason": "x", "allow": [PAGE], "allowReasons": {PAGE: "x"}}
        self.assertEqual(1, len(self.hits("restricted-exceptions", "good", config={"restricted": [entry]})))
        self.assertEqual([], self.hits("restricted-exceptions", "bad", config={"restricted": [entry]}))

    def test_a_page_header_has_one_primary_action_and_no_icon_only_button(self):
        def scan(body):
            return list(rules_local.PER_FILE["page-header"](PAGE, '<PageHeader :title="a > b">%s</PageHeader>' % body, {}))

        self.assertEqual([], scan('<BaseButton variant="secondary">A</BaseButton><BaseButton>B</BaseButton>'))
        self.assertEqual(1, len(scan("<BaseButton>A</BaseButton><BaseButton>B</BaseButton>")))
        self.assertEqual(1, len(scan('<IconButton label="A" />')))

    def test_the_shared_components_are_used_as_they_are_meant(self):
        for text in (
            '<BaseModal variant="drawer" />',
            '<DataTable dense>',
            '<DataTable :items="orders">',
            "<td>—</td>",
            "<IconButton :icon=\"Pencil\" :label=\"t('admin.edit')\" />",
            '<StatusBadge tone="outline" />',
            "import { DialogRoot } from 'reka-ui';",
            '<input type="date">',
            "<style>.a__row { grid-template-columns: auto 1fr; }</style>",
            "<style>.a { grid-template-columns: 1fr; }</style>",
            "{ value: '__new__' }",
            "<ConfirmButton :label=\"t('admin.refund')\" destructive />",
        ):
            for path in (PAGE, SHARED, SCRIPT):
                self.assertEqual(1, len(self.restricted(text, path)), (text, path))
        self.assertEqual([], self.restricted('<DataTable :items="orders" :error="error"><td></td></DataTable>'))
        self.assertEqual([], self.restricted("<IconButton :label=\"t('admin.edit', { name })\" />"))

    def test_every_script_of_assets_is_typed(self):
        refused = ("<template />", '<script lang="ts">\n</script>', "<script setup>\n</script>", '<script lang="ts">\n</script><script setup>\n</script>')
        accepted = ('<script setup lang="ts">\n</script>', '<script setup lang="ts" generic="Item extends Array<string>">\n</script>', '<script generic="V" lang="ts" setup>\n</script>')
        self.assertEqual(["assets/vue/presentation/ui/a.js"], [hit[0] for hit in self.hits("typed-ui", "", "assets/vue/presentation/ui/a.js")])
        self.assertEqual([], self.hits("typed-ui", "", "assets/vue/presentation/ui/a.ts"))
        self.assertEqual(1, len(self.hits("typed-ui", "", "assets/vue/presentation/admin/a.js")))
        for path in ("assets/vue/presentation/site/a.js", "assets/vue/presentation/auth/a.js", "assets/a.js"):
            self.assertEqual([path], [hit[0] for hit in self.hits("typed-ui", "", path)])
        for text in refused:
            self.assertEqual([SHARED], [hit[0] for hit in self.hits("typed-ui", text, SHARED)], text)
            self.assertEqual([PAGE], [hit[0] for hit in self.hits("typed-ui", text, PAGE)], text)
            for path in (SITE, "assets/vue/presentation/auth/LoginPage.vue"):
                self.assertEqual([path], [hit[0] for hit in self.hits("typed-ui", text, path)], text)
        for text in accepted:
            self.assertEqual([], self.hits("typed-ui", text, SHARED), text)

    def test_every_exception_says_why(self):
        for entry in CONFIG["restricted"]:
            self.assertEqual(set(entry.get("allow", [])), set(entry.get("allowReasons", {})), entry["reason"])


if __name__ == "__main__":
    unittest.main()
