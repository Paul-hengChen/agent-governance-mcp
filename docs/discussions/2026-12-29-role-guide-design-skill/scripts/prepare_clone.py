#!/usr/bin/env python3
import argparse
import fnmatch
import os
import shutil
import signal
import subprocess
import sys
import time

DESCRIPTION = """Makes the throwaway clone in which role guides are verified, or removes one it made.

  python3 prepare_clone.py --repo <repository> --base <base> --to <new folder> [--bring PATH ...]
  python3 prepare_clone.py --repo <repository> --base <commit> --to <new folder> --trial
                           [--mark NAME=COMMIT ...] [--bring PATH ...]
  python3 prepare_clone.py --remove <folder>

A plain `git clone` is not enough for the checks of this skill, and not safe: it sits on whatever
branch the repository happens to have checked out, it lacks local files that agc needs, and a
`git push` in it lands in the repository it was cloned from. This script
- clones with --no-hardlinks, so the clone shares no file with the repository;
- gives the clone's `origin` a push address that leads nowhere, from the moment the clone exists: a
  push in the clone fails;
- puts the clone on the commit of <base>, the branch that lanes start from, and makes the names of
  remote branches (`origin/main`) resolve in the clone as they do in the repository, also after a
  `git fetch` there;
- copies the local files that git does not track and that a role's session reads: CLAUDE.local.md,
  .current/.config.json, the files in .current/ that agc itself copies into a lane (const-*.md,
  coord-*.md, partial-*.md, skill-*.md, server-introduction.md, exemptions.json), and the
  repository's exclude file (the rules that keep agc's files out of git). None of them is read
  through a link: when .current is a link, the clone gets no agc config, and a note says so;
- copies each --bring path: an untracked file or folder that a check needs, such as a guides
  folder that is already installed, or a ticket file. A link is never followed: a path that is a
  link, or lies behind one, is refused, and a link inside a brought folder is left out and listed.
  Nothing from a .git folder is brought: it holds the repository's own settings, the address it
  pushes to among them. A path with a name in it that looks like a credential or a key is refused
  (.env*, *secret*, key and keystore files; *password* and *credential* too, except in the name of
  a .md file). The name is all this script judges: it does not look into a file.

--trial makes a clone for a role trial: it holds no commit later than <base>, no remote, and no
other branch or tag, so that the agent on trial cannot read how the work really ended. The clone is
on a branch named `trial`. --mark NAME=COMMIT keeps one more name in such a clone: the branch NAME
(or, written like origin/main, that name of a remote branch) at COMMIT, which must lie in the
history of <base>. A trial of the code-reviewer needs it: the name its diff is taken against, at
the commit the ticket's work started from.

It only reads the repository. <new folder> must not exist and must lie outside the repository, and no
folder named <new folder>-lanes may exist: that is where agc puts the lanes of the clone. The clone
holds every tracked file, including anything sensitive that was ever committed: keep it in your
scratch folder, copy nothing out of it, and remove it with --remove when you are done. --remove
deletes only a folder that this script made, and the lanes folder beside it when every lane in it
belongs to that clone. When it is interrupted, run it again.

exit 0  the clone is ready, or was removed
exit 1  refused; nothing was written
exit 2  usage error, or the clone could not be made (what was begun is removed again)
exit 129, 130, 143  hung up, interrupted or terminated; what was begun is removed again"""

MARKER = "role-guide-clone"
MARKER_TEXT = "made by prepare_clone.py; safe to remove with its --remove option\n"
NO_LANES_YET = "no lanes folder stood beside this clone when it was made\n"
SIGNALS = ("SIGINT", "SIGTERM", "SIGHUP")
NO_PUSH = "/dev/null/push-is-disabled-in-this-throwaway-clone"
LANE_COPIES = ["const-*.md", "coord-*.md", "partial-*.md", "skill-*.md", "server-introduction.md", "exemptions.json"]
TWO_PART = ["skill-pm.md", "skill-architect.md", "skill-qa-engineer.md", "skill-sr-engineer.md", "skill-code-reviewer.md"]
ALWAYS = [".env*", "*secret*", "*.jks", "*.keystore", "*.pfx", "*.p12", "*.pem", "*.key", "keystore.properties",
          "id_rsa*", "id_ed25519*"]
WORDS = ["*password*", "*passwd*", "*credential*"]

state = {"made": None, "child": None, "starting": False, "pending": None}


def run(arguments):
    state["starting"] = True
    try:
        process = subprocess.Popen(arguments, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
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


def git(folder, *arguments):
    return run(["git", "-C", folder] + list(arguments))


def discard():
    made = state["made"]
    if made and os.path.isdir(made) and not os.path.islink(made):
        for attempt in range(5):
            shutil.rmtree(made, ignore_errors=True)
            if not os.path.lexists(made):
                break
            time.sleep(0.2)
        if os.path.lexists(made):
            print("prepare_clone: %s could not be removed completely; remove what is left of it by hand" % made,
                  file=sys.stderr)
    state["made"] = None


def stop(code, message):
    discard()
    word = "refused: " if code == 1 else ""
    print("prepare_clone: " + word + message, file=sys.stderr)
    sys.exit(code)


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


def git_part(relative):
    return any(part.lower() == ".git" for part in relative.replace(os.sep, "/").split("/") if part)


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


def link_on_the_way(root, relative):
    parts = relative.split(os.sep)
    for count in range(1, len(parts) + 1):
        if os.path.islink(os.path.join(root, *parts[:count])):
            return os.sep.join(parts[:count])
    return None


def plain_file(path):
    return os.path.isfile(path) and not os.path.islink(path)


def remove_entry(path):
    if os.path.isdir(path) and not os.path.islink(path):
        shutil.rmtree(path)
    else:
        os.remove(path)


def remove(folder):
    folder = os.path.abspath(folder)
    inner = os.path.join(folder, ".git")
    marker = os.path.join(inner, MARKER)
    if os.path.islink(folder) or not plain_file(marker):
        stop(1, "%s was not made by this script (no marker in its .git folder); nothing removed" % folder)
    with open(marker, encoding="utf-8", errors="replace") as handle:
        lanes_are_newer = NO_LANES_YET in handle.read()
    lanes = folder + "-lanes"
    lanes_removed = False
    try:
        if os.path.isdir(lanes) and not os.path.islink(lanes):
            own = os.path.realpath(os.path.join(inner, "worktrees")) + os.sep
            foreign = []
            belonging = 0
            for name in sorted(os.listdir(lanes)):
                entry = os.path.join(lanes, name)
                pointer = os.path.join(entry, ".git")
                if name == "_mailbox":
                    continue
                target = ""
                if plain_file(pointer):
                    with open(pointer, encoding="utf-8", errors="replace") as handle:
                        target = handle.read().strip()
                if target.startswith("gitdir: ") and os.path.realpath(target[len("gitdir: "):]).startswith(own):
                    belonging += 1
                else:
                    foreign.append(name)
            if foreign:
                print("note: %s holds entries that do not belong to this clone (%s); it was left"
                      % (lanes, ", ".join(foreign)))
            elif not lanes_are_newer and belonging == 0:
                print("note: %s holds no lane of this clone and may be older than it; it was left" % lanes)
            else:
                shutil.rmtree(lanes)
                lanes_removed = True
        for name in sorted(os.listdir(folder)):
            if name != ".git":
                remove_entry(os.path.join(folder, name))
        if os.path.isdir(inner) and not os.path.islink(inner):
            for name in sorted(os.listdir(inner)):
                if name != MARKER:
                    remove_entry(os.path.join(inner, name))
        shutil.rmtree(folder)
    except OSError as error:
        stop(2, "cannot remove %s completely (%s); put the cause right and run this again" % (folder, error))
    print("removed: %s" % folder)
    if lanes_removed:
        print("removed: %s" % lanes)
    print("result: REMOVED")
    return 0


def plan_bring(repo, path, git_folders):
    normal = os.path.normpath(path)
    if os.path.isabs(path) or normal == "." or normal.startswith(".."):
        stop(2, "--bring %s must be a path relative to the repository root and inside it" % path)
    parts = normal.split(os.sep)
    steps = [os.path.join(repo, *parts[:count]) for count in range(1, len(parts) + 1)]
    if git_part(normal) or any(same_folder(step, folder) for step in steps for folder in git_folders):
        stop(1, "--bring %s: nothing from a .git folder is brought. It holds the repository's own settings, the "
                "address it pushes to among them, and would replace the clone's" % path)
    link = link_on_the_way(repo, normal)
    if link:
        stop(1, "--bring %s: %s is a link, and a link is not followed; bring what it points to by its own path"
             % (path, link))
    source = os.path.join(repo, normal)
    if not os.path.exists(source):
        stop(1, "--bring %s: no such file or folder in the repository" % path)
    files = []
    left = []
    hits = []
    if looks_sensitive(normal):
        hits.append(normal)
    elif os.path.isdir(source):
        for base, folders, names in os.walk(source):
            kept = []
            for name in sorted(folders):
                full = os.path.join(base, name)
                inside = os.path.relpath(full, repo)
                if os.path.islink(full):
                    left.append((inside, "a link"))
                elif name.lower() == ".git" or any(same_folder(full, folder) for folder in git_folders):
                    left.append((inside, "a .git folder"))
                elif looks_sensitive(inside):
                    hits.append(inside)
                elif name != "__pycache__":
                    kept.append(name)
            folders[:] = kept
            for name in sorted(names):
                full = os.path.join(base, name)
                inside = os.path.relpath(full, repo)
                if os.path.islink(full):
                    left.append((inside, "a link"))
                elif name.lower() == ".git":
                    left.append((inside, "a .git file"))
                elif name == ".DS_Store" or name.endswith(".pyc") or not os.path.isfile(full):
                    continue
                elif looks_sensitive(inside):
                    hits.append(inside)
                else:
                    files.append(inside)
    elif os.path.isfile(source):
        files.append(normal)
    else:
        stop(1, "--bring %s is neither a file nor a folder" % path)
    if hits:
        stop(1, "--bring %s: %s looks like a credential or a key. Bring the files a check needs one by one, and "
                "tell the person about a check that needs such a file instead of copying it"
             % (path, ", ".join(sorted(hits)[:5])))
    unreadable = [name for name in files if not os.access(os.path.join(repo, name), os.R_OK)]
    if unreadable:
        stop(1, "--bring %s: %s cannot be read" % (path, ", ".join(unreadable[:5])))
    return normal, files, left


def place(repo, target, relative):
    source = os.path.join(repo, relative)
    destination = os.path.join(target, relative)
    above = os.path.dirname(relative)
    if git_part(relative):
        stop(2, "%s lies in a .git folder; nothing is written into the clone's" % relative)
    if not plain_file(source) or link_on_the_way(repo, relative):
        stop(2, "%s is no longer a plain file in the repository" % relative)
    if above and link_on_the_way(target, above):
        stop(2, "%s would be written through a link in the clone" % relative)
    os.makedirs(os.path.dirname(destination), exist_ok=True)
    if os.path.islink(destination) or not within(target, os.path.dirname(destination)):
        stop(2, "%s would be written through a link in the clone" % relative)
    shutil.copyfile(source, destination)
    shutil.copymode(source, destination)


def build(args, repo, target, commit, marks, brought):
    os.makedirs(os.path.dirname(target), exist_ok=True)
    state["made"] = target
    how = ["--no-local"] if args.trial else []
    cloned = run(["git", "clone", "--quiet", "--no-hardlinks"] + how +
                 ["--config", "remote.origin.pushurl=" + NO_PUSH, repo, target])
    if cloned.returncode != 0:
        stop(2, "git clone failed: " + cloned.stderr.strip())
    with open(os.path.join(target, ".git", MARKER), "w", encoding="utf-8") as handle:
        handle.write(MARKER_TEXT + NO_LANES_YET)
    if git(target, "config", "--get", "remote.origin.pushurl").stdout.strip() != NO_PUSH:
        stop(2, "cannot take the push address away from the clone's origin")

    if not args.trial:
        git(target, "config", "remote.origin.fetch", "+refs/remotes/*:refs/remotes/*")
        git(target, "symbolic-ref", "--delete", "refs/remotes/origin/HEAD")
        for name in git(target, "for-each-ref", "--format=%(refname)", "refs/remotes").stdout.split():
            git(target, "update-ref", "-d", name)
        mirrored = git(target, "fetch", "--quiet", "--prune", "origin")
        if mirrored.returncode != 0:
            stop(2, "cannot read the repository's remote branch names into the clone: " + mirrored.stderr.strip())
    if git(target, "cat-file", "-e", commit + "^{commit}").returncode != 0:
        git(target, "fetch", "--quiet", "origin", "+refs/*:refs/source/*")
    if git(target, "cat-file", "-e", commit + "^{commit}").returncode != 0:
        stop(2, "the clone does not hold the commit of %s" % args.base)
    if git(repo, "show-ref", "--verify", "--quiet", "refs/heads/" + args.base).returncode == 0:
        placed = git(target, "checkout", "--quiet", "-B", args.base, commit)
        where = "local branch %s" % args.base
    elif git(repo, "show-ref", "--verify", "--quiet", "refs/remotes/" + args.base).returncode == 0:
        git(target, "update-ref", "refs/remotes/" + args.base, commit)
        local = args.base.split("/", 1)[1]
        placed = git(target, "checkout", "--quiet", "-B", local, commit)
        where = "local branch %s; %s resolves too" % (local, args.base)
    else:
        placed = git(target, "checkout", "--quiet", "--detach", commit)
        where = "detached"
    if placed.returncode != 0:
        stop(2, "cannot check out %s in the clone: %s" % (args.base, placed.stderr.strip()))
    if args.trial:
        steps = [git(target, "checkout", "--quiet", "--detach", commit), git(target, "remote", "remove", "origin")]
        for name in git(target, "for-each-ref", "--format=%(refname)").stdout.split():
            steps.append(git(target, "update-ref", "-d", name))
        steps.append(git(target, "checkout", "--quiet", "-b", "trial"))
        for ref, mark_commit, shown in marks:
            steps.append(git(target, "update-ref", ref, mark_commit))
        for name in ("FETCH_HEAD", "ORIG_HEAD"):
            leftover = os.path.join(target, ".git", name)
            if os.path.isfile(leftover):
                os.remove(leftover)
        steps.append(git(target, "reflog", "expire", "--expire=now", "--all"))
        steps.append(git(target, "gc", "--quiet", "--prune=now"))
        failed = [step for step in steps if step.returncode != 0]
        if failed:
            stop(2, "cannot reduce the clone to the history of %s: %s" % (args.base, failed[0].stderr.strip()))
        later = git(target, "rev-list", "--all", "--not", commit).stdout.split()
        history = set(git(target, "rev-list", commit).stdout.split())
        stored = git(target, "cat-file", "--batch-all-objects", "--batch-check=%(objecttype) %(objectname)")
        outside = [line.split()[1] for line in stored.stdout.splitlines()
                   if line.startswith("commit ") and line.split()[1] not in history]
        alternates = os.path.join(target, ".git", "objects", "info", "alternates")
        if later or outside or stored.returncode != 0 or os.path.exists(alternates):
            stop(2, "cannot reduce the clone to the history of %s: %d commits outside that history are still "
                    "reachable or stored in it" % (args.base, len(set(later) | set(outside))))
        where = "branch trial; no later commit, no remote, no other ref"
        if marks:
            where += " but " + ", ".join("%s at %s" % (shown, mark_commit[:9]) for ref, mark_commit, shown in marks)

    copied = []
    notes = []
    config = os.path.join(repo, ".current", ".config.json")
    linked = link_on_the_way(repo, os.path.join(".current", ".config.json"))
    if linked:
        notes.append("%s is a link in the repository, and a link is not followed: the clone has no agc config, so "
                     "agc's checks cannot run in it. Tell the person" % linked)
    elif plain_file(config):
        clone_config = os.path.join(target, ".current", ".config.json")
        if os.path.lexists(clone_config):
            with open(config, "rb") as one, open(clone_config, "rb") as other:
                if one.read() != other.read():
                    notes.append(".current/.config.json is tracked and the repository's copy differs from the one "
                                 "committed on %s; the clone holds the committed one" % args.base)
        else:
            place(repo, target, os.path.join(".current", ".config.json"))
            copied.append(".current/.config.json")
    else:
        notes.append("the repository has no .current/.config.json: agc is not set up there")
    current = os.path.join(repo, ".current")
    replacing = []
    unread = []
    if os.path.isdir(current) and not os.path.islink(current):
        for name in sorted(os.listdir(current)):
            source = os.path.join(current, name)
            if not plain_file(source) or not any(fnmatch.fnmatch(name, pattern) for pattern in LANE_COPIES):
                continue
            destination = os.path.join(target, ".current", name)
            if os.path.lexists(destination):
                with open(source, "rb") as one, open(destination, "rb") as other:
                    if one.read() != other.read():
                        notes.append(".current/%s is tracked and the repository's copy differs from the one committed "
                                     "on %s; the clone holds the committed one" % (name, args.base))
            else:
                place(repo, target, os.path.join(".current", name))
                copied.append(".current/" + name)
            if name in TWO_PART:
                unread.append(name)
            elif name.endswith(".md"):
                replacing.append(name)
    if replacing:
        notes.append("this repository replaces parts of agc's texts (%s): read them, the roles here get them in "
                     "place of the installed ones" % ", ".join(replacing))
    if unread:
        notes.append("%s in .current/: agc no longer reads such a file for that role, so it changes nothing that is "
                     "served. It is what this repository once wrote down for the role: evidence, not a rule in force"
                     % ", ".join(unread))
    if plain_file(os.path.join(repo, "CLAUDE.local.md")) and not os.path.lexists(os.path.join(target, "CLAUDE.local.md")):
        place(repo, target, "CLAUDE.local.md")
        copied.append("CLAUDE.local.md")
    common = git(repo, "rev-parse", "--git-common-dir").stdout.strip()
    if not os.path.isabs(common):
        common = os.path.join(repo, common)
    exclude = os.path.join(common, "info", "exclude")
    if plain_file(exclude) and not os.path.islink(os.path.join(common, "info")):
        os.makedirs(os.path.join(target, ".git", "info"), exist_ok=True)
        shutil.copyfile(exclude, os.path.join(target, ".git", "info", "exclude"))
        copied.append("the exclude file")
    for normal, files, left in brought:
        for name in files:
            place(repo, target, name)

    for name in SIGNALS:
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), signal.SIG_IGN)
    state["made"] = None
    print("clone: %s" % target)
    print("base: %s at %s (%s)" % (args.base, commit[:9], where))
    for name in copied:
        print("copied: %s" % name)
    for normal, files, left in brought:
        print("brought: %s (%d file%s)" % (normal, len(files), "" if len(files) == 1 else "s"))
        for name, why in left:
            print("not brought: %s (%s)" % (name, why))
    for note in notes:
        print("note: %s" % note)
    print("result: CLONE READY")
    return 0


def main():
    parser = argparse.ArgumentParser(description=DESCRIPTION, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repo", help="the repository to clone (its primary checkout)")
    parser.add_argument("--base", help="the branch, or other ref, that lanes start from")
    parser.add_argument("--to", help="the folder to create; it must not exist and must lie outside the repository")
    parser.add_argument("--bring", action="append", default=[], metavar="PATH",
                        help="an untracked file or folder to copy in, relative to the repository root; repeatable")
    parser.add_argument("--trial", action="store_true",
                        help="keep no commit later than --base, no remote and no other ref (for a role trial)")
    parser.add_argument("--mark", action="append", default=[], metavar="NAME=COMMIT",
                        help="with --trial: keep the branch NAME at COMMIT, a commit in the history of --base; repeatable")
    parser.add_argument("--remove", metavar="FOLDER", help="remove a clone that this script made")
    args = parser.parse_args()

    for name in SIGNALS:
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), interrupted)
    if args.remove:
        if args.repo or args.base or args.to or args.bring or args.trial or args.mark:
            stop(2, "--remove takes no other option")
        return remove(args.remove)
    if not args.repo or not args.base or not args.to:
        stop(2, "give --repo, --base and --to (see --help)")
    if args.mark and not args.trial:
        stop(2, "--mark is for a --trial clone; any other clone keeps the repository's names")

    repo = os.path.abspath(args.repo)
    target = os.path.abspath(args.to)
    if git(repo, "rev-parse", "--is-inside-work-tree").stdout.strip() != "true":
        stop(2, "%s is not a git work tree" % repo)
    repo = git(repo, "rev-parse", "--show-toplevel").stdout.strip() or repo
    if os.path.lexists(target):
        stop(1, "%s already exists" % target)
    if within(repo, target):
        stop(1, "--to lies inside the repository; give a folder in your scratch space")
    if os.path.lexists(target + "-lanes"):
        stop(1, "%s-lanes exists, and agc would put this clone's lanes into it; give another --to" % target)
    if args.base.startswith("-"):
        stop(2, "--base is not a ref")
    resolved = git(repo, "rev-parse", "--verify", "--quiet", args.base + "^{commit}")
    if resolved.returncode != 0:
        stop(1, "%s does not resolve to a commit in the repository" % args.base)
    commit = resolved.stdout.strip()

    remotes = git(repo, "remote").stdout.split()
    marks = []
    for item in args.mark:
        name, _, value = item.partition("=")
        if not name or not value or name.startswith("-") or value.startswith("-") or name == "trial":
            stop(2, "--mark takes NAME=COMMIT, and NAME is not trial")
        ref = ("refs/remotes/" if name.split("/")[0] in remotes and "/" in name else "refs/heads/") + name
        if git(repo, "check-ref-format", ref).returncode != 0:
            stop(2, "--mark %s: %s is not a name git accepts for a branch" % (item, name))
        found = git(repo, "rev-parse", "--verify", "--quiet", value + "^{commit}")
        if found.returncode != 0:
            stop(1, "--mark %s: %s does not resolve to a commit in the repository" % (item, value))
        mark_commit = found.stdout.strip()
        if git(repo, "merge-base", "--is-ancestor", mark_commit, commit).returncode != 0:
            stop(1, "--mark %s: that commit is not in the history of %s, so the trial clone cannot hold it"
                 % (item, args.base))
        marks.append((ref, mark_commit, name))

    git_folders = [os.path.join(repo, ".git")]
    for option in ("--absolute-git-dir", "--git-common-dir"):
        found = git(repo, "rev-parse", option).stdout.strip()
        if found:
            git_folders.append(found if os.path.isabs(found) else os.path.join(repo, found))
    brought = [plan_bring(repo, path, git_folders) for path in args.bring]

    try:
        return build(args, repo, target, commit, marks, brought)
    except SystemExit:
        raise
    except BaseException as error:
        discard()
        print("prepare_clone: stopped: %s; what was begun has been removed" % (str(error) or type(error).__name__),
              file=sys.stderr)
        sys.exit(2)


if __name__ == "__main__":
    sys.exit(main())
