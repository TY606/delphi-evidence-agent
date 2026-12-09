"""Entry point: python main.py <command> ...

Implementation lives in src/delphi_agent/ (client.py, cli.py, evidence.py).
This file only wires the package onto sys.path and re-exports the public API
so existing imports (`from main import DelphiEvidenceClient`) keep working.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from delphi_agent.cli import main  # noqa: E402
from delphi_agent.client import DelphiAPIError, DelphiEvidenceClient, EvidenceItem  # noqa: E402

__all__ = ["DelphiEvidenceClient", "DelphiAPIError", "EvidenceItem", "main"]

if __name__ == "__main__":
    raise SystemExit(main())
