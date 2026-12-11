"""Extract provisional date evidence without overwriting the historical index."""
import json, re, pathlib
ROOT = pathlib.Path(__file__).parent
def recover(rows):
    out = []
    for row in rows:
        if row[2]: continue
        m = re.search(r'\((\d{4})\s*[-–—]\s*(\d{4})\)', row[1])
        if m and 0 < int(m[1]) < int(m[2]):
            out.append(dict(entity=row[0], file=row[1], from_year=int(m[1]), to_year=int(m[2]), precision="year", status="candidate", source=row[4], evidence="filename"))
    return out
if __name__ == "__main__":
    rows = json.loads((ROOT / "simbolos-index.json").read_text(encoding="utf-8"))["rows"]
    result = recover(rows)
    assert all(x["from_year"] < x["to_year"] for x in result)
    (ROOT / "datas-candidatas.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(result)} candidates / {len(rows)} records")
