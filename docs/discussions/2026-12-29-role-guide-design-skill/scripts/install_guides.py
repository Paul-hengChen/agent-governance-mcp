#!/usr/bin/env python3
import argparse
import filecmp
import fnmatch
import json
import os
import shutil
import subprocess
import sys
import tempfile

DESCRIPTION = """Installs a staged folder of agc role guides into a repository: copies the folder to its place
and names the guides in <repo>/.current/.config.json (roleGuides, and on request laneProtocolAddendum
and architectureMap). Every other key of the config is kept.

Run it on the real repository only after the person has approved the guides and when nobody is in
the middle of a task there. Try --dry-run first: it prints what would be written and writes nothing.

A role is taken from the name of each guide folder: a folder whose name ends in -pm, -architect,
-qa-engineer, -sr-engineer or -code-reviewer and holds a SKILL.md. --role names one by hand.

Which order to use:
- The files stay out of git (git ignores the destination): one run copies the files and sets the
  config.
- The files are committed and the config is a local file that git does not track: the config takes
  effect at once, the files only where they are checked out. So first run with --files-only on a
  branch, commit and merge it; then run again on the merged branch, which then only sets the config.
  The script refuses the one-step form here, except in a clone made by prepare_clone.py.
- The files are committed and the config is tracked too: one run on a branch; both go into the same
  commit.
- The files stay out of git while the config is tracked: refused. Every checkout would read the names
  and only this one would have the files.

--files-only copies the files and neither reads nor writes the config. Use it also for a second
folder that holds no guide (the check scripts, the addendum and the README of a .claude/skills
layout).

A file that is new is copied, with its mode. A file that exists with other content, or a config key
that holds another value, is replaced only with --update. A file that exists only in the destination
is left where it is and listed: this script deletes nothing.

To retire a guide, pass --drop-role ROLE: the role's entry leaves roleGuides, so agc serves that role
its core SOP only. Remove the guide's folder afterwards, the way the repository removes files.

Refused as well, because a guides folder never needs it: a staged folder that holds a link, a .git
folder, or a file whose name looks like a credential or a key (.env*, *secret*, key and keystore
files; *password* and *credential* too, except in the name of a .md file); a --dest in a .git folder
or in .current, where agc keeps its own files; and a config that is reached through a link, which
this script does not write through.

exit 0  installed (or, with --dry-run, nothing stands in the way)
exit 1  refused; nothing was written
exit 2  usage error, or a write failed part-way (the output says how far it got)"""

ROLES = ["code-reviewer", "qa-engineer", "sr-engineer", "architect", "pm"]
SEEDED = ["specs", "design", "research"]
MARKER = "role-guide-clone"
ALWAYS = [".env*", "*secret*", "*.jks", "*.keystore", "*.pfx", "*.p12", "*.pem", "*.key", "keystore.properties",
          "id_rsa*", "id_ed25519*"]
WORDS = ["*password*", "*passwd*", "*credential*"]


def refuse(message):
    print("install_guides: refused: " + message, file=sys.stderr)
    sys.exit(1)


def usage(message):
    print("install_guides: " + message, file=sys.stderr)
    sys.exit(2)


def git(repo, *arguments):
    return subprocess.run(["git", "-C", repo] + list(arguments), capture_output=True, text=True)


def inside(path):
    normal = os.path.normpath(path)
    return not os.path.isabs(path) and normal != "." and not normal.startswith("..") and not path.startswith("~")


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


def staged_trouble(folder):
    links = []
    inner_git = []
    hits = []
    for base, folders, files in os.walk(folder):
        kept = []
        for name in sorted(folders) + sorted(files):
            full = os.path.join(base, name)
            relative = os.path.relpath(full, folder)
            if os.path.islink(full):
                links.append(relative)
            elif name.lower() == ".git":
                inner_git.append(relative)
            elif looks_sensitive(relative):
                hits.append(relative)
            elif name in folders and name != "__pycache__":
                kept.append(name)
        folders[:] = kept
    return links, inner_git, hits


def list_files(folder):
    found = []
    for base, folders, files in os.walk(folder):
        folders[:] = sorted(name for name in folders if name != "__pycache__")
        for name in sorted(files):
            if name == ".DS_Store" or name.endswith(".pyc"):
                continue
            found.append(os.path.relpath(os.path.join(base, name), folder))
    return found


def serialise(conf, raw):
    for indent in (2, 4, "\t"):
        for tail in ("\n", ""):
            if json.dumps(conf, indent=indent, ensure_ascii=False) + tail == raw:
                return indent, tail
    return None, None


def main():
    parser = argparse.ArgumentParser(description=DESCRIPTION, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--staging", required=True, help="the staged folder whose content is installed")
    parser.add_argument("--repo", required=True, help="the root of the repository's work tree")
    parser.add_argument("--dest", required=True, help="where the folder goes, relative to the repository root")
    parser.add_argument("--role", action="append", default=[], metavar="ROLE=PATH",
                        help="name one guide by hand; PATH is relative to the repository root; repeatable")
    parser.add_argument("--drop-role", action="append", default=[], metavar="ROLE",
                        help="take this role's entry out of roleGuides; repeatable")
    parser.add_argument("--addendum", metavar="PATH", help="set laneProtocolAddendum to this path (relative to the root)")
    parser.add_argument("--architecture-map", metavar="PATH", help="set architectureMap to this path (relative to the root)")
    parser.add_argument("--files-only", action="store_true", help="copy the files; leave the config alone")
    parser.add_argument("--update", action="store_true", help="allow files and config values that exist to be replaced")
    parser.add_argument("--reformat", action="store_true",
                        help="allow the config to be rewritten with 2-space indentation when its own layout is not recognised")
    parser.add_argument("--dry-run", action="store_true", help="print what would be written and write nothing")
    args = parser.parse_args()

    staging = os.path.abspath(args.staging)
    repo = os.path.abspath(args.repo)
    if not os.path.isdir(staging):
        usage("%s is not a folder" % staging)
    top = git(repo, "rev-parse", "--show-toplevel")
    if top.returncode != 0:
        usage("%s is not a git work tree" % repo)
    if os.path.realpath(top.stdout.strip()) != os.path.realpath(repo):
        usage("--repo must be the root of the work tree (%s)" % top.stdout.strip())
    for label, value in (("--dest", args.dest), ("--addendum", args.addendum), ("--architecture-map", args.architecture_map)):
        if value is not None and not inside(value):
            usage("%s must be a path relative to the repository root and inside it" % label)
    if args.files_only and (args.role or args.addendum or args.architecture_map or args.drop_role):
        usage("--files-only leaves the config alone; drop --role, --drop-role, --addendum and --architecture-map")
    for role in args.drop_role:
        if role not in ROLES:
            usage("--drop-role takes a role out of %s" % ", ".join(sorted(ROLES)))
    dest_rel = os.path.normpath(args.dest)
    dest_posix = dest_rel.replace(os.sep, "/")
    dest = os.path.join(repo, dest_rel)
    real_repo = os.path.realpath(repo)
    real_dest = os.path.realpath(dest)
    if real_dest != real_repo and not real_dest.startswith(real_repo + os.sep):
        refuse("%s leads outside the repository through a link; agc would not read a guide there" % dest_rel)
    git_folders = [os.path.join(repo, ".git")]
    for option in ("--absolute-git-dir", "--git-common-dir"):
        found = git(repo, "rev-parse", option).stdout.strip()
        if found:
            git_folders.append(found if os.path.isabs(found) else os.path.join(repo, found))
    if any(part.lower() == ".git" for part in dest_posix.split("/")) or any(within(folder, dest) for folder in git_folders):
        refuse("--dest lies in a .git folder; nothing is installed there")
    if dest_posix.split("/")[0].lower() == ".current" or within(os.path.join(repo, ".current"), dest):
        refuse("--dest lies in .current, where agc keeps its own files: a file there can replace one of agc's texts")

    config_path = os.path.join(repo, ".current", ".config.json")
    conf = {}
    raw = ""
    indent, tail = 2, ""
    if os.path.isfile(config_path):
        with open(config_path, encoding="utf-8") as handle:
            raw = handle.read()
        try:
            conf = json.loads(raw)
        except ValueError as error:
            if not args.files_only:
                refuse(".current/.config.json is not valid JSON (%s)" % error)
            conf = {}
        if not isinstance(conf, dict):
            if not args.files_only:
                refuse(".current/.config.json does not hold a JSON object")
            conf = {}
    elif not args.files_only:
        refuse("%s does not exist. In a throwaway clone: make the clone with prepare_clone.py, which copies it in. "
               "In the repository itself: agc is not set up there, so tell the person instead of setting it up yourself"
               % os.path.join(".current", ".config.json"))
    if not args.files_only:
        indent, tail = serialise(conf, raw)
        if indent is None:
            if not args.reformat:
                refuse("the layout of .current/.config.json is not plain 2-space, 4-space or tab JSON; "
                       "pass --reformat to let it be rewritten with 2 spaces")
            indent, tail = 2, ("\n" if raw.endswith("\n") else "")

    staged = list_files(staging)
    if not staged:
        refuse("%s holds no file" % staging)
    links, inner_git, hits = staged_trouble(staging)
    if inner_git:
        refuse("the staged folder holds %s; stage the guides in a folder that holds nothing else" % ", ".join(inner_git[:3]))
    if links:
        refuse("the staged folder holds a link (%s). A link is not followed: put the file itself there"
               % ", ".join(links[:5]))
    if hits:
        refuse("%s in the staged folder looks like a credential or a key by its name; a guides folder holds none, "
               "and agc's roles may not read a file named like that" % ", ".join(hits[:5]))

    roles = {}
    wanted = {}
    changed_keys = []
    dropped = []
    if not args.files_only:
        for name in sorted(os.listdir(staging)):
            if not os.path.isfile(os.path.join(staging, name, "SKILL.md")):
                continue
            for role in ROLES:
                if name == role or name.endswith("-" + role):
                    roles[role] = "/".join([dest_posix, name, "SKILL.md"])
                    break
        for item in args.role:
            role, _, path = item.partition("=")
            if role not in ROLES or not path or not inside(path):
                usage("--role takes ROLE=PATH with a role out of %s" % ", ".join(sorted(ROLES)))
            roles[role] = path
        both = sorted(role for role in args.drop_role if role in roles)
        if both:
            usage("%s is staged and named with --drop-role; take its folder out of the staged copy first" % ", ".join(both))
        if not roles and not args.drop_role:
            refuse("no guide found: no folder under %s ends in a role name and holds a SKILL.md "
                   "(to copy a folder without guides, use --files-only)" % staging)
        merged = dict(conf.get("roleGuides")) if isinstance(conf.get("roleGuides"), dict) else {}
        merged.update(roles)
        dropped = sorted(role for role in args.drop_role if role in merged)
        for role in dropped:
            del merged[role]
        wanted["roleGuides"] = merged
        if args.addendum:
            wanted["laneProtocolAddendum"] = args.addendum
        if args.architecture_map:
            wanted["architectureMap"] = args.architecture_map
        for key, value in wanted.items():
            if key in conf and conf[key] != value:
                if key == "roleGuides" and isinstance(conf[key], dict):
                    clash = [role for role in roles if role in conf[key] and conf[key][role] != roles[role]]
                    if clash and not args.update:
                        refuse("roleGuides already names another file for %s; pass --update to replace it" % ", ".join(clash))
                elif not args.update:
                    refuse("%s is already set to %r; pass --update to replace it" % (key, conf[key]))
            if conf.get(key) != value:
                changed_keys.append(key)

    if changed_keys and (os.path.islink(os.path.join(repo, ".current")) or os.path.islink(config_path)):
        refuse(".current/.config.json is reached through a link, and this script does not write through a link. "
               "Copy the files with --files-only, and tell the person which keys to set by hand: %s"
               % ", ".join(changed_keys))

    plan = []
    only_there = []
    if os.path.lexists(dest):
        if not os.path.isdir(dest):
            refuse("%s exists and is not a folder" % dest_rel)
        present = set(list_files(dest))
        for name in staged:
            if name not in present:
                plan.append(("new", name))
            elif not filecmp.cmp(os.path.join(staging, name), os.path.join(dest, name), shallow=False):
                plan.append(("changed", name))
        only_there = sorted(present - set(staged))
    else:
        plan = [("new", name) for name in staged]
    above = os.path.dirname(dest)
    while len(above) > len(repo):
        if os.path.lexists(above) and not os.path.isdir(above):
            refuse("%s is a file, so %s cannot be a folder below it" % (os.path.relpath(above, repo), dest_rel))
        above = os.path.dirname(above)
    for status, name in plan:
        target = os.path.join(dest, name)
        real_parent = os.path.realpath(os.path.dirname(target))
        if os.path.islink(target) or not (real_parent == real_dest or real_parent.startswith(real_dest + os.sep)):
            refuse("%s would be written through a link inside %s; nothing was written"
                   % (os.path.join(dest_rel, name), dest_rel))
        if os.path.isdir(target):
            refuse("%s is a folder in the destination and a file in the staged copy; nothing was written"
                   % os.path.join(dest_rel, name))
        parent = os.path.dirname(target)
        while len(parent) > len(dest):
            if os.path.lexists(parent) and not os.path.isdir(parent):
                refuse("%s is a file in the destination and a folder in the staged copy; nothing was written"
                       % os.path.relpath(parent, repo))
            parent = os.path.dirname(parent)
    differing = [name for status, name in plan if status == "changed"]
    if differing and not args.update:
        refuse("%d file(s) in %s have other content than the staged ones (%s); pass --update to replace them"
               % (len(differing), dest_rel, ", ".join(differing[:5]) + (" ..." if len(differing) > 5 else "")))

    def exists_after(path):
        full = os.path.join(repo, path)
        if os.path.isfile(full) and not os.path.islink(full):
            return True
        rel = os.path.relpath(full, dest)
        return not rel.startswith("..") and rel in staged

    def ignored(path):
        return git(repo, "check-ignore", "-q", "--", path).returncode == 0

    def tracked(path):
        return git(repo, "ls-files", "--error-unmatch", "--", path).returncode == 0

    if not args.files_only:
        for role, path in sorted(roles.items()):
            if not exists_after(path):
                refuse("the guide for %s, %s, would not exist as a regular file after the copy" % (role, path))
        if args.addendum and not exists_after(args.addendum):
            refuse("the addendum %s would not exist after the copy" % args.addendum)
        if args.architecture_map and not os.path.isfile(os.path.join(repo, args.architecture_map)):
            refuse("the architecture map %s is not a file in the repository" % args.architecture_map)

    probe = dest_posix + "/" + staged[0].replace(os.sep, "/")
    dest_ignored = ignored(probe)
    dest_tracked = git(repo, "ls-files", "--", dest_rel).stdout.strip() != ""
    config_tracked = tracked(".current/.config.json")
    git_dir = git(repo, "rev-parse", "--absolute-git-dir").stdout.strip()
    scratch_clone = bool(git_dir) and os.path.isfile(os.path.join(git_dir, MARKER))

    if not args.files_only and changed_keys and not config_tracked and not scratch_clone:
        newly = [path for role, path in sorted(roles.items())
                 if not (isinstance(conf.get("roleGuides"), dict) and conf["roleGuides"].get(role) == path)]
        if args.addendum and conf.get("laneProtocolAddendum") != args.addendum:
            newly.append(args.addendum)
        pending = [path for path in newly if not ignored(path) and not tracked(path)]
        if pending:
            refuse("%s would be named in the config before it is committed. The config is a local file that takes "
                   "effect at once, while an uncommitted file exists only on the branch you are on: commit the files "
                   "first (run with --files-only on a branch, commit, merge), then run this again on the merged "
                   "branch to set the config. When the files are to stay out of git instead, have git ignore the "
                   "folder first (a line in the repository's own .git/info/exclude) and run this again"
                   % ", ".join(pending[:3]))

    warnings = []
    if not args.files_only and config_tracked:
        named = sorted(set(roles.values()) | ({args.addendum} if args.addendum else set()))
        unshared = [path for path in named if ignored(path) and not tracked(path)]
        if unshared:
            text = ("the config is tracked, so every checkout of this repository reads these names, but git ignores %s: "
                    "only this checkout would have the file, and every other one would get a warning in place of the "
                    "guide. With a tracked config the guides are committed too" % ", ".join(unshared[:3]))
            if changed_keys:
                refuse(text)
            warnings.append(text)
    if dest_ignored:
        ticket_dir = conf.get("ticketDir") if isinstance(conf.get("ticketDir"), str) and conf.get("ticketDir") else "docs/tickets"
        seeded = SEEDED + [ticket_dir.strip("/")]
        under_seeded = any(dest_posix == folder or dest_posix.startswith(folder + "/") for folder in seeded)
        if conf.get("knowledge") != "local":
            warnings.append("git ignores %s and the config does not set knowledge to local: "
                            "a new lane will not get these files" % dest_rel)
        elif not under_seeded:
            warnings.append("git ignores %s but it is not under a path agc copies into a new lane (%s): "
                            "a new lane will not get these files" % (dest_rel, ", ".join(SEEDED + ["the ticket folder"])))
    elif not dest_tracked:
        warnings.append("git neither tracks nor ignores %s: it shows as untracked until it is committed, "
                        "and a lane gets it only once it is on the lane's base" % dest_rel)
    if dest_posix == ".claude/skills" or dest_posix.endswith("/.claude/skills"):
        loose = sorted(name for name in os.listdir(staging)
                       if name != ".DS_Store" and not os.path.isfile(os.path.join(staging, name, "SKILL.md")))
        if loose:
            warnings.append(".claude/skills should hold skill folders only, but the staged folder also holds %s: "
                            "stage those in a second folder and copy it with --files-only" % ", ".join(loose))
        if not args.files_only and conf.get("host") != "claude-code":
            warnings.append("host is not claude-code in the config: agc pastes these guides like any other path")
    home_skills = os.path.join(os.path.expanduser("~"), ".claude", "skills")
    for name in sorted(os.listdir(staging)):
        if os.path.isfile(os.path.join(staging, name, "SKILL.md")) and os.path.isdir(os.path.join(home_skills, name)):
            warnings.append("a personal skill named %s exists; on Claude Code it wins over a project skill of that name" % name)
    if args.architecture_map and git(repo, "cat-file", "-e", "HEAD:" + args.architecture_map).returncode != 0:
        warnings.append("%s is not in the last commit of the checked-out branch" % args.architecture_map)
    if differing and dest_ignored:
        warnings.append("a lane that is already running keeps its own snapshot of these files; "
                        "refresh a file there with agc feature reseed <file>, run in that lane")

    print("repository: %s" % repo)
    print("destination: %s (%s)" % (dest_rel, "ignored by git" if dest_ignored else ("tracked" if dest_tracked else "untracked")))
    for status, name in plan:
        print("  %-7s %s" % (status, name))
    if not plan:
        print("  every file is already in place")
    for name in only_there:
        print("  left    %s  (only in the destination)" % name)
    if args.files_only:
        print("config: not touched (--files-only)")
    for key in ("roleGuides", "laneProtocolAddendum", "architectureMap"):
        if key in wanted:
            note = " (the config is tracked: commit it with the files)" if config_tracked and key in changed_keys else ""
            print("config: %s %s%s" % (key, "set" if key in changed_keys else "already set", note))
            if key == "roleGuides":
                for role, path in sorted(roles.items()):
                    print("  %s -> %s" % (role, path))
                for role in dropped:
                    print("  %s dropped (was %s)" % (role, conf["roleGuides"][role]))
            else:
                print("  %s" % wanted[key])
    for warning in warnings:
        print("warning: " + warning)

    if args.dry_run:
        print("result: DRY RUN (nothing written)")
        return 0

    written = 0
    temporary = None
    try:
        for status, name in plan:
            target = os.path.join(dest, name)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copyfile(os.path.join(staging, name), target)
            shutil.copymode(os.path.join(staging, name), target)
            written += 1
        if changed_keys:
            for key in changed_keys:
                conf[key] = wanted[key]
            handle_number, temporary = tempfile.mkstemp(prefix=".config.json.", dir=os.path.dirname(config_path))
            with os.fdopen(handle_number, "w", encoding="utf-8") as handle:
                handle.write(json.dumps(conf, indent=indent, ensure_ascii=False) + tail)
            os.chmod(temporary, os.stat(config_path).st_mode & 0o777)
            os.replace(temporary, config_path)
    except OSError as error:
        if temporary and os.path.lexists(temporary):
            os.remove(temporary)
        print("install_guides: stopped while writing: %s. %d of %d files were written before that, and the config "
              "was not changed; put the cause right and run this again with --update" % (error, written, len(plan)),
              file=sys.stderr)
        return 2
    print("result: INSTALLED (%d files written, %d config keys changed)" % (len(plan), len(changed_keys)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
