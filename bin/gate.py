#!/usr/bin/env python3
import hashlib
import json
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

import ci_plan

PASSED = Path("var/check/passed.json")
IMAGE = "mossyleaf-studio-dev"
MUTANTS = "mutants"
COMPARES_WITH_BASE = ("rules", MUTANTS)


def git(*args):
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout.splitlines()


def changed_files(base):
    start = git("merge-base", base, "HEAD")[0]
    return sorted({*git("diff", "--name-only", "--no-renames", start), *git("ls-files", "-o", "--exclude-standard")})


def contents():
    files = [path for path in git("ls-files", "-co", "--exclude-standard") if Path(path).is_file()]
    hashes = subprocess.run(["git", "hash-object", "--stdin-paths"], input="\n".join(files), check=True, capture_output=True, text=True)
    return dict(zip(files, hashes.stdout.split()))


def is_unit_test(path):
    return path.startswith("assets/") and ".test." in path


def steps(changed, checks, mutation, extra, base):
    planned = ci_plan.plan(checks, changed, extra, mutation=mutation)
    names = ["rules"] + [job["id"] for job in planned["jobs"].values()]
    served = [path for path in changed if not is_unit_test(path)]
    if not changed or served and ci_plan.plan([], served, extra)["e2e"]:
        names.append("e2e")
    found = [(name, ["make", name], ()) for name in names]
    if planned["mutation"]:
        found.append((MUTANTS, ["make", *mutation, "COVERED=1", "MUTATION_BASE=" + base], ("crap",)))
    return found


def fingerprints(planned, files, extra, around):
    reads = {name: globs + extra.get(name, []) for name, globs in ci_plan.READS.items()}
    known = [glob for globs in reads.values() for glob in globs] + ci_plan.READ_BY_NO_TOOL
    reads.update({"rules": ["*"], MUTANTS: reads["crap"] + ["rules.json"]})
    unknown = {path for path in files if not ci_plan.matches(path, known)}

    def read_by(name):
        return sorted(
            (path, digest) for path, digest in files.items()
            if (path in unknown or name not in reads or ci_plan.matches(path, reads[name])) and not (name == "e2e" and is_unit_test(path))
        )

    return {name: hashlib.sha256(json.dumps([command, read_by(name), around(name)]).encode()).hexdigest() for name, command, _ in planned}


def surroundings(base):
    image = subprocess.run(["docker", "image", "inspect", "-f", "{{.Id}}", IMAGE], capture_output=True, text=True).stdout.strip()
    start = git("merge-base", base, "HEAD")[0]
    return lambda name: [image, date.today().isoformat()] + [start] * (name in COMPARES_WITH_BASE)


def left_to_run(planned, prints, passed):
    left = {name for name, _, _ in planned if passed.get(name) != prints[name]}
    if MUTANTS in left:
        left.add("crap")
    return [step for step in planned if step[0] in left]


def run(step):
    name, command = step
    started = time.monotonic()
    result = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, text=True)
    log = PASSED.with_name(name + ".log")
    log.parent.mkdir(parents=True, exist_ok=True)
    log.write_text(result.stdout)
    passed = result.returncode == 0
    report = "%-10s %s %3ds" % (name, "ok    " if passed else "FAILED", time.monotonic() - started)
    print(report if passed else "%s  (whole output: %s)\n%s" % (report, log, "\n".join(result.stdout.splitlines()[-80:])), flush=True)
    return passed


def prepare():
    return run(("prepare", ["make", "ci-build", "ci-warmup"]))


def run_all(planned, run=run):
    def run_after(needed, step):
        if all([result.result() for result in needed]):
            return run(step)
        print("%-10s not run, a step it needs failed" % step[0], flush=True)
        return None

    results = {}
    with ThreadPoolExecutor(max_workers=len(planned)) as pool:
        for name, command, after in planned:
            results[name] = pool.submit(run_after, [results[needed] for needed in after], (name, command))
    return {name: result.result() for name, result in results.items()}


def main(base):
    extra = json.loads(Path("rules.json").read_text()).get("ci", {})
    changed = changed_files(base)
    planned = steps(changed, ci_plan.make_variable("CHECKS"), ci_plan.make_variable("MUTATION"), extra, base)
    files = contents()
    passed = json.loads(PASSED.read_text()) if PASSED.is_file() else {}
    left = left_to_run(planned, fingerprints(planned, files, extra, surroundings(base)), passed)
    names = [name for name, _, _ in left]
    print("%d files changed since %s" % (len(changed), base), flush=True)
    for name in [name for name, _, _ in planned if name not in names]:
        print("%-10s ok       0s  (passed before on the same files)" % name, flush=True)
    if set(names) - {"rules"} and not prepare():
        print("make gate: FAILED (prepare)")
        return 1
    results = run_all(left) if left else {}
    if contents() == files:
        prints = fingerprints(planned, files, extra, surroundings(base))
        passed.update({name: prints[name] for name, result in results.items() if result})
        PASSED.parent.mkdir(parents=True, exist_ok=True)
        PASSED.write_text(json.dumps(passed))
    failed = [name for name, result in results.items() if result is False]
    print("make gate: " + ("FAILED (%s)" % ", ".join(failed) if failed else "ok"))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
