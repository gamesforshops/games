#!/usr/bin/env python3
"""Fetch live remittance quotes (UAE->Egypt) and mid-market reference rates, write rates.json.
Only values returned by the providers' own public endpoints are written. Failures leave a provider out."""
import json, sys, time, datetime, urllib.request, urllib.error, urllib.parse

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
GRID = {"AED": [300, 500, 1000, 2000, 3000, 5000, 10000]}

def get(url, tries=5):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            body = ""
            try: body = e.read()[:160].decode("utf-8", "replace")
            except Exception: pass
            last = RuntimeError(f"HTTP {e.code} {body!r}")
            if e.code == 429 and i >= 1: break  # blocked or throttled for this IP: stop early, report it
            time.sleep(8 * (i + 1) if e.code == 429 else 2 + i * 2)
        except Exception as e:
            last = e
            time.sleep(2 + i * 2)
    raise last

def dur_minutes(iso):
    # PT3H10M -> 190
    import re
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m: return None
    d, h, mi, s = (int(x or 0) for x in m.groups())
    return d * 1440 + h * 60 + mi

def now_iso():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def wise_aed(amounts):
    rows = []
    for a in amounts:
        d = get(f"https://wise.com/gateway/v4/comparisons?sourceCurrency=AED&targetCurrency=EGP&sendAmount={a}&sourceCountry=AE&targetCountry=EG")
        p = next((x for x in d.get("providers", []) if x.get("alias") == "wise"), None)
        if not p or not p.get("quotes"): raise RuntimeError("wise: no quote")
        q = p["quotes"][0]
        est = (q.get("deliveryEstimation") or {}).get("duration") or {}
        rows.append({"amount": a, "fee": q["fee"], "rate": q["rate"], "receive": q["receivedAmount"],
                     "minutes": dur_minutes(est.get("max")), "at": q.get("dateCollected")})
        time.sleep(0.5)
    return rows

def remitly_aed(amounts):
    def est(send):
        u = ("https://api.remitly.io/v3/calculator/estimate?conduit=ARE:AED-EGY:EGP&anchor=SEND"
             f"&amount={send}&purpose=OTHER&customer_segment=UNREGISTERED&strict_promo=false")
        return get(u)["estimate"]
    rows = []
    for total in amounts:
        e0 = est(total)
        fee0 = float(e0["fee"]["total_fee_amount"])
        s = round(total - fee0, 2)
        time.sleep(2)
        e = est(s)
        fee = float(e["fee"]["total_fee_amount"])
        er = e["exchange_rate"]
        base = float(er["base_rate"])
        promo = er.get("promotional_exchange_rate")
        cap = er.get("capped_promotional_exchange_rate_amount")
        row = {"amount": total, "send": s, "fee": fee, "rate": base, "receive": round(s * base, 2),
               "disc_fee": float(e.get("discount", {}).get("fee_discount_amount", 0) or 0), "at": now_iso()}
        if promo and cap:
            promo = float(promo); cap = float(cap)
            sp = min(s, cap)
            row["promo"] = {"rate": promo, "cap": cap,
                            "receive": round(sp * promo + (s - sp) * base, 2),
                            "fee": round(fee - row["disc_fee"], 2)}
        if abs(fee - fee0) > 0.005:
            continue  # fee moved with the amount; skip this grid point instead of guessing
        rows.append(row)
        time.sleep(2)
    return rows

def mid(c):
    d = get(f"https://wise.com/rates/live?source={c}&target=EGP")
    return {"rate": d["value"], "at": datetime.datetime.fromtimestamp(d["time"] / 1000, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "source": "wise.com/rates/live"}

def main():
    out = {"updated": now_iso(), "corridors": {}, "errors": []}
    for c in ("AED", "SAR", "KWD"):
        out["corridors"][c] = {"mid": None, "providers": []}
        try: out["corridors"][c]["mid"] = mid(c)
        except Exception as e: out["errors"].append(f"mid {c}: {e}")
    for name, fn in (("wise", wise_aed), ("remitly", remitly_aed)):
        try:
            rows = fn(GRID["AED"])
            out["corridors"]["AED"]["providers"].append({"id": name, "grid": rows})
        except Exception as e:
            out["errors"].append(f"{name} AED: {e}")
    # keep previous good data for a provider that failed this run (marked with its own timestamps; the app flags stale)
    path = sys.argv[1] if len(sys.argv) > 1 else "rates.json"
    try:
        old = json.load(open(path))
        have = {p["id"] for p in out["corridors"]["AED"]["providers"]}
        for p in old.get("corridors", {}).get("AED", {}).get("providers", []):
            if p["id"] not in have:
                p.setdefault("carried_from", (p["grid"][0].get("at") if p.get("grid") else None) or old.get("updated"))
                out["corridors"]["AED"]["providers"].append(p)
    except Exception:
        pass
    if not out["corridors"]["AED"]["providers"] and not any(c["mid"] for c in out["corridors"].values()):
        print("nothing fetched", out["errors"]); sys.exit(1)
    json.dump(out, open(path, "w"), ensure_ascii=False, indent=1)
    print("ok", out["updated"], out["errors"])

main()
