"""Checks that the SEO system works. Usage:  python check_seo.py [school-slug]
Needs both servers running: Django on 8000 and Next.js on 3000. Uses only the Python standard library."""
import json, re, sys, urllib.request, urllib.error

BACKEND = 'http://127.0.0.1:8000'
SITE = 'http://localhost:3000'
slug = sys.argv[1] if len(sys.argv) > 1 else 'big-apple-nursery-school-delhi'
results = []

def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'seo-check'}), timeout=20) as r:
            return r.status, r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, ''
    except Exception as e:  # noqa: BLE001
        return 0, str(e)

def check(name, ok, detail=''):
    results.append(ok)
    print(('PASS  ' if ok else 'FAIL  ') + name + (f'  ->  {detail}' if detail else ''))

# 1. backend SEO data
st, body = get(f'{BACKEND}/api/schools/{slug}/seo')
data = {}
try:
    data = json.loads(body).get('data', {})
except Exception:  # noqa: BLE001
    pass
check('1. Backend returns SEO for the school', st == 200 and bool(data.get('title')), data.get('title', f'status {st}'))

# 2. school page shows exactly that title
st, html = get(f'{SITE}/schools/{slug}')
m = re.search(r'<title[^>]*>(.*?)</title>', html, re.S)
page_title = re.sub(r'\s+', ' ', m.group(1)).strip() if m else ''
page_title = page_title.replace('&amp;', '&').replace('&#x27;', "'")
check('2. School page <title> matches the backend title', st == 200 and page_title == data.get('title'), page_title or f'status {st}')

d = re.search(r'<meta name="description" content="(.*?)"', html, re.S)
check('3. School page meta description matches', bool(d) and d.group(1).replace('&amp;', '&') == data.get('description'), (d.group(1)[:80] if d else 'no description tag'))
check('4. Canonical link present', 'rel="canonical"' in html)
check('5. JSON-LD (structured data) present', 'application/ld+json' in html)

# 6. sitemap
st, xml = get(f'{SITE}/sitemap.xml')
urls = re.findall(r'<loc>(.*?)</loc>', xml)
check('6. sitemap.xml lists schools', st == 200 and len([u for u in urls if '/schools/' in u]) > 0, f'{len(urls)} urls')
check('7. This school is in the sitemap', any(u.endswith('/schools/' + slug) for u in urls))
check('8. Static pages in the sitemap (/about, /terms)', any(u.endswith('/about') for u in urls) and any(u.endswith('/terms') for u in urls))

# 9. robots
st, robots = get(f'{SITE}/robots.txt')
check('9. robots.txt blocks /admin and names the sitemap', 'Disallow: /admin' in robots and 'Sitemap:' in robots)

print(f'\n{sum(results)} of {len(results)} checks passed')
sys.exit(0 if all(results) else 1)