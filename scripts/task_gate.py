"""Count attempts per task across linked worktrees; never publish or delete."""
import argparse
import re
import sqlite3
import subprocess
from contextlib import closing
from pathlib import Path


def transition(database, task, action):
    with closing(sqlite3.connect(database, timeout=10)) as connection, connection:
        connection.execute("BEGIN IMMEDIATE")
        connection.execute("CREATE TABLE IF NOT EXISTS tasks (task TEXT PRIMARY KEY, attempts INTEGER, state TEXT)")
        row = connection.execute("SELECT attempts, state FROM tasks WHERE task=?", (task,)).fetchone()
        attempts, state = row or (0, "READY")
        if action == "start" and state == "READY" and attempts < 3:
            attempts, state = attempts + 1, "RUNNING"
        elif action == "fail" and state == "RUNNING":
            state = "BLOCKED" if attempts >= 3 else "READY"
        elif action == "pass" and state == "RUNNING":
            state = "LOCAL_PASS"
        elif action == "block" and state in {"READY", "RUNNING"}:
            state = "BLOCKED"
        elif action == "status":
            return attempts, state
        else:
            raise ValueError(f"{task}: cannot {action} from {state} (attempts={attempts})")
        connection.execute("INSERT OR REPLACE INTO tasks VALUES (?, ?, ?)", (task, attempts, state))
        return attempts, state


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("task")
    parser.add_argument("action", choices=("status", "start", "fail", "pass", "block"))
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Z][A-Z0-9]*-[1-9][0-9]*", args.task):
        parser.error("Use the assigned project task ID, e.g. OPS-42")
    git_dir = subprocess.check_output(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], text=True).strip()
    try:
        attempts, state = transition(Path(git_dir) / "orca-task-gates.sqlite", args.task, args.action)
    except ValueError as error:
        parser.exit(2, f"{error}\n")
    print(f"{args.task} attempts={attempts}/3 state={state}")
    return int(state == "BLOCKED")


if __name__ == "__main__":
    raise SystemExit(main())
