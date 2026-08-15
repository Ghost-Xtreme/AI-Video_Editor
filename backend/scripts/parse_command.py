"""Preview how the backend understands an editing command."""

from __future__ import annotations

import json
import sys

from app.editing.command_parser import parse_edit_command


def main() -> int:
    if len(sys.argv) < 2:
        print('Usage: python -m scripts.parse_command "editing command"')
        return 2
    command = " ".join(sys.argv[1:])
    result = parse_edit_command(command)
    print(json.dumps(result.to_public_dict(), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
