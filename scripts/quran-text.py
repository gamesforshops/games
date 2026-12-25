import json, os, sys, time, urllib.request

BASE = 'https://api.quran.com/api/v4/quran/verses/uthmani'
OUT = 'quran/text'

UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

def get(u):
    for i in range(5):
        try:
            req = urllib.request.Request(u, headers={'User-Agent': UA, 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:
            print('retry', u, e, flush=True)
            time.sleep(2)
    raise SystemExit('fetch failed ' + u)

def arr(js):
    return [{'s': int(v['verse_key'].split(':')[0]),
             'a': int(v['verse_key'].split(':')[1]),
             't': v['text_uthmani']} for v in js['verses']]

def main():
    os.makedirs(OUT, exist_ok=True)
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    for n in range(1, 115):
        if limit and n > limit:
            break
        json.dump(arr(get(BASE + '?chapter_number=%d' % n)),
                  open('%s/s%d.json' % (OUT, n), 'w'), ensure_ascii=False)
    for n in range(1, 31):
        if limit and n > limit:
            break
        json.dump(arr(get(BASE + '?juz_number=%d' % n)),
                  open('%s/j%d.json' % (OUT, n), 'w'), ensure_ascii=False)
    print('text files', len(os.listdir(OUT)), flush=True)

main()
