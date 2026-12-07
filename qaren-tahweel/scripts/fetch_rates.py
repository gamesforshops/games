#!/usr/bin/env python3
"""Fetch live remittance quotes (UAE->Egypt) and mid-market reference rates, write rates.json.
Only values returned by the providers' own public endpoints are written. Failures leave a provider out."""
import json, sys, time, datetime, urllib.request, urllib.error, urllib.parse

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
GRID = {"AED": [300, 500, 1000, 2000, 3000, 5000, 10000]}

def get(url, tries=5, headers=None):
    last = None
    for i in range(tries):
        try:
            h = {"User-Agent": UA, "Accept": "application/json"}
            h.update(headers or {})
            req = urllib.request.Request(url, headers=h)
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

RH = {"Origin": "https://www.remitly.com", "Referer": "https://www.remitly.com/ae/en/egypt", "Accept-Language": "en-US,en;q=0.9", "Sec-Fetch-Site": "same-site", "Sec-Fetch-Mode": "cors"}

REMITLY_FEE_GUESS = 6.0  # only used to pick the send amount; the fee returned by Remitly is what gets stored

def remitly_aed(amounts):
    # Remitly throttles bursts (HTTP 429 NOT_ALLOWED), so go slowly: one call per amount, long waits on 429.
    def est(send):
        u = ("https://api.remitly.io/v3/calculator/estimate?conduit=ARE:AED-EGY:EGP&anchor=SEND"
             f"&amount={send}&purpose=OTHER&customer_segment=UNREGISTERED&strict_promo=false")
        for i in range(3):
            try:
                return get(u, tries=1, headers=RH)["estimate"]
            except RuntimeError as e:
                if "429" not in str(e): raise
                time.sleep(50)
        raise RuntimeError("remitly: throttled (429)")
    rows = []
    t0 = time.time()
    for total in amounts:
        if time.time() - t0 > 17 * 60: break
        s = round(total - REMITLY_FEE_GUESS, 2)
        try:
            e = est(s)
        except Exception:
            continue
        fee = float(e["fee"]["total_fee_amount"])
        if abs(s + fee - total) > 0.01:
            # the fee for the assumed send amount is different: recompute the amount he would actually send, once
            s = round(total - fee, 2)
            try:
                e = est(s)
            except Exception:
                continue
            fee = float(e["fee"]["total_fee_amount"])
            if abs(s + fee - total) > 0.01:
                continue  # still does not add up to the amount he types: skip rather than guess
        er = e["exchange_rate"]
        base = float(er["base_rate"])
        disc = float(e.get("discount", {}).get("fee_discount_amount", 0) or 0)
        row = {"amount": total, "send": s, "fee": fee, "rate": base, "receive": round(s * base, 2),
               "disc_fee": disc, "at": now_iso()}
        promo, cap = er.get("promotional_exchange_rate"), er.get("capped_promotional_exchange_rate_amount")
        if promo and cap:
            promo = float(promo); cap = float(cap)
            sp = min(s, cap)
            row["promo"] = {"rate": promo, "cap": cap, "receive": round(sp * promo + (s - sp) * base, 2),
                            "fee": round(fee - disc, 2)}
        rows.append(row)
        time.sleep(45)
    if not rows: raise RuntimeError("remitly: no quote could be fetched")
    return rows

def mid(c):
    d = get(f"https://wise.com/rates/live?source={c}&target=EGP")
    return {"rate": d["value"], "at": datetime.datetime.fromtimestamp(d["time"] / 1000, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "source": "wise.com/rates/live"}

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "rates.json"
    try:
        old = json.load(open(path))
    except Exception:
        old = {}
    out = {"updated": now_iso(), "corridors": {}, "errors": []}
    for c in ("AED", "SAR", "KWD"):
        out["corridors"][c] = {"mid": None, "providers": []}
        try: out["corridors"][c]["mid"] = mid(c)
        except Exception as e: out["errors"].append(f"mid {c}: {e}")
    old_provs = {p.get("id"): p for p in old.get("corridors", {}).get("AED", {}).get("providers", []) if isinstance(p, dict)}
    # refresh the stalest Remitly amounts first, so a run that hits the time cap still updates what the page shows oldest
    def age_key(a):
        return next((r.get("at") or "" for r in old_provs.get("remitly", {}).get("grid", []) if r.get("amount") == a), "")
    remitly_order = sorted(GRID["AED"], key=age_key)
    for name, fn, amts in (("wise", wise_aed, GRID["AED"]), ("remitly", remitly_aed, remitly_order)):
        try:
            rows = fn(amts)
            prov = {"id": name, "grid": rows}
            # an amount that failed this run must not vanish: keep the previous figure and flag it as carried
            for a in GRID["AED"]:
                if not any(r.get("amount") == a for r in rows):
                    o = next((dict(r) for r in old_provs.get(name, {}).get("grid", []) if r.get("amount") == a), None)
                    if o:
                        o["carried_from"] = o.get("carried_from") or o.get("at")
                        prov["grid"].append(o)
            prov["grid"].sort(key=lambda r: r.get("amount") or 0)
            out["corridors"]["AED"]["providers"].append(prov)
        except Exception as e:
            out["errors"].append(f"{name} AED: {e}")
    # keep previous good data for a provider that failed this run (marked with its own timestamps; the app flags stale)
    try:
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
