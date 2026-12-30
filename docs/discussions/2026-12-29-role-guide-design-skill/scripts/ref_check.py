#!/usr/bin/env python3
import argparse
import os
import re
import shutil
import subprocess
import sys

DESCRIPTION = """Checks that what the role guides name exists in the repository at one commit.

Takes every `backticked` text and every line of a fenced code block from the .md files under the
guides folder (README.md left out):
- a text that looks like a path is looked up as a tracked file or folder;
- inside a command (a text with spaces), a word is looked up when it ends like a file name
  (`tests/test_price.py`, `check.py`) or when it has a / and starts with a top-level folder of the
  repository (`tests/unit`); what follows a :: is cut off first (`tests/test_price.py::test_total`).
  It has to match exactly, since a command is typed from the root. A word that looks like a path
  but starts with anything else (`origin/main`), or holds a : or .., is not looked up and is
  counted at the end;
- any other single word is searched for in the tracked files.

Each path ends in one of these groups:
  found     a tracked file or folder with exactly that path, or a pattern with * that matches one
  guides    a file of the guides folder itself (give --self so that its full path is recognised)
  local     not in the commit, but in the work tree of --repo: an untracked or ignored file, such as
            CLAUDE.local.md. Listed: a lane gets such a file only when agc copies it there, which
            lane_seed_test.py shows.
  ending    no such path, but a tracked path ends with it: a guide may name a file by the end of its
            path. Listed; look at each once.
  agc       not in the repository, but in the agc install: a guide may name agc's own documents and
            scripts. Listed; look at each once.
  MISSING   none of these, or the repository spells the path with other capital letters. For a file
            that a command writes, or one that is left out of the clone on purpose, pass --outside.

A word that is in no tracked file is searched for in the texts agc serves and in its documents, so
that agc's own field names do not show up as unknown; what is left is listed for a look by hand
(names from a library, example values).

Not looked up, and counted at the end: a text with a placeholder (<...>), a variable or an option;
a path whose first segment is a folder that agc or a build makes and that this repository does not
track (the folders are named); and what you pass with --outside, for a file that is left untracked
on purpose.

exit 0  no path is MISSING
exit 1  at least one path is MISSING
exit 2  usage error"""

PATH_SUFFIX = re.compile(r"\.(md|txt|java|kt|kts|xml|yml|yaml|gradle|sh|py|json|toml|properties|lockfile|lock|"
                         r"ts|tsx|js|jsx|mjs|cjs|css|scss|html|go|rs|rb|swift|c|h|cc|cpp|cs|sql|proto|tf|cfg|ini)$")
MADE_FOLDERS = [".current", "qa_reports", "review_reports", "specs", "design", "origin", "integ", "feat",
                "build", "dist", "out", "target", "node_modules"]
PLACEHOLDER = ("<", ">", "…", "=", "$", "\\", "(", ")", "\"", "'", "{", "}")


def code_texts(text):
    found = []
    fenced = False
    for line in text.split("\n"):
        if line.lstrip().startswith("```"):
            fenced = not fenced
            continue
        if fenced:
            plain = line.strip()
            if plain.startswith("$ "):
                plain = plain[2:].strip()
            if plain:
                found.append(plain)
        else:
            found.extend(re.findall(r"`([^`\n]+)`", line))
    return found


def git(repo, *arguments):
    return subprocess.run(["git", "-C", repo] + list(arguments), capture_output=True, text=True)


def exists_exact(root, relative):
    current = root
    for part in relative.split("/"):
        if not part:
            continue
        try:
            if part not in os.listdir(current):
                return False
        except OSError:
            return False
        current = os.path.join(current, part)
    return True


def main():
    parser = argparse.ArgumentParser(description=DESCRIPTION, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folder", help="the folder that holds the role guides")
    parser.add_argument("--repo", required=True, help="the repository the guides are for (a throwaway clone is fine)")
    parser.add_argument("--ref", default="HEAD", help="the commit to look in (default HEAD: put the clone on the lanes' base)")
    parser.add_argument("--self", dest="own", metavar="PATH",
                        help="the path the guides folder will have inside the repository, for example research/role-guides")
    parser.add_argument("--agc", metavar="DIR", help="the agc install directory (default: the agc command on PATH)")
    parser.add_argument("--outside", action="append", default=[], metavar="PATH",
                        help="a path, or the first segment of paths, that is not looked up; repeatable")
    args = parser.parse_args()

    if not os.path.isdir(args.folder):
        print("ref_check: %s is not a folder" % args.folder, file=sys.stderr)
        return 2
    listed = git(args.repo, "ls-tree", "-r", "--name-only", "-z", args.ref)
    if listed.returncode != 0:
        print("ref_check: cannot list %s in %s: %s" % (args.ref, args.repo, listed.stderr.strip()), file=sys.stderr)
        return 2
    tracked = set(name for name in listed.stdout.split("\0") if name)
    folders = set()
    for name in tracked:
        parts = name.split("/")
        for count in range(1, len(parts)):
            folders.add("/".join(parts[:count]))
    top_level = set(name.split("/")[0] for name in tracked)
    spelled = {}
    for name in sorted(tracked | folders):
        spelled.setdefault(name.lower(), name)
    own = args.own.strip("/") if args.own else None
    install = os.path.abspath(args.agc) if args.agc else None
    if install is None and shutil.which("agc"):
        install = os.path.dirname(os.path.dirname(os.path.realpath(shutil.which("agc"))))
    agc_text = ""
    if install:
        for part in ("content", "docs"):
            folder = os.path.join(install, part)
            if not os.path.isdir(folder):
                continue
            for name in sorted(os.listdir(folder)):
                if name.endswith(".md") and name != "backlog.md":
                    with open(os.path.join(folder, name), encoding="utf-8", errors="replace") as handle:
                        agc_text += handle.read() + "\n"

    tokens = {}
    own_files = set()
    for base, sub, files in os.walk(args.folder):
        sub[:] = sorted(name for name in sub if not name.startswith(".") and name != "__pycache__")
        for name in sorted(files):
            own_files.add(os.path.relpath(os.path.join(base, name), args.folder).replace(os.sep, "/"))
            if not name.endswith(".md") or name == "README.md":
                continue
            shown = os.path.relpath(os.path.join(base, name), args.folder)
            with open(os.path.join(base, name), encoding="utf-8") as handle:
                for token in code_texts(handle.read()):
                    tokens.setdefault(token, set()).add(shown)
    own_names = set(os.path.basename(name) for name in own_files)

    skipped_made = {}
    skipped_other = 0
    skipped_words = 0

    def left_out(path):
        clean = path.strip("/")
        first = clean.split("/")[0]
        if clean in args.outside or first in args.outside:
            return "asked"
        if first in MADE_FOLDERS and first not in top_level:
            return first
        return None

    def classify(path, exact_only, guide_folders):
        clean = path.strip("/")
        if clean.startswith("./"):
            clean = clean[2:]
        if clean in tracked or clean in folders:
            return ("found", "")
        if own and (clean == own or clean.startswith(own + "/")):
            rest = clean[len(own):].strip("/")
            return ("guides", "") if rest == "" or rest in own_files or any(name.startswith(rest + "/") for name in own_files) \
                else ("MISSING", "not in the guides folder")
        if "*" in clean:
            pattern = re.compile("^" + re.escape(clean).replace(r"\*", ".*") + "$")
            if any(pattern.match(name) for name in tracked) or any(pattern.match(name) for name in folders):
                return ("found", "")
            if not exact_only and any(pattern.match(os.path.basename(name)) for name in tracked):
                return ("ending", "a file name matches the pattern")
            return ("MISSING", "")
        if exists_exact(args.repo, clean):
            return ("local", "")
        if not exact_only or "/" not in clean:
            for folder in guide_folders:
                if (folder + "/" + clean if folder else clean) in own_files:
                    return ("guides", "")
            if "/" not in clean and clean in own_names:
                return ("guides", "")
            longer = sorted(name for name in tracked if name.endswith("/" + clean)) \
                or sorted(name for name in folders if name.endswith("/" + clean))
            if longer:
                return ("ending", longer[0] + (" and %d more" % (len(longer) - 1) if len(longer) > 1 else ""))
        if install and exists_exact(install, clean):
            return ("agc", "")
        if clean.lower() in spelled:
            return ("MISSING", "the repository spells it %s" % spelled[clean.lower()])
        return ("MISSING", "")

    def word_found(word):
        return git(args.repo, "grep", "-q", "-F", "-e", word, args.ref, "--").returncode == 0

    results = {"found": [], "guides": [], "local": [], "ending": [], "agc": [], "MISSING": []}
    words_found = 0
    words_agc = 0
    words_missing = []
    command_paths = {}

    for token in sorted(tokens):
        where = ", ".join(sorted(tokens[token]))
        guide_folders = set(os.path.dirname(name).replace(os.sep, "/") for name in tokens[token])
        if " " in token:
            for word in token.split():
                clean = word.strip("'\"").rstrip(",;").split("::")[0]
                if clean.startswith("./"):
                    clean = clean[2:]
                if not clean or clean.startswith(("-", "/", "~", "http:", "https:")) \
                        or any(mark in clean for mark in PLACEHOLDER + ("*",)):
                    continue
                if ".." in clean or ":" in clean:
                    if "/" in clean or PATH_SUFFIX.search(clean.split(":")[-1]):
                        skipped_words += 1
                    continue
                if PATH_SUFFIX.search(clean):
                    command_paths.setdefault(clean, set()).update(tokens[token])
                elif "/" in clean:
                    first = clean.split("/")[0]
                    if first in top_level or (own and first == own.split("/")[0]):
                        command_paths.setdefault(clean, set()).update(tokens[token])
                    else:
                        skipped_words += 1
            skipped_other += 1
            continue
        if any(mark in token for mark in PLACEHOLDER) or token.startswith(("-", "#", "_", "http:", "https:", "~")):
            skipped_other += 1
            continue
        if "/" in token or PATH_SUFFIX.search(token):
            reason = left_out(token)
            if reason:
                skipped_made[reason] = skipped_made.get(reason, 0) + 1
                continue
            group, detail = classify(token, False, guide_folders)
            results[group].append((token, detail, where))
        elif len(token) >= 3 and re.search(r"[A-Za-z]", token):
            plain = token.strip("*")
            if word_found(plain):
                words_found += 1
                continue
            parts = [part for part in plain.split(".") if len(part) >= 3]
            if len(parts) > 1 and all(word_found(part) for part in parts):
                words_found += 1
            elif plain in agc_text:
                words_agc += 1
            else:
                words_missing.append((token, where))
        else:
            skipped_other += 1

    for clean in sorted(command_paths):
        if clean in tokens:
            continue
        reason = left_out(clean)
        if reason:
            skipped_made[reason] = skipped_made.get(reason, 0) + 1
            continue
        group, detail = classify(clean, True, set())
        results[group].append((clean, "in a command" + ("; " + detail if detail else ""), ", ".join(sorted(command_paths[clean]))))

    total = sum(len(items) for items in results.values())
    print("paths: %d looked up at %s: %d found, %d guides, %d local, %d ending, %d agc, %d MISSING" % (
        total, args.ref, len(results["found"]), len(results["guides"]), len(results["local"]), len(results["ending"]),
        len(results["agc"]), len(results["MISSING"])))
    for group in ("MISSING", "local", "ending", "agc"):
        for token, detail, where in results[group]:
            print("  %-8s %s%s  (named in %s)" % (group, token, "  [" + detail + "]" if detail else "", where))
    print("words: %d looked up: %d found, %d only in agc's own texts, %d not found (look at each once)" % (
        words_found + words_agc + len(words_missing), words_found, words_agc, len(words_missing)))
    for token, where in words_missing:
        print("  not found  %s  (named in %s)" % (token, where))
    made = ", ".join("%d under %s" % (count, name) for name, count in sorted(skipped_made.items()) if name != "asked")
    asked = skipped_made.get("asked", 0)
    print("not looked up: %d texts with spaces, a placeholder, a variable or an option%s%s%s" % (
        skipped_other,
        "; %d words in commands that look like a path and start with no top-level folder or hold a : or .."
        % skipped_words if skipped_words else "",
        "; paths under folders this repository does not track: " + made if made else "",
        "; %d named with --outside" % asked if asked else ""))
    return 1 if results["MISSING"] else 0


if __name__ == "__main__":
    sys.exit(main())
