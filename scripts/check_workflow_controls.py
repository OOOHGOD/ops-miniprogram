"""Offline smoke test for the governance gates."""
import tempfile
from pathlib import Path

from task_gate import transition
from verify_doc_names import valid


def expect_denied(database, task, action):
    try:
        transition(database, task, action)
    except ValueError:
        return
    raise AssertionError(f"Unexpectedly accepted {action}")


with tempfile.TemporaryDirectory() as temp:
    database = Path(temp) / "test.sqlite"
    for attempt in range(1, 4):
        assert transition(database, "OPS-1", "start") == (attempt, "RUNNING")
        expect_denied(database, "OPS-1", "start")
        expected = "BLOCKED" if attempt == 3 else "READY"
        assert transition(database, "OPS-1", "fail") == (attempt, expected)
    expect_denied(database, "OPS-1", "start")
    assert transition(database, "OPS-2", "start") == (1, "RUNNING")
    assert transition(database, "OPS-2", "pass") == (1, "LOCAL_PASS")
    assert transition(database, "OPS-3", "block") == (0, "BLOCKED")
assert valid("docs/records/ADR-OPS-42-巡检时限-2026-12-31.md")
assert not valid("docs/records/ADR-OPS-42-巡检时限-2026-02-30.md")
assert not valid("docs/records/最终版2.md")
print("PASS: retry budget, terminal states, document names")
