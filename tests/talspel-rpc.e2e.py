import json, sys, requests
from concurrent.futures import ThreadPoolExecutor
URL = "https://elzqxtrncamxiymbjqio.supabase.co/rest/v1/rpc/talspel"
ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVsenF4dHJuY2FteGl5bWJqcWlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3MDAwNTEsImV4cCI6MjA4MzI3NjA1MX0.5jAZqeqOvc9ofSfmfnyJLPXfiEYO-d1MQtpr-JqrL5A"
def token(who):
    st = json.load(open(f"/tmp/browser/talspel/state_{who}.json"))
    return json.loads(st["origins"][0]["localStorage"][0]["value"])["access_token"]
TOK = {w: token(w) for w in ("teacher", "elev1", "elev2")}
def rpc(who, a, k="", v="", n="", r=-1):
    h = {"apikey": ANON, "Content-Type": "application/json"}
    if who: h["Authorization"] = "Bearer " + TOK[who]
    res = requests.post(URL, headers=h, json={"a": a, "k": k, "v": v, "n": n, "r": r}, timeout=30)
    try: body = res.json()
    except Exception: body = res.text
    return res.status_code, body, res.text
def ok(who, *a, **kw):
    s, b, _ = rpc(who, *a, **kw); assert s == 200, (who, a, kw, s, b); return b
def no(who, *a, expect=None, **kw):
    s, b, _ = rpc(who, *a, **kw); assert s != 200, (who, a, kw, "unexpectedly allowed", b)
    msg = b.get("message", "") if isinstance(b, dict) else str(b)
    if expect: assert expect in msg, (who, a, msg)
    return msg
n = [0]
def done(text): n[0] += 1; print(f"check {n[0]} ok: {text}")
def team(state, name): return next(t for t in state["teams"] if t["name"] == name)

if sys.argv[1] == "pending":
    s, b, _ = rpc(None, "create"); assert s in (401, 403, 404), (s, b); done(f"utloggad nekas (HTTP {s})")
    no("elev1", "create", expect="inte godkänt"); no("elev1", "join", k="ABCDEFGH", v="2111", n="X", expect="inte godkänt")
    done("ej godkänt konto kan varken skapa eller ansluta"); sys.exit()

no("elev1", "create", expect="Lärarbehörighet"); done("elev kan inte skapa rum")
K = ok("teacher", "create")["code"]; assert len(K) == 8; done("lärare skapar rum med 8 tecken")
try:
    no("elev1", "read", k=K, expect="Anslut med namn"); done("elev utanför rummet kan inte läsa det")
    for a in ("show", "next", "finish", "close", "remove", "send"):
        no("elev1", a, k=K, v="1", r=0)
    done("elev utanför rummet kan inte styra, stänga, ta bort eller svara")
    no("elev1", "join", k="ZZZZZZZZ", v="2111", n="Lo", expect="Kontrollera koden")
    no("elev1", "join", k=K, v="1111", n="Lo", expect="minst två olika"); no("elev1", "join", k=K, v="0123", n="Lo"); no("elev1", "join", k=K, v="12345", n="Lo")
    no("elev1", "join", k=K, v="2111", n="  ", expect="namnet"); no("elev1", "join", k=K, v="2111", n="x" * 43, expect="namnet")
    done("fel kod, ogiltiga starttal och ogiltiga namn avvisas")
    no("teacher", "join", k=K, v="2111", n="Läraren", expect="stängd"); no("teacher", "show", k=K, r=0); done("läraren kan inte gå med som lag eller visa tomt rum")
    with ThreadPoolExecutor(4) as ex:
        res = list(ex.map(lambda x: rpc(*x[0], **x[1]), [(("elev1", "join"), dict(k=K, v="2111", n="Lo & Kim")), (("elev2", "join"), dict(k=K, v="1004", n="Alva")),
                                                      (("elev1", "join"), dict(k=K, v="2111", n="Lo & Kim")), (("elev2", "join"), dict(k=K, v="1004", n="Alva"))]))
    assert sorted(r[0] == 200 for r in res) == [False, False, True, True], [r[:2] for r in res]
    done("samtidig anslutning: två lag, dubbla försök ger exakt ett lag per konto")
    s1 = ok("elev1", "read", k=K); assert len(s1["teams"]) == 2 and not s1["host"]
    assert team(s1, "Lo & Kim")["nums"] == ["2111"] and team(s1, "Lo & Kim")["mine"] and team(s1, "Alva")["nums"] == [] and not team(s1, "Alva")["mine"]
    _, _, raw = rpc("elev1", "read", k=K); assert "1004" not in raw
    st = ok("teacher", "read", k=K); assert st["host"] and all(t["nums"] == [] for t in st["teams"])
    done("starttal från andra lag saknas i svaret före visning (elev och lärare)")
    no("elev1", "show", k=K, r=0, expect="inte tillåten"); no("elev1", "remove", k=K, v=str(team(s1, "Alva")["id"]), r=0, expect="inte tillåten"); no("elev1", "close", k=K, r=0, expect="inte tillåten")
    done("ansluten elev kan inte styra, ta bort lag eller stänga")
    no("teacher", "next", k=K, r=0); no("teacher", "show", k=K, r=3, expect="inte tillåten")
    st = ok("teacher", "show", k=K, r=0); assert st["shown"] and team(st, "Alva")["nums"] == ["1004"]; no("teacher", "show", k=K, r=0)
    done("visa starttalen: kräver rätt varv, visar talen, kan inte dubbelköras")
    chains = {"elev1": ["0999", "8991", "8082", "8532", "6174", "6174", "6174"], "elev2": ["4086", "8172", "7443", "3996", "6264", "4176", "6174"]}
    for rnd in range(1, 8):
        with ThreadPoolExecutor(2) as ex:
            res = list(ex.map(lambda _: rpc("teacher", "next", k=K, r=rnd - 1), range(2)))
        assert sorted(r[0] == 200 for r in res) == [False, True], [r[:2] for r in res]
        assert ok("teacher", "read", k=K)["round"] == rnd
        if rnd == 1:
            done("dubbelklick på Starta varv ger exakt ett varv")
            no("elev1", "join", k=K, v="2111", n="Sen", expect="stängd")
            no("elev1", "send", k=K, v="123", r=1, expect="Kontrollera sifferordningen"); no("elev1", "send", k=K, v="abc", r=1); no("elev1", "send", k=K, v="999", r=0)
            st = ok("elev1", "send", k=K, v="999", r=1); assert team(st, "Lo & Kim")["nums"] == ["2111", "0999"]
            no("elev1", "send", k=K, v="999", r=1, expect="redan inskickat")
            done("fel svar avvisas, 2111 → 0999 godtas med inledande nolla, omsändning nekas")
            no("teacher", "show", k=K, r=1); done("läraren kan inte visa innan alla svarat")
            with ThreadPoolExecutor(3) as ex:
                res = list(ex.map(lambda _: rpc("elev2", "send", k=K, v="4086", r=1), range(3)))
            assert sorted(r[0] == 200 for r in res) == [False, False, True], [r[:2] for r in res]
            done("samtidig trippelinlämning sparas exakt en gång")
            _, b, raw = rpc("elev1", "read", k=K); assert "4086" not in raw and team(b, "Alva")["ready"] and team(b, "Alva")["nums"] == ["1004"]
            _, b, raw = rpc("teacher", "read", k=K); assert "4086" not in raw and "0999" not in raw
            done("dolda svar från andra lag saknas i svaret tills läraren visar dem")
        else:
            for w in ("elev1", "elev2"): ok(w, "send", k=K, v=chains[w][rnd - 1].lstrip("0") or "0", r=rnd)
        st = ok("teacher", "show", k=K, r=rnd)
        assert team(st, "Alva")["nums"][-1] == chains["elev2"][rnd - 1] and team(st, "Lo & Kim")["nums"][-1] == chains["elev1"][rnd - 1]
        no("elev1", "send", k=K, v="1", r=rnd)
        if rnd < 7: no("teacher", "finish", k=K, r=rnd, expect="Kontrollera att alla")
    done("kedjan 1004 → 4086 → 8172 → 7443 → 3996 → 6264 → 4176 → 6174 går igenom sju varv; avslöjande nekas tills alla nått målet")
    no("teacher", "next", k=K, r=7); no("elev1", "finish", k=K, r=7)
    st = ok("teacher", "finish", k=K, r=7); assert st["done"]; no("teacher", "next", k=K, r=7); no("teacher", "show", k=K, r=7)
    assert ok("elev2", "read", k=K)["done"]; done("inget åttonde varv; avslöjandet låser rummet och syns för eleverna")
    K2 = ok("teacher", "create")["code"]
    try:
        st = ok("elev1", "join", k=K2, v="3524", n="Lo"); no("elev2", "read", k=K2, expect="Anslut"); done("elev i ett rum kan inte läsa ett annat rum")
        no("teacher", "remove", k=K2, v="abc", r=0); ok("teacher", "remove", k=K2, v=str(st["teams"][0]["id"]), r=0)
        no("elev1", "read", k=K2, expect="Anslut"); assert ok("teacher", "read", k=K2)["teams"] == []; done("läraren tar bort ett lag; laget tappar åtkomsten direkt")
    finally:
        assert ok("teacher", "close", k=K2, r=0) == {}
    no("teacher", "read", k=K2, expect="Kontrollera koden"); done("stängt rum finns inte kvar")
finally:
    s, b, _ = rpc("teacher", "read", k=K)
    if s == 200: ok("teacher", "close", k=K, r=b["round"])
no("elev1", "read", k=K, expect="Kontrollera koden"); done("avsluta och radera tar bort rummet för alla")
print("ROOMS", K, K2)
