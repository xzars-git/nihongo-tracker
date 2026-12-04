"""Applied-jobs log. Plain list on this PC (data/jobs/jobs.json, gitignored); the site gets an encrypted copy (data/jobs-enc.json),
opened on jobs.html with a passphrase kept in %LOCALAPPDATA%/NihongoSync/jobs.key (never in the repo).

  python -I scripts/jobs.py add "<company>" "<role>" "<city>" "<via>" ["<note>"] ["<link>"]   today's date, status "applied"
  python -I scripts/jobs.py status <n> "<status>" ["<note>"]                        n = number shown by list
  python -I scripts/jobs.py link <n> "<url>"                                         job ad / application page
  python -I scripts/jobs.py list
  python -I scripts/jobs.py seal                                                    rewrite data/jobs-enc.json only
"""
import base64, datetime as dt, hashlib, json, os, secrets, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shadow import seal, ITER  # same AES-256-GCM + PBKDF2 as the shadowing scripts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAIN = os.path.join(ROOT, "data", "jobs", "jobs.json")
ENC = os.path.join(ROOT, "data", "jobs-enc.json")
KEYFILE = os.path.join(os.environ.get("LOCALAPPDATA", ""), "NihongoSync", "jobs.key")


def load(): return json.load(open(PLAIN, encoding="utf-8")) if os.path.exists(PLAIN) else []


def save(jobs):
    os.makedirs(os.path.dirname(PLAIN), exist_ok=True)
    open(PLAIN, "w", encoding="utf-8", newline="\n").write(json.dumps(jobs, ensure_ascii=False, indent=1))
    if not os.path.exists(KEYFILE): sys.exit(f"Missing passphrase file: {KEYFILE}")
    pw = open(KEYFILE, encoding="utf-8").read().strip()
    old = json.load(open(ENC, encoding="utf-8")) if os.path.exists(ENC) else {}
    salt = base64.b64decode(old["salt"]) if "salt" in old else secrets.token_bytes(16)
    box = seal(hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, ITER, 32), jobs)
    out = json.dumps({"v": 1, "iter": ITER, "salt": base64.b64encode(salt).decode(), **box}, indent=1)
    if old != json.loads(out): open(ENC, "w", encoding="utf-8", newline="\n").write(out)


def show(jobs):
    for i, j in enumerate(jobs, 1): print(f"{i:>3}. {j['date']}  {j['status']:<10} {j['company']} | {j['role']}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # company names like "Bitė" crash the Windows console codepage
    a, jobs = sys.argv[1:], load()
    if a[:1] == ["add"] and len(a) >= 5:
        jobs.append({"date": dt.date.today().isoformat(), "company": a[1], "role": a[2], "city": a[3], "via": a[4], "status": "applied", "note": a[5] if len(a) > 5 else "", "link": a[6] if len(a) > 6 else ""})
    elif a[:1] == ["status"] and len(a) >= 3:
        j = jobs[int(a[1]) - 1]; j["status"] = a[2]
        if len(a) > 3: j["note"] = a[3]
    elif a[:1] == ["link"] and len(a) == 3:
        if not a[2].startswith(("https://", "http://")): sys.exit("Link must start with https://")
        jobs[int(a[1]) - 1]["link"] = a[2]
    elif a[:1] == ["list"]: show(jobs); sys.exit()
    elif a[:1] != ["seal"]: sys.exit(__doc__)
    save(jobs); show(jobs)
