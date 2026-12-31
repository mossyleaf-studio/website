import fnmatch
import json
import os
import re

import rules

ADMIN = ("assets/vue/domain/", "assets/vue/application/", "assets/vue/presentation/composables/", "assets/vue/presentation/admin/", "assets/vue/presentation/ui/", "assets/styles/")
PUBLIC_STYLES = "assets/styles/site/"


def is_admin(path):
    return path.startswith(ADMIN) and not path.startswith(PUBLIC_STYLES)


def line_of(text, offset):
    return text.count("\n", 0, offset) + 1


def within(path, globs):
    return any(fnmatch.fnmatch(path, glob) for glob in globs)


HEADER_ACTIONS = re.compile(r"<PageHeader\b(?:[^>\"']|\"[^\"]*\"|'[^']*')*(?<!/)>(.*?)</PageHeader>", re.S)
HEADER_PRIMARY = re.compile(r"<BaseButton\b(?![^>]*\bvariant=)|<(?:BaseButton|ConfirmButton)\b[^>]*\bvariant=\"primary\"")
HEADER_ICON_ONLY = re.compile(r"<IconButton\b|<ConfirmButton\b[^>]*\s:icon=")


def rule_page_header(path, text, config):
    if not path.startswith("assets/vue/presentation/admin/pages/") or not path.endswith(".vue"):
        return
    found = HEADER_ACTIONS.search(text)
    if not found:
        return
    block, start = found.group(1), found.start(1)
    primaries = list(HEADER_PRIMARY.finditer(block))
    if len(primaries) > 1:
        yield line_of(text, start + primaries[1].start()), "a page header holds one primary action: make the others secondary"
    for icon in HEADER_ICON_ONLY.finditer(block):
        yield line_of(text, start + icon.start()), "no icon-only button in a page header: give it a visible label"


SPACING_DECLARATION = re.compile(r"(?<![\w-])(?:padding|margin|gap|row-gap|column-gap|inset|top|right|bottom|left)(?:-[\w-]+)?\s*:\s*([^;{}]+)")
SPACING_RAW_LENGTH = re.compile(r"(?<![\w.-])-?(?:\d+\.?\d*|\.\d+)(?:rem|px|em|vw|vh|vmin|vmax|vi|vb|svh|dvh|lvh|ch|ex)\b")
SPACING_TOKEN_USE = re.compile(r"var\(\s*--space-\w+\s*\)")
SPACING_TOKEN_DECLARATION = re.compile(r"(--space-\w+)\s*:\s*(-?[\d.]+)rem\b")
SPACING_HAIRLINES = {"0.0625rem", "-0.0625rem", "0.125rem", "-0.125rem"}
SPACING_SCALE = {0.0625, 0.125, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4}


def style_sources(path, text):
    if path.endswith(".css"):
        yield 0, text
    elif path.endswith(".vue"):
        for block in re.finditer(r"<style\b[^>]*>(.*?)</style>", text, re.S):
            yield block.start(1), block.group(1)


def raw_spacings(path, text):
    for offset, css in style_sources(path, text):
        for declaration in SPACING_DECLARATION.finditer(css):
            value = SPACING_TOKEN_USE.sub("", declaration.group(1))
            if any(length not in SPACING_HAIRLINES for length in SPACING_RAW_LENGTH.findall(value)):
                yield line_of(text, offset + declaration.start())


def off_scale_tokens(path, text):
    for offset, css in style_sources(path, text):
        for token in SPACING_TOKEN_DECLARATION.finditer(css):
            if float(token.group(2)) not in SPACING_SCALE:
                yield line_of(text, offset + token.start()), token.group(1)


def ratchet(counted, limits, key, noun, hint):
    for path in sorted(set(counted) | set(limits)):
        lines, limit = counted.get(path, []), limits.get(path, 0)
        if len(lines) > limit:
            yield path, lines[limit], "%d raw %s, the ratchet allows %d: %s" % (len(lines), noun, limit, hint)
        elif len(lines) < limit:
            yield "rules.json", 1, "%s has %d raw %s: lower its %s entry from %d" % (path, len(lines), noun, key, limit)


def rule_spacing_scale(root, files, config):
    counted = {}
    for path, text in files:
        if not is_admin(path):
            continue
        lines = list(raw_spacings(path, text))
        if lines:
            counted[path] = lines
        for number, name in off_scale_tokens(path, text):
            yield path, number, "%s is off the spacing scale (1, 2, 4, 8, 12, 16, 24, 32, 48, 64 px)" % name
    yield from ratchet(counted, config.get("spacingScale", {}), "spacingScale", "spacing values", "use a --space-* token")


FONT_SIZE_DECLARATION = re.compile(r"(?<![\w-])font-size\s*:\s*([^;{}]+)")
FONT_SIZE_TOKEN_USE = re.compile(r"var\(\s*--font-size[\w-]*\s*\)")


def raw_font_sizes(path, text):
    for offset, css in style_sources(path, text):
        for declaration in FONT_SIZE_DECLARATION.finditer(css):
            if SPACING_RAW_LENGTH.search(FONT_SIZE_TOKEN_USE.sub("", declaration.group(1))):
                yield line_of(text, offset + declaration.start())


def rule_font_size_scale(root, files, config):
    counted = {path: lines for path, text in files if is_admin(path) and (lines := list(raw_font_sizes(path, text)))}
    yield from ratchet(counted, config.get("fontSizeScale", {}), "fontSizeScale", "font sizes", "use a --font-size-* token (add a step to tokens.css when none is within 0.05rem)")


def allowed_files(config, key, flagged, why):
    reasons = config.get(key, {})
    for path, number in flagged:
        if path not in reasons:
            yield path, number, why
    flagged_paths = {path for path, _ in flagged}
    for path in reasons:
        if path not in flagged_paths:
            yield "rules.json", 1, "%s no longer needs its %s entry: remove it" % (path, key)


PLACEHOLDER_BINDING = re.compile(r':placeholder="([^"]*)"')
TRANSLATED_EXAMPLE = re.compile(r"(?:[^?]*\? undefined : )?t\(")
FORM_FIELD_TAG = re.compile(r"<FormField\b(?:[^>\"']|\"[^\"]*\"|'[^']*')*>")


def has_aside(template, offset):
    start = template.rfind("<FormField", 0, offset)
    if start < 0 or "</FormField>" in template[start:offset]:
        return False
    tag = FORM_FIELD_TAG.match(template, start)
    return bool(tag) and ":aside=" in tag.group(0)


def unmarked_defaults(path, text):
    for binding in PLACEHOLDER_BINDING.finditer(text):
        if not TRANSLATED_EXAMPLE.match(binding.group(1)) and not has_aside(text, binding.start()):
            yield path, line_of(text, binding.start())


def rule_computed_default(root, files, config):
    flagged = [hit for path, text in files if is_admin(path) and path.endswith(".vue") for hit in unmarked_defaults(path, text)]
    yield from allowed_files(config, "computedDefault", flagged, "a :placeholder bound to a computed value sits in a FormField whose aside says where the value comes from: a grey value alone reads as an empty or an already filled field")


ACCENT_BORDER = re.compile(r"(?<![\w-])border[\w-]*\s*:[^;{}]*--color-accent")
ACCENT_STATE = re.compile(r"(?<![a-z])(?:selected|checked|current|done|ready)(?![a-z])|--on(?![a-z])|\[data-state|\[aria-|:hover|:focus")
SELECTOR_SEPARATOR = re.compile(r",(?![^(]*\))")
CSS_RULE = re.compile(r"([^{}]+)\{([^{}]*)\}")


def decorative_accent_borders(path, text):
    for offset, css in style_sources(path, text):
        for block in CSS_RULE.finditer(css):
            border = ACCENT_BORDER.search(block.group(2))
            if border and not all(ACCENT_STATE.search(selector) for selector in SELECTOR_SEPARATOR.split(block.group(1))):
                yield path, line_of(text, offset + block.start(2) + border.start())


def rule_accent_border(root, files, config):
    flagged = [hit for path, text in files if is_admin(path) for hit in decorative_accent_borders(path, text)]
    yield from allowed_files(config, "accentBorder", flagged, "the accent is kept for actions and state: a border using --color-accent needs a selected, checked, current, done, ready, hover or focus selector (a frame that groups items is --color-subtle, --color-danger only while it holds an error)")


def rule_data_table(root, files, config):
    flagged = [(path, line_of(text, text.index("<table"))) for path, text in files if is_admin(path) and path.endswith(".vue") and path != "assets/vue/presentation/ui/DataTable.vue" and "<table" in text]
    yield from allowed_files(config, "dataTable", flagged, "tables go through presentation/ui/DataTable.vue, which carries the row height, the sticky header, the pagination and the empty cells: no <table> elsewhere")


LIST_ROWS = re.compile(r"<li\b(?:[^>\"']|\"[^\"]*\"|'[^']*')*?\sv-for=")


def rule_plain_list(root, files, config):
    flagged = [(path, line_of(text, row.start())) for path, text in files if is_admin(path) and path.endswith(".vue") and (row := LIST_ROWS.search(text))]
    yield from allowed_files(config, "plainList", flagged, "a list goes through presentation/ui/DataTable.vue, which paginates by itself above 20 rows; a list that has a reason not to (editable lines, navigation, cards, a few fixed entries) says it in rules.json plainList")


COMPOSABLE_FOLDERS = ("assets/vue/application/", "assets/vue/presentation/composables/")


def rule_form_dirty(root, files, config):
    guards = {"useFormDirty"} | {
        os.path.splitext(os.path.basename(path))[0]
        for path, text in files
        if path.startswith(COMPOSABLE_FOLDERS) and ".test." not in path and re.search(r"\buse(?:FormDirty|DirtyReport)\(", text)
    }
    guarded = re.compile(r"\b(?:%s)\s*\(" % "|".join(sorted(guards)))
    flagged = [(path, 1) for path, text in files if is_admin(path) and (path.endswith("Form.vue") or "<form" in text) and not guarded.search(text)]
    yield from allowed_files(config, "formDirty", flagged, "a form reports its unsaved input: call useFormDirty, directly or through a composable that calls it")


def refused_at(entry, text):
    for hit in re.finditer(entry["pattern"], text, re.M):
        yield hit.start()


def rule_restricted(root, files, config):
    for entry in config.get("restricted", []):
        for path, text in files:
            if not within(path, entry["paths"]) or within(path, entry.get("allow", [])):
                continue
            for offset in refused_at(entry, text):
                yield path, line_of(text, offset), "%s: %s" % (entry["pattern"], entry["reason"])


def rule_restricted_exceptions(root, files, config):
    for entry in config.get("restricted", []):
        allow = entry.get("allow", [])
        for exception in allow:
            covered = (text for path, text in files if within(path, [exception]) and within(path, entry["paths"]))
            if not any(next(refused_at(entry, text), None) is not None for text in covered):
                yield "rules.json", 1, "%s no longer needs its exception to %s: remove it" % (exception, entry["pattern"])
        for exception in entry.get("allowReasons", {}):
            if exception not in allow:
                yield "rules.json", 1, "%s has a reason but no exception to %s: remove its allowReasons entry" % (exception, entry["pattern"])


def leaves(value, prefix=""):
    if isinstance(value, dict):
        for name, child in value.items():
            yield from leaves(child, prefix + "." + name if prefix else name)
    elif isinstance(value, str):
        yield prefix, value


DIALOG_BARE_WORDS = {"ok", "oui", "yes", "valider", "confirmer", "confirmer ?", "confirm", "confirm?"}
DIALOG_DOUBTS = ("êtes-vous sûr", "etes-vous sur", "are you sure")


def rule_dialog_wording(root, files, config):
    base = os.path.join(root, "assets/vue/i18n")
    if not os.path.isdir(base):
        return
    for language in sorted(os.listdir(base)):
        folder = os.path.join(base, language)
        for name in sorted(os.listdir(folder) if os.path.isdir(folder) else []):
            if not name.endswith(".json"):
                continue
            with open(os.path.join(folder, name), encoding="utf-8") as handle:
                entries = list(leaves(json.load(handle)))
            for key, value in entries:
                text = value.strip().lower()
                if text in DIALOG_BARE_WORDS or any(doubt in text for doubt in DIALOG_DOUBTS):
                    yield "assets/vue/i18n/%s/%s" % (language, name), 1, "%s.%s reads « %s »: a button names its action (verb + object) and a confirmation states its consequence, never OK/Oui/Valider/Confirmer or « Êtes-vous sûr »" % (name[:-5], key, value)


CONTEXT_LAYER = re.compile(r"src/(?:Identity|Catalogue|Content|Convention|Contact|Sales|Storefront|Shared)/(?:Domain|Application|Infrastructure|Presentation)/")


def rule_layout(path, text, config):
    if not path.startswith("src/") or not path.endswith(".php") or path == "src/Kernel.php":
        return
    if not CONTEXT_LAYER.match(path):
        yield 1, "put it in src/<Context>/<Domain|Application|Infrastructure|Presentation>/, with a context of bin/rules_local.py"


def rule_file_size_outside_tests(root, files, config):
    kept = [(path, text) for path, text in files if not path.startswith("tests/")]
    for problem in rules.rule_file_size(root, kept, config):
        if not problem[0].startswith("tests/"):
            yield problem


SCRIPT_TAG = re.compile(r"""<script\b(?:[^>"']|"[^"]*"|'[^']*')*>""")


def rule_typed_ui(root, files, config):
    for path, text in files:
        if not path.startswith(("assets/vue/presentation/ui/", "assets/vue/presentation/admin/")):
            continue
        tags = SCRIPT_TAG.findall(text) if path.endswith(".vue") else []
        typed = any(re.search(r"""\slang=["']ts["']""", tag) and re.search(r"\ssetup[\s=>]", tag) for tag in tags)
        if path.endswith(".js") or path.endswith(".vue") and not typed:
            yield path, 1, 'write it in TypeScript (a component: <script setup lang="ts">)'


PER_FILE = {"page-header": rule_page_header, "layout": rule_layout}

PER_REPO = {
    "spacing-scale": rule_spacing_scale,
    "font-size-scale": rule_font_size_scale,
    "computed-default": rule_computed_default,
    "accent-border": rule_accent_border,
    "data-table": rule_data_table,
    "plain-list": rule_plain_list,
    "form-dirty": rule_form_dirty,
    "restricted": rule_restricted,
    "restricted-exceptions": rule_restricted_exceptions,
    "dialog-wording": rule_dialog_wording,
    "file-size": rule_file_size_outside_tests,
    "typed-ui": rule_typed_ui,
}
