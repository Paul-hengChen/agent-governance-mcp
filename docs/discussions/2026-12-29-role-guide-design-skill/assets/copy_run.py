#!/usr/bin/env python3
import argparse
import fnmatch
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time

DESCRIPTION = """Runs a command in a throwaway copy of one commit of this repository, optionally with exact text
replacements made in the copy first. The work tree is not changed, and the copy is deleted
afterwards, also when the run is interrupted.

  python3 copy_run.py -- <test command>
  python3 copy_run.py --replace tests/test_price.py 'assertEqual(total, 90)' 'assertEqual(total, 91)' -- <test command>

What it is for:
- running the suite on committed content only, so that a file which is not committed cannot make
  it pass;
- showing that a test can fail. The role that wrote a test changes what the test expects and sees
  it turn red. Breaking the product to see a test fail is the code-reviewer's negative control in
  agc's core SOP; a guide gives that to another role only on the person's ruling.

The copy holds the tracked files of the commit and nothing else: no untracked or ignored file, no
.git folder, and none of your uncommitted edits (a line says so when there are any). Name what the
command needs besides:
  --bring PATH   copy this untracked file or folder from the work tree into the copy. A link stays
                 a link, and a file whose name looks like a credential or a key (.env*, *secret*,
                 key and keystore files) is linked, not copied: the command reads it where it is.
  --link PATH    link this folder of the work tree into the copy (a large dependency folder). The
                 command then shares it with the work tree, so it must not write there.

The text given to --replace must occur exactly once in the file; it may span several lines.
Replacements are made before the links, and a file that lies outside the copy is never changed.
Nothing is written through a link that the commit itself holds.

exit 0    the command ended with 0
exit 1    the command ended with another code (the line `command exit: N` gives it)
exit 2    the command was not run: a usage error, a replacement that does not fit, a command that
          cannot be started
exit 129, 130, 143  hung up, interrupted or terminated; the command and what it started were
          stopped, and the copy was removed"""

ALWAYS = [".env*", "*secret*", "*.jks", "*.keystore", "*.pfx", "*.p12", "*.pem", "*.key", "keystore.properties",
          "id_rsa*", "id_ed25519*"]
WORDS = ["*password*", "*passwd*", "*credential*"]
SIGNALS = ("SIGTERM", "SIGINT", "SIGHUP")


def looks_sensitive(path):
    parts = [part for part in path.replace(os.sep, "/").split("/") if part]
    for index, part in enumerate(parts):
        lowered = part.lower()
        if any(fnmatch.fnmatch(lowered, pattern) for pattern in ALWAYS):
            return True
        document = index == len(parts) - 1 and lowered.endswith(".md")
        if not document and any(fnmatch.fnmatch(lowered, pattern) for pattern in WORDS):
            return True
    return False


def link_at_or_above(base, path):
    parts = os.path.normpath(path).split(os.sep)
    return any(os.path.islink(os.path.join(base, *parts[:count])) for count in range(1, len(parts) + 1))


def relative(path):
    normal = os.path.normpath(path)
    return not os.path.isabs(path) and normal != "." and not normal.startswith("..")


def main():
    arguments = sys.argv[1:]
    command = []
    if "--" in arguments:
        cut = arguments.index("--")
        arguments, command = arguments[:cut], arguments[cut + 1:]
    parser = argparse.ArgumentParser(description=DESCRIPTION, formatter_class=argparse.RawDescriptionHelpFormatter,
                                     usage="copy_run.py [options] -- COMMAND [ARG ...]")
    parser.add_argument("--ref", default="HEAD", help="the commit to copy (default HEAD)")
    parser.add_argument("--replace", nargs=3, action="append", default=[], metavar=("PATH", "OLD", "NEW"),
                        help="in the copy, replace OLD by NEW in PATH; repeatable")
    parser.add_argument("--bring", action="append", default=[], metavar="PATH", help="see above; repeatable")
    parser.add_argument("--link", action="append", default=[], metavar="PATH", help="see above; repeatable")
    args = parser.parse_args(arguments)

    state = {"scratch": None, "process": None, "starting": False, "pending": None, "linked": 0}

    def clear():
        scratch = state["scratch"]
        if not scratch:
            return True
        for attempt in range(5):
            shutil.rmtree(scratch, ignore_errors=True)
            if not os.path.lexists(scratch):
                return True
            time.sleep(0.2)
        return False

    def stop(message):
        clear()
        print("copy_run: " + message, file=sys.stderr)
        sys.exit(2)

    if not command:
        stop("give the command after --")
    top = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if top.returncode != 0:
        stop("run it inside a git work tree")
    root = top.stdout.strip()
    for path in [item[0] for item in args.replace] + args.bring + args.link:
        if not relative(path):
            stop("%s must be a path relative to the repository root and inside it" % path)
    replacements = [(os.path.normpath(path), old, new) for path, old, new in args.replace]
    bring = [os.path.normpath(path) for path in args.bring]
    links = [os.path.normpath(path) for path in args.link]
    if args.ref.startswith("-"):
        stop("--ref is not a commit")
    resolved = subprocess.run(["git", "-C", root, "rev-parse", "--verify", "--quiet", args.ref + "^{commit}"],
                              capture_output=True, text=True)
    if resolved.returncode != 0:
        stop("%s does not resolve to a commit" % args.ref)
    commit = resolved.stdout.strip()

    def group_gone(process):
        process.poll()
        if not hasattr(os, "killpg"):
            return process.returncode is not None
        try:
            os.killpg(process.pid, 0)
        except OSError:
            return True
        return False

    def end_command():
        process = state["process"]
        if process is None:
            return
        for number, patience in ((signal.SIGTERM, 10.0), (getattr(signal, "SIGKILL", signal.SIGTERM), 5.0)):
            if group_gone(process):
                return
            try:
                if hasattr(os, "killpg"):
                    os.killpg(process.pid, number)
                else:
                    process.send_signal(number)
            except OSError:
                pass
            limit = time.monotonic() + patience
            while time.monotonic() < limit and not group_gone(process):
                time.sleep(0.05)

    def interrupted(number, frame):
        if state["starting"]:
            state["pending"] = number
            return
        for name in SIGNALS:
            if hasattr(signal, name):
                signal.signal(getattr(signal, name), signal.SIG_IGN)
        end_command()
        removed = clear()
        sys.stdout.flush()
        print("copy_run: interrupted; " + ("the copy was removed" if removed else
                                           "the copy could not be removed completely: %s" % state["scratch"]),
              file=sys.stderr)
        sys.stderr.flush()
        os._exit(128 + number)

    for name in SIGNALS:
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), interrupted)

    def place(source, path, top):
        target = os.path.join(copy, path)
        if link_at_or_above(copy, path):
            stop("--bring %s: the copy of %s holds a link at or above that path; nothing is written through it"
                 % (path, args.ref))
        os.makedirs(os.path.dirname(target), exist_ok=True)
        if os.path.islink(source):
            if os.path.lexists(target):
                stop("--bring %s: the copy already holds that path" % path)
            os.symlink(os.path.realpath(source) if top else os.readlink(source), target)
        elif os.path.isdir(source):
            os.makedirs(target, exist_ok=True)
        elif looks_sensitive(path):
            if os.path.lexists(target):
                os.remove(target)
            os.symlink(os.path.realpath(source), target)
            state["linked"] += 1
        else:
            shutil.copy2(source, target)

    state["scratch"] = tempfile.mkdtemp(prefix="copy-run-")
    scratch = state["scratch"]
    code = 2
    try:
        copy = os.path.join(scratch, "copy")
        os.mkdir(copy)
        environment = dict(os.environ, GIT_INDEX_FILE=os.path.join(scratch, "index"))
        read = subprocess.run(["git", "-C", root, "read-tree", commit], capture_output=True, text=True, env=environment)
        if read.returncode != 0:
            stop("cannot read %s: %s" % (args.ref, read.stderr.strip()))
        written = subprocess.run(["git", "-C", root, "checkout-index", "--all", "--force", "--prefix=" + copy + os.sep],
                                 capture_output=True, text=True, env=environment)
        if written.returncode != 0:
            stop("cannot copy %s: %s" % (args.ref, written.stderr.strip()))
        os.remove(os.path.join(scratch, "index"))
        real_copy = os.path.realpath(copy)

        if args.ref == "HEAD":
            dirty = subprocess.run(["git", "-C", root, "status", "--porcelain", "--untracked-files=no"],
                                   capture_output=True, text=True).stdout.strip()
            if dirty:
                print("note: %d tracked file(s) have uncommitted changes; the copy holds the committed content only"
                      % len(dirty.splitlines()))

        for path in bring:
            source = os.path.join(root, path)
            if not os.path.lexists(source):
                stop("--bring %s: no such file or folder in the work tree" % path)
            place(source, path, True)
            if os.path.isdir(source) and not os.path.islink(source):
                for base, folders, names in os.walk(source):
                    for name in sorted(folders) + sorted(names):
                        inner = os.path.join(base, name)
                        place(inner, os.path.relpath(inner, root), False)
        if state["linked"]:
            print("note: %d brought file(s) have a name that looks like a credential or a key; they were linked into "
                  "the copy, not copied" % state["linked"])

        for path, old, new in replacements:
            target = os.path.join(copy, path)
            if not os.path.isfile(target):
                stop("--replace %s: no such file in the copy of %s" % (path, args.ref))
            real_target = os.path.realpath(target)
            if not real_target.startswith(real_copy + os.sep):
                stop("--replace %s: the file lies outside the copy (it is reached through a link); nothing was changed" % path)
            try:
                with open(target, encoding="utf-8", newline="") as handle:
                    text = handle.read()
            except UnicodeDecodeError:
                stop("--replace %s: the file is not text" % path)
            count = text.count(old)
            if count != 1:
                stop("--replace %s: the text to replace occurs %d times, it must occur exactly once" % (path, count))
            with open(target, "w", encoding="utf-8", newline="") as handle:
                handle.write(text.replace(old, new))

        for path in links:
            source = os.path.join(root, path)
            target = os.path.join(copy, path)
            if not os.path.isdir(source):
                stop("--link %s: no such folder in the work tree" % path)
            if os.path.lexists(target):
                stop("--link %s: the copy already holds that path" % path)
            if os.path.dirname(path) and link_at_or_above(copy, os.path.dirname(path)):
                stop("--link %s: the copy of %s holds a link above that path; nothing is written through it"
                     % (path, args.ref))
            os.makedirs(os.path.dirname(target), exist_ok=True)
            os.symlink(source, target)

        sys.stdout.flush()
        state["starting"] = True
        try:
            state["process"] = subprocess.Popen(command, cwd=copy, stdin=subprocess.DEVNULL, start_new_session=True)
        except OSError as error:
            state["starting"] = False
            stop("cannot run %s: %s" % (command[0], error.strerror or error))
        state["starting"] = False
        if state["pending"] is not None:
            interrupted(state["pending"], None)
        ended = state["process"].wait()
        print("command exit: %d" % ended)
        print("result: PASSED" if ended == 0 else "result: FAILED (exit %d)" % ended)
        code = 0 if ended == 0 else 1
    except OSError as error:
        print("copy_run: %s" % error, file=sys.stderr)
        return 2
    finally:
        if not clear():
            print("copy_run: the copy could not be removed completely (a process that the command left running may "
                  "still write there): %s" % scratch, file=sys.stderr)
    return code


if __name__ == "__main__":
    sys.exit(main())
