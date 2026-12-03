#!/usr/bin/env python3
"""V11 渲染前静态红线校验脚本（对齐 04.5 与 07 规范）."""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIRS = [ROOT / "src/assets/scientific", ROOT / "src/assets/chapter", ROOT / "src/annot"]
HEX_RE = re.compile(r"['\"]#[0-9a-fA-F]{3,8}['\"]")
FORBIDDEN_HOOKS = ["useCurrentFrame", "useState", "useEffect", "Math.random", "Date.now"]
EXPORT_COMP_RE = re.compile(r"export\s+(?:const|function)\s+([A-Z][A-Za-z0-9_]*)")


def scan():
    counts = {k: 0 for k in FORBIDDEN_HOOKS}
    counts["hex_literals"] = 0
    violations = []
    exports = defaultdict(list)

    for base in ASSET_DIRS:
        if not base.exists():
            continue
        for f in sorted(base.rglob("*.ts*")):
            text_raw = f.read_text(encoding="utf-8", errors="replace")
            text = re.sub(r"/\*[\s\S]*?\*/", "", text_raw)
            text = re.sub(r"//.*$", "", text, flags=re.MULTILINE)
            rel = str(f.relative_to(ROOT))
            for token in FORBIDDEN_HOOKS:
                hits = len(re.findall(rf"\b{re.escape(token)}\b", text))
                if hits:
                    counts[token] += hits
                    violations.append(f"{rel}: forbidden `{token}` x{hits}")
            hex_hits = HEX_RE.findall(text)
            if hex_hits:
                counts["hex_literals"] += len(hex_hits)
                violations.append(f"{rel}: hardcoded hex {hex_hits}")
            if f.suffix == ".tsx":
                for name in EXPORT_COMP_RE.findall(text):
                    exports[name].append(rel)

    dup_exports = {k: v for k, v in exports.items() if len(v) > 1}
    counts["duplicate_exports"] = len(dup_exports)
    for k, paths in dup_exports.items():
        violations.append(f"duplicate export `{k}` in {paths}")

    report = {
        "passed": len(violations) == 0,
        "counts": counts,
        "violations": violations,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    sys.exit(scan())
