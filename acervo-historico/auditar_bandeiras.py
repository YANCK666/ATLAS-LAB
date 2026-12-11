"""Inventory existing flag references without claiming image availability."""
import json
from pathlib import Path
from collections import Counter
def audit(rows):
    counts=Counter(r[0] for r in rows)
    missing=[r for r in rows if not r[2]]
    return {"records":len(rows),"entities":len(counts),"dated":len(rows)-len(missing),"undated":len(missing),"by_entity":dict(counts),"pending":[{"entity":r[0],"file":r[1],"source":r[4]} for r in missing]}
if __name__=="__main__":
    root=Path(__file__).parent
    report=audit(json.loads((root/"simbolos-index.json").read_text(encoding="utf-8"))["rows"])
    print(json.dumps(report,ensure_ascii=False,separators=(",",":")))
