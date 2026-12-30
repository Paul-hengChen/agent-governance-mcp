#!/usr/bin/env python3
import argparse
import fnmatch
import os
import re
import sys

DESCRIPTION = """Scans a folder of agc role guides for things that a guide must not hold, or that agc treats in a
way the author may not expect.

In every file of the folder: a name that agc's constitution forbids every role to read (.env*,
*secret*).
In every text file of the folder, check scripts included:
  a word given with --deny (a codename, a user name, an internal host), an absolute path under a
  home folder, an e-mail address, a tracker or work-item number, a shell rm whose target is a
  variable.
In the markdown files that a role reads (every .md except README.md), in each `code span` and each
line of a fenced block of commands (a fence with no language, or sh, bash, zsh, shell, console):
  a git operation that agc's constitution forbids for every role, wherever it stands, also inside
  quotes or a subshell; git that is not a command on its own (in a chain, a pipe, a subshell, or
  behind another word such as a NAME=value prefix or sudo), which a lane session refuses.
In the same files: the text tw_update_state( ; a forbidden git operation named in prose; a table
row whose number of | differs from the row above.
In each SKILL.md: the front matter (the keys of the Agent Skills format, name equal to the folder
name, lengths), and keys that agc does not read.

A FINDING is something to fix. A note is something to look at once: a link (is it public?), a git
command that changes the repository and is not one of the few a role may run (who is meant to run
it?), git inside a quoted argument of another command (a search for the word, or a command to
run?), git -C, a number that may be a tracker id or a colour.

The scan reads patterns, not meaning: a clean result does not show that the guides hold nothing
private. Give every private name you know with --deny.

exit 0  no finding
exit 1  at least one finding
exit 2  usage error"""

ALLOWED_KEYS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
HOST_KEYS = {"allowed-tools", "hooks", "model"}
NAME = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
HOME_PATH = re.compile(r"(/Users/[A-Za-z0-9._-]+/|/home/[A-Za-z0-9._-]+/|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+)")
TRACKER = re.compile(r"(\bAB#\d+|(?<![A-Za-z0-9&/])#\d{4,}\b)")
URL = re.compile(r"https?://[^\s)>`\"']+")
EMAIL = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
CODE_SPAN = re.compile(r"`([^`\n]+)`")
GIT_WORD = re.compile(r"(?<![\w./-])git[ \t]+(?=[\w-])")
STOPS = ";|&)`"
NO_ROLE_READS = [".env*", "*secret*"]
SHELL_FENCES = ("", "sh", "bash", "zsh", "shell", "console", "shell-session", "shellsession")
SHELL_RM = re.compile(r"\brm(dir)?\s+(-[A-Za-z]+\s+)*[\"']?\$")
PROSE_FORBIDDEN = [
    (re.compile(r"--amend\b"), "git commit --amend"),
    (re.compile(r"\breset\s+--hard\b"), "git reset"),
    (re.compile(r"--force-with-lease\b|\bpush\s+(--force|-f)\b|\bforce[- ]push"), "a forced push"),
    (re.compile(r"\bgit\s+rebase\b"), "git rebase"),
    (re.compile(r"\bgit\s+clean\b"), "git clean"),
]
READ_ONLY = {"status", "diff", "log", "show", "fetch", "ls-files", "ls-tree", "rev-parse", "merge-base", "check-ignore",
             "cat-file", "grep", "blame", "describe", "rev-list", "shortlog", "archive", "version", "--version",
             "diff-tree", "name-rev", "show-ref", "for-each-ref", "help"}


def git_occurrences(span):
    quote_at = []
    quote = ""
    for char in span:
        quote_at.append(quote)
        if quote:
            if char == quote:
                quote = ""
        elif char in "\"'":
            quote = char
    found = []
    covered = -1
    substituted = "$(" in span or "`" in span
    for match in GIT_WORD.finditer(span):
        start = match.start()
        inside = quote_at[start]
        if inside and start < covered:
            continue
        end = len(span)
        quote = ""
        for index in range(start, len(span)):
            char = span[index]
            if inside:
                if char == inside or char in STOPS:
                    end = index
                    break
            elif quote:
                if char == quote:
                    quote = ""
            elif char in "\"'":
                quote = char
            elif char in STOPS:
                end = index
                break
        if not inside:
            covered = end
        alone = not inside and not substituted and not span[:start].strip() and not span[end:].strip()
        found.append((span[start:end].strip(), alone, bool(inside) and not substituted))
    return found


def git_words(span):
    parts = span.split()
    if len(parts) < 2 or parts[0] != "git":
        return None
    rest = parts[1:]
    index = 0
    while index < len(rest):
        word = rest[index]
        if word in ("-C", "-c", "--git-dir", "--work-tree") and index + 1 < len(rest):
            index += 2
        elif word.startswith(("--git-dir=", "--work-tree=", "--no-pager", "-P")):
            index += 1
        else:
            break
    return rest[index:]


def judge_git(span):
    words = git_words(span)
    if not words:
        return None, None
    sub, rest = words[0], words[1:]
    has = lambda *names: any(word in names or any(word.startswith(name + "=") for name in names) for word in rest)
    short = lambda letter: any(re.match(r"^-[A-Za-z]+$", word) and letter in word for word in rest)
    if sub == "reset":
        return "git reset", None
    if sub == "rebase" or (sub == "pull" and has("--rebase", "-r")):
        return "git rebase", None
    if sub == "clean":
        return "git clean", None
    if sub == "push" and (has("--force", "--force-with-lease", "--force-if-includes", "--mirror") or short("f")
                          or any(word.startswith("+") for word in rest)):
        return "a forced push", None
    if sub == "push" and (has("--delete") or short("d") or any(word.startswith(":") for word in rest)):
        return "a push that deletes a branch on the remote", None
    if sub in ("checkout", "switch") and (has("--force", "--discard-changes") or short("f")):
        return "a forced checkout", None
    if sub == "checkout" and "--" in rest and rest.index("--") < len(rest) - 1:
        return "git checkout -- <file>", None
    if sub == "stash" and rest and rest[0] in ("drop", "clear"):
        return "git stash drop or clear", None
    if sub == "branch" and (has("-D") or short("D")):
        return "git branch -D", None
    if sub == "commit" and has("--amend"):
        return "git commit --amend", None
    if sub == "worktree" and rest and rest[0] == "remove" and (has("--force") or short("f")):
        return "a forced worktree removal", None
    if sub in READ_ONLY or sub in ("add", "commit", "push", "stash"):
        return None, None
    if sub == "pull" and has("--ff-only"):
        return None, None
    if sub == "branch" and (not rest or all(word.startswith("-") and word not in ("-d", "-m", "-M", "-c", "-C", "-f") for word in rest)):
        return None, None
    if sub == "worktree" and rest and rest[0] == "list":
        return None, None
    if sub == "remote" and (not rest or rest[0] in ("-v", "show", "get-url")):
        return None, None
    if sub == "config" and has("--get", "--list", "-l", "--get-all"):
        return None, None
    if sub == "tag" and (not rest or rest[0] in ("-l", "--list")):
        return None, None
    if sub == "merge":
        return None, "only the integrator merges, and the sr-engineer once in a ticket that names the merge"
    return None, "not one of the git operations the constitution sanctions for a role (add, commit, fast-forward push, stash)"


def split_front_matter(text):
    lines = text.split("\n")
    if not lines or lines[0].strip() != "---":
        return None, lines, 0
    for index in range(1, len(lines)):
        if lines[index].strip() == "---":
            return lines[1:index], lines[index + 1:], index + 1
    return None, lines, 0


def parse_front_matter(lines):
    top = {}
    nested = {}
    current = None
    for line in lines:
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        match = re.match(r"^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$", line)
        if match:
            current = match.group(1)
            top[current] = match.group(2).strip()
            nested[current] = {}
            continue
        inner = re.match(r"^\s+([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$", line)
        if current is not None and inner:
            nested[current][inner.group(1)] = inner.group(2).strip().strip("\"'")
        elif current is not None:
            top[current] = (top[current] + " " + line.strip()).strip()
    for key, value in list(top.items()):
        if value in (">", "|", ">-", "|-"):
            top[key] = ""
        top[key] = top[key].strip().strip("\"'")
    return top, nested


def main():
    parser = argparse.ArgumentParser(description=DESCRIPTION, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folder", help="the folder that holds the role guide folders")
    parser.add_argument("--deny", action="append", default=[], metavar="WORD",
                        help="a word that must not appear; case is ignored; repeatable")
    parser.add_argument("--deny-file", metavar="FILE", help="a file with one such word per line")
    args = parser.parse_args()

    if not os.path.isdir(args.folder):
        print("scan_guides: %s is not a folder" % args.folder, file=sys.stderr)
        return 2
    deny = [word for word in args.deny if word.strip()]
    if args.deny_file:
        try:
            with open(args.deny_file, encoding="utf-8") as handle:
                deny += [line.strip() for line in handle if line.strip() and not line.startswith("#")]
        except OSError as error:
            print("scan_guides: cannot read %s: %s" % (args.deny_file, error), file=sys.stderr)
            return 2

    findings = []
    notes = []
    scanned = 0
    markdown = 0
    unread = []
    for base, folders, files in os.walk(args.folder):
        folders[:] = sorted(name for name in folders if not name.startswith(".") and name != "__pycache__")
        for name in sorted(files):
            if name == ".DS_Store" or name.endswith(".pyc"):
                continue
            path = os.path.join(base, name)
            shown = os.path.relpath(path, args.folder)
            if any(fnmatch.fnmatch(part.lower(), pattern) for part in shown.split(os.sep) for pattern in NO_ROLE_READS):
                findings.append("%s: agc's constitution forbids every role to read a file with such a name "
                                "(.env*, *secret*); give it another name" % shown)
            try:
                if os.path.getsize(path) > 1024 * 1024:
                    unread.append(shown)
                    continue
                with open(path, encoding="utf-8") as handle:
                    text = handle.read()
            except (OSError, UnicodeDecodeError):
                unread.append(shown)
                continue
            scanned += 1
            is_markdown = name.endswith(".md")
            for_roles = is_markdown and name != "README.md"
            if is_markdown:
                markdown += 1
            body_lines = text.split("\n")
            offset = 0

            if name == "SKILL.md":
                front, body_lines, offset = split_front_matter(text)
                if front is None:
                    findings.append("%s:1: no front matter between two --- lines" % shown)
                    body_lines = text.split("\n")
                else:
                    top, nested = parse_front_matter(front)
                    for key in top:
                        if key == "recommended_model":
                            findings.append("%s: top-level recommended_model is not read by agc; "
                                            "use metadata.recommended_model or drop it" % shown)
                        elif key not in ALLOWED_KEYS:
                            findings.append("%s: front matter key %s is not an Agent Skills key" % (shown, key))
                        if key in HOST_KEYS:
                            notes.append("%s: %s takes no effect when agc pastes the guide into the prompt" % (shown, key))
                    folder_name = os.path.basename(os.path.dirname(os.path.abspath(path)))
                    skill_name = top.get("name", "")
                    if not skill_name:
                        findings.append("%s: no name" % shown)
                    else:
                        if not NAME.match(skill_name) or len(skill_name) > 64:
                            findings.append("%s: name %s is not lowercase letters, digits and single hyphens "
                                            "(at most 64)" % (shown, skill_name))
                        if skill_name != folder_name:
                            findings.append("%s: name %s is not the folder name %s" % (shown, skill_name, folder_name))
                    description = top.get("description", "")
                    if not description:
                        findings.append("%s: no description" % shown)
                    elif len(description) > 1024:
                        findings.append("%s: description is %d characters (at most 1024)" % (shown, len(description)))
                    if len(top.get("compatibility", "")) > 500:
                        findings.append("%s: compatibility is longer than 500 characters" % shown)
                    if nested.get("metadata", {}).get("recommended_model"):
                        notes.append("%s: metadata.recommended_model sets this role's model hint for every run" % shown)
                    if len(body_lines) > 500:
                        findings.append("%s: the body has %d lines (keep it under 500; move detail to references/)"
                                        % (shown, len(body_lines)))

            columns = None
            in_fence = False
            commands_fence = False
            for index, line in enumerate(body_lines, 1 + offset):
                where = "%s:%d" % (shown, index)
                lowered = line.lower()
                for word in deny:
                    if word.lower() in lowered:
                        findings.append("%s: holds the denied word %s" % (where, word))
                if HOME_PATH.search(line):
                    findings.append("%s: an absolute path under a home folder" % where)
                for address in EMAIL.findall(line):
                    if not address.lower().endswith(("@example.com", "@example.org")):
                        findings.append("%s: an e-mail address" % where)
                for number in TRACKER.findall(line):
                    digits = number.split("#")[1]
                    if number.startswith("#") and len(digits) in (6, 8):
                        notes.append("%s: %s is a tracker number or a colour value" % (where, number))
                    else:
                        findings.append("%s: %s looks like a tracker or work-item number" % (where, number))
                if SHELL_RM.search(line):
                    findings.append("%s: a shell rm whose target is a variable; some hosts stop for a person on it. "
                                    "Remove through the language's file API or agc trial" % where)
                for url in URL.findall(line):
                    notes.append("%s: link %s (confirm that it is public)" % (where, url))
                if not is_markdown:
                    continue

                fence = line.lstrip().startswith("```")
                if fence:
                    in_fence = not in_fence
                    commands_fence = in_fence and line.strip()[3:].strip().lower() in SHELL_FENCES
                if for_roles:
                    if "tw_update_state(" in line:
                        findings.append("%s: tw_update_state( makes agc warn that the guide looks like a whole role SOP; "
                                        "state writes belong to the core" % where)
                    spans = CODE_SPAN.findall(line)
                    if in_fence and commands_fence and not fence and not line.strip().startswith("#"):
                        spans = [line.strip().lstrip("$ ").strip()]
                    for span in spans:
                        commands = git_occurrences(span)
                        if any(not alone and not quoted for command, alone, quoted in commands):
                            findings.append("%s: git inside a larger command (%s); a lane session refuses git in a "
                                            "chain, a pipe, a subshell or behind another word: give each git command "
                                            "on its own" % (where, span[:60]))
                        elif any(quoted for command, alone, quoted in commands):
                            notes.append("%s: git inside a quoted argument (%s); if that is a command to run, a lane "
                                         "session may refuse it: give it on its own" % (where, span[:60]))
                        for command, alone, quoted in commands:
                            if re.match(r"git\s+(-c\s+\S+\s+)*-C\s", command):
                                notes.append("%s: `%s` uses git -C; a lane session refuses git -C into the primary "
                                             "checkout: say where to run the command instead" % (where, command[:60]))
                            forbidden, doubt = judge_git(command)
                            if forbidden:
                                findings.append("%s: `%s` is %s, which agc's constitution does not allow a role; "
                                                "say what to do instead" % (where, command[:60], forbidden))
                            elif doubt:
                                notes.append("%s: `%s` changes the repository: %s; check who is meant to run it"
                                             % (where, command[:60], doubt))
                    prose = CODE_SPAN.sub(" ", line) if not (in_fence and commands_fence) else ""
                    for pattern, label in PROSE_FORBIDDEN:
                        if pattern.search(prose):
                            findings.append("%s: names %s, which agc's constitution forbids for every role; "
                                            "say what to do instead" % (where, label))
                if line.lstrip().startswith("|") and not in_fence:
                    cells = line.strip().count("|")
                    if columns is not None and cells != columns:
                        findings.append("%s: this table row has a different number of | than the row above "
                                        "(a | inside a cell?)" % where)
                    columns = cells
                else:
                    columns = None

    for note in notes:
        print("note     " + note)
    for finding in findings:
        print("FINDING  " + finding)
    for name in unread:
        print("unread   %s (not text, or larger than 1 MB)" % name)
    print("%d files scanned (%d markdown), %d findings, %d notes" % (scanned, markdown, len(findings), len(notes)))
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
