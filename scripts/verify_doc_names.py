"""Validate new managed document destinations; historical paths stay untouched."""
import re
import sys
from datetime import date


def valid(path):
    if not path.startswith("docs/records/") or not path.lower().endswith(".md"):
        return True
    match = re.fullmatch(r"docs/records/(?:PRD|ADR|SPEC|TEST|HANDOFF|RELEASE)-[A-Z][A-Z0-9]*-[1-9]\d*-[\w]+(?:-[\w]+)*-(\d{4}-\d{2}-\d{2})\.md", path)
    if not match:
        return False
    try:
        date.fromisoformat(match[1])
    except ValueError:
        return False
    return True


if __name__ == "__main__":
    paths = sys.stdin.buffer.read().decode("utf-8").split("\0")
    invalid = [path for path in paths if not valid(path)]
    for path in invalid:
        print("Invalid document name:", repr(path))
    raise SystemExit(bool(invalid))
