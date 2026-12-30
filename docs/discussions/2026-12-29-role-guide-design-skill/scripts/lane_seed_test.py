#!/usr/bin/env python3
import argparse
import fnmatch
import json
import os
import posixpath
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time

DESCRIPTION = """Shows whether a new lane gets the role guides and what they need: makes a throwaway clone of the
repository, gives that clone the local files a lane start reads in the repository (the exclude
rules, .current/.config.json and the other files agc copies from .current/, CLAUDE.local.md, the
guide files and, when the config sets knowledge to local, the untracked files under specs/,
design/, research/ and the ticket folder, and docs/backlog.md), starts a lane there with
`agc feature start`, and looks at what the lane holds. agc itself decides what it copies into the
lane, as it would in the repository.

Nothing is written to the repository; the clone cannot push, and it is deleted with its lane at the
end, also when the test fails or is interrupted. A file that git tracks is not copied into the
clone: it reaches a lane through the commit of <base>, or not at all. Not copied either, so the test
cannot speak for them and lists them as `not checked`: a file whose path holds a name that looks
like a credential or a key, a link to a file outside the repository, and anything under
node_modules (agc links that folder into a lane from the primary checkout). A link to a folder is
not copied, because agc does not copy through one: what lies behind it counts as missing. A file or
folder that cannot be read counts as a problem: under specs/, design/, research/ or the ticket
folder, agc gives up its whole copy into the lane when it meets one.

The lane passes when
- its config holds the same roleGuides, laneProtocolAddendum and architectureMap;
- every file of every guide folder, and the addendum, is there with the same content;
- every path that a guide or the addendum names in a `code span`, a fenced code block or a markdown
  link, and that exists in the repository's work tree, is there too (a check script, a document a
  check reads): give --also for a path that no guide names, and --outside for a path that a new
  lane is not meant to hold (a build output, a file that each checkout makes for itself), once the
  guide says how a lane gets it;
- git sees no change in the new lane;
- agc serves each guide from the lane without a warning.

exit 0  all of these hold
exit 1  one of them does not (the output says which)
exit 2  usage error, or the clone or the lane could not be made
exit 129, 130, 143  hung up, interrupted or terminated; what agc had started was stopped and the clone was removed"""

KEYS = ["roleGuides", "laneProtocolAddendum", "architectureMap"]
LANE_COPIES = ["const-*.md", "coord-*.md", "partial-*.md", "skill-*.md", "server-introduction.md", "exemptions.json"]
ALWAYS = [".env*", "*secret*", "*.jks", "*.keystore", "*.pfx", "*.p12", "*.pem", "*.key", "keystore.properties",
          "id_rsa*", "id_ed25519*"]
WORDS = ["*password*", "*passwd*", "*credential*"]
NO_PUSH = "/dev/null/push-is-disabled-in-this-throwaway-clone"
SKIP_MARKS = ("<", ">", "…", "=", "$", "\\", "(", ")", "\"", "{", "}", "*")
SIGNALS = ("SIGINT", "SIGTERM", "SIGHUP")

state = {"scratch": None, "keep": False, "child": None, "starting": False, "pending": None}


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


def run(arguments, cwd=None):
    state["starting"] = True
    try:
        process = subprocess.Popen(arguments, cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                   stderr=subprocess.PIPE, text=True, start_new_session=True)
        state["child"] = process
    finally:
        state["starting"] = False
    if state["pending"] is not None:
        interrupted(state["pending"], None)
    out, err = process.communicate()
    state["child"] = None
    return subprocess.CompletedProcess(arguments, process.returncode, out, err)


def group_gone(child):
    child.poll()
    if not hasattr(os, "killpg"):
        return child.returncode is not None
    try:
        os.killpg(child.pid, 0)
    except OSError:
        return True
    return False


def end_child():
    child = state["child"]
    if child is None:
        return
    for number, patience in ((signal.SIGTERM, 10.0), (getattr(signal, "SIGKILL", signal.SIGTERM), 5.0)):
        if group_gone(child):
            return
        try:
            if hasattr(os, "killpg"):
                os.killpg(child.pid, number)
            else:
                child.send_signal(number)
        except OSError:
            pass
        limit = time.monotonic() + patience
        while time.monotonic() < limit and not group_gone(child):
            time.sleep(0.05)


def discard():
    scratch = state["scratch"]
    if not scratch:
        return
    if state["keep"]:
        print("kept: %s" % scratch)
    else:
        for attempt in range(5):
            shutil.rmtree(scratch, ignore_errors=True)
            if not os.path.lexists(scratch):
                break
            time.sleep(0.2)
        if os.path.lexists(scratch):
            print("lane_seed_test: %s could not be removed completely; remove what is left of it by hand" % scratch,
                  file=sys.stderr)
    state["scratch"] = None


def stop(message):
    print("lane_seed_test: " + message, file=sys.stderr)
    discard()
    sys.exit(2)


def interrupted(number, frame):
    if state["starting"]:
        state["pending"] = number
        return
    for name in SIGNALS:
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), signal.SIG_IGN)
    end_child()
    discard()
    sys.exit(128 + number)


def same_folder(one, other):
    try:
        return os.path.samefile(one, other)
    except OSError:
        return False


def within(parent, child):
    probe = os.path.realpath(child)
    while True:
        if os.path.lexists(probe) and same_folder(probe, parent):
            return True
        above = os.path.dirname(probe)
        if above == probe:
            return False
        probe = above


def knowledge_ticket_dir(value):
    if not isinstance(value, str) or not value.strip():
        return "docs/tickets"
    if value.startswith(("/", "\\", "~")) or re.match(r"[A-Za-z]:", value):
        return "docs/tickets"
    normal = posixpath.normpath(value.replace("\\", "/"))
    return "docs/tickets" if normal == "." or normal.split("/")[0] == ".." else normal


def looks_sensitive(relative):
    parts = [part for part in relative.replace(os.sep, "/").split("/") if part]
    for index, part in enumerate(parts):
        lowered = part.lower()
        if any(fnmatch.fnmatch(lowered, pattern) for pattern in ALWAYS):
            return True
        document = index == len(parts) - 1 and lowered.endswith(".md")
        if not document and any(fnmatch.fnmatch(lowered, pattern) for pattern in WORDS):
            return True
    return False


def files_under(folder):
    found = []
    for base, folders, files in os.walk(folder):
        folders[:] = sorted(name for name in folders if name != "__pycache__")
        for name in sorted(files):
            if name != ".DS_Store" and not name.endswith(".pyc"):
                found.append(os.path.join(base, name))
    return found


def same_bytes(one, other):
    try:
        with open(one, "rb") as first, open(other, "rb") as second:
            return first.read() == second.read()
    except OSError:
        return False


def test(args):
    repo = os.path.realpath(args.repo)
    config_path = os.path.join(repo, ".current", ".config.json")
    if (os.path.islink(os.path.join(repo, ".current")) or os.path.islink(config_path)) and not within(repo, config_path):
        stop(".current/.config.json is reached through a link that leaves the repository. This test follows no such "
             "link, so it cannot run here: tell the person, and check a real lane by hand")
    try:
        with open(config_path, encoding="utf-8") as handle:
            conf = json.load(handle)
    except (OSError, ValueError) as error:
        stop("cannot read %s: %s" % (config_path, error))
    if not isinstance(conf, dict):
        stop("%s does not hold a JSON object" % config_path)
    guides = conf.get("roleGuides") if isinstance(conf.get("roleGuides"), dict) else {}
    guides = {role: path for role, path in guides.items() if isinstance(path, str)}
    if not guides:
        stop("%s names no role guide" % config_path)

    here = os.path.dirname(os.path.abspath(__file__))
    if args.agc:
        agc = ["node", os.path.join(os.path.abspath(args.agc), "bin", "agc-init.mjs")]
        install = ["--agc", os.path.abspath(args.agc)]
    elif shutil.which("agc"):
        agc = ["agc"]
        install = []
    else:
        stop("agc is not on PATH; pass --agc <agc install directory>")

    resolved = run(["git", "-C", repo, "rev-parse", "--verify", "--quiet", args.base + "^{commit}"])
    if resolved.returncode != 0 or args.base.startswith("-"):
        stop("%s does not resolve to a commit in the repository" % args.base)
    base_commit = resolved.stdout.strip()

    guide_folders = set()
    homes = set()
    single_files = set()
    for path in guides.values():
        parts = os.path.normpath(path).replace(os.sep, "/").split("/")
        if os.path.isabs(path) or parts[0] == "..":
            continue
        if parts[-1] == "SKILL.md" and len(parts) >= 2:
            guide_folders.add("/".join(parts[:-1]))
            if len(parts) >= 3:
                homes.add("/".join(parts[:-2]))
        else:
            single_files.add("/".join(parts))
    addendum = conf.get("laneProtocolAddendum")
    if isinstance(addendum, str) and not os.path.isabs(addendum) and not os.path.normpath(addendum).startswith(".."):
        single_files.add(os.path.normpath(addendum).replace(os.sep, "/"))
    also = []
    for path in args.also:
        normal = os.path.normpath(path).replace(os.sep, "/")
        if os.path.isabs(path) or normal == "." or normal.startswith(".."):
            stop("--also %s must be a path relative to the repository root and inside it" % path)
        also.append(normal)

    state["scratch"] = tempfile.mkdtemp(prefix="agc-lane-seed-test-")
    scratch = state["scratch"]
    clone = os.path.join(scratch, os.path.basename(repo))
    cloned = run(["git", "clone", "--quiet", "--no-hardlinks", "--config", "remote.origin.pushurl=" + NO_PUSH, repo, clone])
    if cloned.returncode != 0:
        stop("cannot clone %s: %s" % (repo, cloned.stderr.strip()))
    if run(["git", "-C", clone, "config", "--get", "remote.origin.pushurl"]).stdout.strip() != NO_PUSH:
        stop("cannot take the push address away from the test clone")
    if run(["git", "-C", clone, "cat-file", "-e", base_commit + "^{commit}"]).returncode != 0:
        run(["git", "-C", clone, "fetch", "--quiet", "origin", "+refs/*:refs/seedtest/*"])
    if run(["git", "-C", clone, "cat-file", "-e", base_commit + "^{commit}"]).returncode != 0:
        stop("the clone does not hold the commit of %s" % args.base)

    common = run(["git", "-C", repo, "rev-parse", "--git-common-dir"]).stdout.strip()
    if not os.path.isabs(common):
        common = os.path.join(repo, common)
    exclude = os.path.join(common, "info", "exclude")
    if os.path.isfile(exclude) and not os.path.islink(exclude):
        os.makedirs(os.path.join(clone, ".git", "info"), exist_ok=True)
        shutil.copyfile(exclude, os.path.join(clone, ".git", "info", "exclude"))
    if os.path.islink(os.path.join(clone, ".current")):
        stop(".current is a link in the repository's commits; this test does not write through a link")
    os.makedirs(os.path.join(clone, ".current"), exist_ok=True)
    clone_config = os.path.join(clone, ".current", ".config.json")
    if os.path.islink(clone_config):
        os.remove(clone_config)
    shutil.copyfile(config_path, clone_config)

    not_checked = {}
    folder_links = set()
    hidden = set()
    unreadable = set()
    tracked = set(name for name in run(["git", "-C", repo, "ls-files", "-z"]).stdout.split("\0") if name)

    def copy_file(relative, source):
        target = os.path.join(clone, relative)
        if os.path.lexists(target):
            return
        parts = relative.split("/")
        if any(os.path.islink(os.path.join(clone, *parts[:count])) for count in range(1, len(parts))):
            not_checked[relative] = "the clone holds a link on the way to it"
            return
        os.makedirs(os.path.dirname(target), exist_ok=True)
        try:
            shutil.copyfile(source, target)
            shutil.copymode(source, target)
        except OSError:
            if os.path.lexists(target):
                os.remove(target)
            unreadable.add(relative)

    def copy_in(relative):
        parts = relative.split("/")
        if any(part.lower() == ".git" for part in parts):
            return
        for count in range(1, len(parts)):
            if os.path.islink(os.path.join(repo, *parts[:count])):
                folder_links.add("/".join(parts[:count]))
                return
        source = os.path.join(repo, *parts)
        if os.path.islink(source):
            if os.path.isdir(source):
                folder_links.add(relative)
            elif os.path.isfile(source) and relative not in tracked:
                real = os.path.realpath(source)
                if not within(repo, real):
                    not_checked[relative] = "it is a link to a file outside the repository"
                elif looks_sensitive(relative) or looks_sensitive(os.path.relpath(real, repo)):
                    not_checked[relative] = "its name, or the name of what it points to, looks like a credential or a key"
                    hidden.add(relative)
                else:
                    copy_file(relative, real)
        elif os.path.isdir(source):
            try:
                names = sorted(os.listdir(source))
            except OSError:
                unreadable.add(relative)
                return
            for name in names:
                if name not in ("__pycache__", ".DS_Store") and not name.endswith(".pyc"):
                    copy_in(relative + "/" + name)
        elif os.path.isfile(source) and relative not in tracked:
            if looks_sensitive(relative):
                not_checked[relative] = "its name looks like a credential or a key"
                hidden.add(relative)
            else:
                copy_file(relative, source)

    knowledge_local = conf.get("knowledge") == "local"
    knowledge_dirs = ["specs", "design", "research", knowledge_ticket_dir(conf.get("ticketDir"))] if knowledge_local else []
    local_paths = knowledge_dirs + (["docs/backlog.md"] if knowledge_local else []) + ["CLAUDE.local.md"]

    def look(folder, relative):
        try:
            names = sorted(os.listdir(folder))
        except OSError:
            unreadable.add(relative)
            return
        for name in names:
            full = os.path.join(folder, name)
            inner = relative + "/" + name
            if os.path.isdir(full) and not os.path.islink(full):
                look(full, inner)
            elif inner not in tracked and os.path.isfile(full) and not os.access(full, os.R_OK):
                unreadable.add(inner)

    for folder in knowledge_dirs:
        if os.path.isdir(os.path.join(repo, folder)):
            look(os.path.join(repo, folder), folder)
    backlog = os.path.join(repo, "docs", "backlog.md")
    if knowledge_local and "docs/backlog.md" not in tracked and os.path.isfile(backlog) and not os.access(backlog, os.R_OK):
        unreadable.add("docs/backlog.md")
    listed = run(["git", "-C", repo, "ls-files", "--others", "-z", "--"] + local_paths)
    untracked = [name.rstrip("/") for name in listed.stdout.split("\0") if name]
    current = os.path.join(repo, ".current")
    if os.path.isdir(current) and not os.path.islink(current):
        for name in sorted(os.listdir(current)):
            if any(fnmatch.fnmatch(name, pattern) for pattern in LANE_COPIES):
                untracked.append(".current/" + name)
    for relative in sorted(homes | guide_folders | single_files | set(also) | set(untracked)):
        copy_in(relative)
    if hidden:
        print("not copied into the test clone (the name looks like a credential or a key): %d file(s)" % len(hidden))

    started = run(agc + ["feature", "start", args.slug, "--base", base_commit], cwd=clone)
    shown = (started.stdout + started.stderr).replace(os.path.realpath(scratch), "<scratch>").replace(scratch, "<scratch>")
    for line in shown.strip().splitlines():
        print("agc: " + line)
    lane_id = ""
    for line in started.stdout.splitlines():
        if line.startswith("lane: "):
            lane_id = line[len("lane: "):].strip()
    if started.returncode != 0 or not lane_id:
        stop("agc feature start did not make a lane (exit %d)" % started.returncode)
    lane = os.path.join(scratch, os.path.basename(repo) + "-lanes", lane_id)

    problems = []
    try:
        with open(os.path.join(lane, ".current", ".config.json"), encoding="utf-8") as handle:
            lane_conf = json.load(handle)
    except (OSError, ValueError):
        lane_conf = {}
        problems.append("the lane has no readable .current/.config.json")
    for key in KEYS:
        if key in conf and lane_conf.get(key) != conf[key]:
            problems.append("the lane's config does not hold the same %s" % key)

    def behind_link(relative):
        parts = relative.split("/")
        for count in range(len(parts), 0, -1):
            if "/".join(parts[:count]) in folder_links:
                return "/".join(parts[:count])
        return None

    def missing(relative, what):
        link = behind_link(relative)
        if link and link in knowledge_dirs:
            text = ("%s is a link to a folder. agc reads a knowledge folder through such a link, but this test "
                    "follows no link, so it cannot show what a lane gets from it: check that in a real lane" % link)
        elif link:
            text = ("the lane lacks what lies behind %s: that is a link to a folder, and agc does not copy "
                    "through such a link into a lane" % link)
        elif relative in tracked:
            text = ("the lane has no %s: git tracks it in the repository, but the commit of %s does not hold it. "
                    "A lane gets a tracked file only from the commit it starts from" % (relative, args.base))
        else:
            text = "the lane has no %s%s" % (relative, what)
        if text not in problems:
            problems.append(text)

    if "could not seed the lane's knowledge files" in started.stdout + started.stderr:
        problems.append("agc could not copy the knowledge files into the test lane (its warning is in the agc: lines above)")
    if unreadable:
        seeded = sorted(path for path in unreadable if knowledge_local and (
            path == "docs/backlog.md" or any(path == folder or path.startswith(folder + "/") for folder in knowledge_dirs)))
        other = sorted(unreadable - set(seeded))
        if seeded:
            problems.append("%s cannot be read. agc gives up its whole copy of the knowledge files into a lane when it "
                            "meets such a file or folder, so a new lane would get none of them" % ", ".join(seeded[:5]))
        if other:
            problems.append("%s cannot be read, so this test cannot tell what a lane gets of it" % ", ".join(other[:5]))

    own_files = []
    for folder in sorted(guide_folders):
        own_files.extend(os.path.relpath(one, repo).replace(os.sep, "/") for one in files_under(os.path.join(repo, folder)))
    own_files.extend(sorted(single_files))
    own_files = sorted(set(own_files))
    present = 0
    for relative in own_files:
        if relative in not_checked:
            continue
        if not os.path.isfile(os.path.join(lane, relative)):
            missing(relative, "")
        elif not same_bytes(os.path.join(repo, relative), os.path.join(lane, relative)):
            problems.append("%s differs in the lane from the repository's copy" % relative)
        else:
            present += 1
    linked_kept = set()
    for link in sorted(folder_links):
        if not any(link.startswith(folder + "/") for folder in guide_folders):
            continue
        if os.path.isdir(os.path.join(lane, link)):
            not_checked[link] = "a link to a folder, which the lane holds too; this test does not look behind a link"
            linked_kept.add(link)
        else:
            missing(link, "")

    named = set(also)
    nowhere = set()
    for relative in own_files:
        if not relative.endswith(".md") or os.path.basename(relative) == "README.md":
            continue
        try:
            with open(os.path.join(repo, relative), encoding="utf-8") as handle:
                text = handle.read()
        except (OSError, UnicodeDecodeError):
            continue
        for token in code_texts(text):
            for word in token.split():
                clean = word.strip("'").rstrip(".,;:").split("::")[0]
                if clean.startswith("./"):
                    clean = clean[2:]
                if not clean or clean.startswith(("-", "/", "~")) or any(mark in clean for mark in SKIP_MARKS):
                    continue
                if "/" not in clean and "." not in clean:
                    continue
                normal = os.path.normpath(clean).replace(os.sep, "/")
                if normal.startswith("..") or normal == ".":
                    continue
                beside = os.path.dirname(relative) + "/" + normal
                if os.path.exists(os.path.join(repo, normal)):
                    named.add(normal)
                elif os.path.exists(os.path.join(repo, beside)):
                    named.add(beside)
                elif "/" in normal and "." in os.path.basename(normal):
                    nowhere.add(normal)
        for target in re.findall(r"\]\(\s*<?([^)\s>]+)", text):
            clean = target.split("#")[0].split("?")[0]
            if not clean or "://" in clean or clean.startswith(("mailto:", "/", "~")) or any(mark in clean for mark in SKIP_MARKS):
                continue
            beside = posixpath.normpath(posixpath.join(posixpath.dirname(relative), clean))
            normal = posixpath.normpath(clean)
            if beside != "." and not beside.startswith("..") and os.path.exists(os.path.join(repo, beside)):
                named.add(beside)
            elif normal != "." and not normal.startswith("..") and os.path.exists(os.path.join(repo, normal)):
                named.add(normal)
    needed = sorted(path for path in named if path not in own_files)
    needed_present = 0
    needed_checked = 0
    for relative in needed:
        if relative in not_checked:
            continue
        if any(relative == path.strip("/") or relative.startswith(path.strip("/") + "/") for path in args.outside):
            not_checked[relative] = "named with --outside"
            continue
        if "node_modules" in relative.split("/"):
            not_checked[relative] = "agc links node_modules into a lane from the primary checkout, and the test clone has none"
            continue
        if looks_sensitive(relative):
            not_checked[relative] = "its name looks like a credential or a key, so it was not copied into the test clone"
            continue
        needed_checked += 1
        if os.path.exists(os.path.join(lane, relative)):
            needed_present += 1
        else:
            missing(relative, ", which --also names" if relative in also else ", which a guide names and the repository has")

    expected = set(own_files) | set(needed) | linked_kept
    listed_out = sorted(path for path in not_checked if path in expected)
    for relative in listed_out[:20]:
        print("not checked: %s (%s)" % (relative, not_checked[relative]))
    if len(listed_out) > 20:
        print("not checked: %d more" % (len(listed_out) - 20))
    for relative in sorted(nowhere)[:20]:
        print("note: a guide names %s, which is not in the repository's work tree (ref_check.py says whether it should be)" % relative)
    status = run(["git", "-C", lane, "status", "--porcelain"]).stdout.strip()
    if status:
        problems.append("git sees %d changed or untracked paths in the new lane" % len(status.splitlines()))
    checked_own = len([path for path in own_files if path not in not_checked])
    print("lane %s from %s (%s): %d of %d guide files present and equal; %d of %d other named paths present" % (
        lane_id, args.base, base_commit[:9], present, checked_own, needed_present, needed_checked))

    served = run(["node", os.path.join(here, "serve_check.mjs"), lane] + install)
    for line in served.stdout.strip().splitlines():
        print("serve: " + line)
    if served.returncode != 0:
        problems.append("agc does not serve every guide from the lane (serve_check exit %d)" % served.returncode)
        for line in served.stderr.strip().splitlines():
            print("serve: " + line)

    discard()
    for problem in problems:
        print("PROBLEM  " + problem)
    if problems:
        print("result: PROBLEMS (%d)" % len(problems))
    else:
        print("result: LANE GETS THE GUIDES" + (" (%d not checked)" % len(listed_out) if listed_out else ""))
    return 0 if not problems else 1


def main():
    parser = argparse.ArgumentParser(description=DESCRIPTION, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repo", required=True, help="the repository (or a prepared clone of it) where the guides are installed")
    parser.add_argument("--base", required=True,
                        help="what the test lane starts from: the branch (or other ref) the real lanes will be given as --base")
    parser.add_argument("--agc", metavar="DIR", help="the agc install directory (default: the agc command on PATH)")
    parser.add_argument("--also", action="append", default=[], metavar="PATH",
                        help="a path relative to the repository root that the lane must hold as well; repeatable")
    parser.add_argument("--outside", action="append", default=[], metavar="PATH",
                        help="a path, or a folder of paths, that a new lane is not meant to hold; listed as not checked; repeatable")
    parser.add_argument("--slug", default="seedtest1-role-guides", help="ticket slug for the test lane; it must start with a ticket id")
    parser.add_argument("--keep", action="store_true", help="keep the clone and print where it is")
    args = parser.parse_args()
    state["keep"] = args.keep

    for name in SIGNALS:
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), interrupted)
    try:
        return test(args)
    except SystemExit:
        raise
    except BaseException as error:
        print("lane_seed_test: stopped: %s" % (str(error) or type(error).__name__), file=sys.stderr)
        discard()
        sys.exit(2)


if __name__ == "__main__":
    sys.exit(main())
