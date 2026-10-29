"""Smart school search for GurukulGateway.

What it does (no database extension needed, pure Python):
  * typo tolerance          "banglore", "dehardun", "kendriy vidyalay"  ->  Bangalore, Dehradun, Kendriya Vidyalaya
  * sound-alike matching    "dilli"/"delhi", "bombay"/"mumbai", "skool"/"school"
  * any Indian script       Hindi/Marathi, Bengali, Punjabi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam
                            are converted to English letters first, then matched like normal text
  * knows what you typed    school name, locality (area), city, state, board or school type
  * "did you mean"          when the text only matches through spelling correction

Only the small search index (name, area, city, state, boards) is kept in memory (rebuilt when schools change).
The full school records are never loaded by the search.
"""
from __future__ import annotations

import re
import threading
import time
import unicodedata
from collections import Counter, defaultdict
from functools import lru_cache

# ----------------------------------------------------------------------------- settings you may tune
MIN_SCORE = 0.55          # a school must score at least this to be listed
MAX_RANKED = 600          # most schools one search can return
REFRESH_CHECK_SECONDS = 15  # how often we check the database for changed schools
STOP_WORDS = {'school', 'schools', 'the', 'of', 'in', 'near', 'at', 'for', 'and', 'best', 'top', 'me', 'my', 'nearby', 'around',
              'a', 'an', 'to', 'from', 'with'}
FIELD_WEIGHT = {'name': 1.0, 'area': 0.95, 'city': 0.93, 'state': 0.90, 'board': 0.88, 'type': 0.85}

# ----------------------------------------------------------------------------- spelling variants (edit freely)
# canonical spelling -> other spellings people use. Matching treats all of them as the same word.
ALIAS_GROUPS = {
    'bengaluru': ['bangalore', 'bangaluru', 'bengalooru', 'blr'],
    'mumbai': ['bombay'], 'kolkata': ['calcutta'], 'chennai': ['madras'], 'gurugram': ['gurgaon'], 'pune': ['poona'],
    'vadodara': ['baroda'], 'thiruvananthapuram': ['trivandrum'], 'kochi': ['cochin'], 'mysuru': ['mysore'],
    'mangaluru': ['mangalore'], 'varanasi': ['banaras', 'benares', 'kashi'], 'prayagraj': ['allahabad'],
    'puducherry': ['pondicherry', 'pondy'], 'visakhapatnam': ['vizag', 'vishakhapatnam', 'vishakapatnam'],
    'uttarakhand': ['uttaranchal'], 'odisha': ['orissa'], 'delhi': ['dilli'], 'shimla': ['simla'],
    'ahmedabad': ['amdavad'], 'lucknow': ['lakhnau'], 'panaji': ['panjim'], 'tiruchirappalli': ['trichy', 'tiruchi'],
    'coimbatore': ['kovai'], 'thrissur': ['trichur'], 'kozhikode': ['calicut'], 'belagavi': ['belgaum'],
    'hubballi': ['hubli'], 'kalaburagi': ['gulbarga'], 'chhattisgarh': ['chattisgarh', 'chhatisgarh'],
    'telangana': ['telengana'], 'dehradun': ['dehra'], 'ernakulam': ['eranakulam'], 'jalandhar': ['jullundur'],
    'shivamogga': ['shimoga'], 'ballari': ['bellary'], 'tumakuru': ['tumkur'], 'vijayapura': ['bijapur'],
    'nashik': ['nasik'], 'kanpur': ['cawnpore'], 'thane': ['thana'], 'navi': ['new'],
    'saint': ['st', 'sant'], 'vidyalaya': ['vidyalay', 'vidhyalaya', 'vidyalya'], 'kendriya': ['kendriy', 'kendra'],
    'mandir': ['mandeer'], 'international': ['intl', 'internatonal'], 'public': ['pub'],
    'convent': ['kanvent'], 'academy': ['akademi', 'acadamy'],
}
_ALIAS = {}
for _canon, _alts in ALIAS_GROUPS.items():
    _ALIAS[_canon] = _canon
    for _a in _alts:
        _ALIAS[_a] = _canon

# Common native-script words that automatic transliteration would spell oddly. native word -> English.
NATIVE_WORDS = {
    # Hindi / Marathi (Devanagari)
    'दिल्ली': 'delhi', 'नई': 'new', 'मुंबई': 'mumbai', 'मुम्बई': 'mumbai', 'महाराष्ट्र': 'maharashtra', 'पुणे': 'pune',
    'उत्तर': 'uttar', 'प्रदेश': 'pradesh', 'मध्य': 'madhya', 'राजस्थान': 'rajasthan', 'गुजरात': 'gujarat', 'हरियाणा': 'haryana',
    'पंजाब': 'punjab', 'बिहार': 'bihar', 'झारखंड': 'jharkhand', 'उत्तराखंड': 'uttarakhand', 'उत्तराखण्ड': 'uttarakhand',
    'हिमाचल': 'himachal', 'कर्नाटक': 'karnataka', 'केरल': 'kerala', 'तमिलनाडु': 'tamil nadu', 'तेलंगाना': 'telangana',
    'आंध्र': 'andhra', 'ओडिशा': 'odisha', 'उड़ीसा': 'odisha', 'बंगाल': 'bengal', 'पश्चिम': 'west', 'असम': 'assam',
    'छत्तीसगढ़': 'chhattisgarh', 'गोवा': 'goa', 'जम्मू': 'jammu', 'कश्मीर': 'kashmir', 'चंडीगढ़': 'chandigarh',
    'बेंगलुरु': 'bengaluru', 'बैंगलोर': 'bangalore', 'बंगलौर': 'bangalore', 'कोलकाता': 'kolkata', 'चेन्नई': 'chennai',
    'हैदराबाद': 'hyderabad', 'अहमदाबाद': 'ahmedabad', 'जयपुर': 'jaipur', 'लखनऊ': 'lucknow', 'कानपुर': 'kanpur',
    'नागपुर': 'nagpur', 'इंदौर': 'indore', 'भोपाल': 'bhopal', 'पटना': 'patna', 'रांची': 'ranchi', 'देहरादून': 'dehradun',
    'शिमला': 'shimla', 'वाराणसी': 'varanasi', 'आगरा': 'agra', 'मेरठ': 'meerut', 'गुरुग्राम': 'gurugram', 'गुड़गांव': 'gurgaon',
    'नोएडा': 'noida', 'गाजियाबाद': 'ghaziabad', 'फरीदाबाद': 'faridabad', 'सूरत': 'surat', 'नासिक': 'nashik', 'ठाणे': 'thane',
    'स्कूल': 'school', 'विद्यालय': 'vidyalaya', 'पब्लिक': 'public', 'केंद्रीय': 'kendriya', 'केन्द्रीय': 'kendriya',
    'सरस्वती': 'saraswati', 'शिशु': 'shishu', 'मंदिर': 'mandir', 'अकादमी': 'academy', 'इंटरनेशनल': 'international',
    'बोर्डिंग': 'boarding', 'आवासीय': 'boarding', 'छात्रावास': 'hostel', 'हॉस्टल': 'hostel', 'लड़कियों': 'girls',
    'कन्या': 'girls', 'बालिका': 'girls', 'लड़कों': 'boys', 'बालक': 'boys', 'कॉन्वेंट': 'convent', 'दून': 'doon',
    'सीबीएसई': 'cbse', 'आईसीएसई': 'icse', 'डे': 'day', 'प्ले': 'play',
    # Bengali
    'কলকাতা': 'kolkata', 'ঢাকা': 'dhaka', 'পশ্চিমবঙ্গ': 'west bengal', 'স্কুল': 'school',
    # Tamil
    'சென்னை': 'chennai', 'தமிழ்நாடு': 'tamil nadu', 'கோயம்புத்தூர்': 'coimbatore', 'மதுரை': 'madurai', 'பள்ளி': 'school',
    # Telugu
    'హైదరాబాద్': 'hyderabad', 'తెలంగాణ': 'telangana', 'ఆంధ్ర': 'andhra', 'పాఠశాల': 'school', 'విశాఖపట్నం': 'visakhapatnam',
    # Kannada
    'ಬೆಂಗಳೂರು': 'bengaluru', 'ಕರ್ನಾಟಕ': 'karnataka', 'ಮೈಸೂರು': 'mysuru', 'ಶಾಲೆ': 'school',
    # Malayalam
    'കേരളം': 'kerala', 'കൊച്ചി': 'kochi', 'തിരുവനന്തപുരം': 'thiruvananthapuram', 'സ്കൂൾ': 'school',
    # Gujarati
    'ગુજરાત': 'gujarat', 'અમદાવાદ': 'ahmedabad', 'સુરત': 'surat', 'વડોદરા': 'vadodara', 'શાળા': 'school',
    # Punjabi
    'ਪੰਜਾਬ': 'punjab', 'ਲੁਧਿਆਣਾ': 'ludhiana', 'ਅੰਮ੍ਰਿਤਸਰ': 'amritsar', 'ਸਕੂਲ': 'school',
    # Odia
    'ଓଡ଼ିଶା': 'odisha', 'ଭୁବନେଶ୍ୱର': 'bhubaneswar', 'ବିଦ୍ୟାଳୟ': 'school',
}

# ----------------------------------------------------------------------------- scripts and transliteration
# Indian scripts share one layout (each block has the same letters in the same order), so every script is mapped onto the
# Devanagari table and written out in English letters with the single table below.
_SCRIPTS = [  # (first code point, name, language)
    (0x0900, 'Devanagari', 'Hindi / Marathi'), (0x0980, 'Bengali', 'Bengali'), (0x0A00, 'Gurmukhi', 'Punjabi'),
    (0x0A80, 'Gujarati', 'Gujarati'), (0x0B00, 'Odia', 'Odia'), (0x0B80, 'Tamil', 'Tamil'), (0x0C00, 'Telugu', 'Telugu'),
    (0x0C80, 'Kannada', 'Kannada'), (0x0D00, 'Malayalam', 'Malayalam'),
]
_OTHER_SCRIPTS = [  # recognised and reported, but not converted
    (0x0600, 0x06FF, 'Arabic', 'Urdu / Arabic'), (0x0400, 0x04FF, 'Cyrillic', 'Russian'), (0x4E00, 0x9FFF, 'Han', 'Chinese'),
    (0x3040, 0x30FF, 'Kana', 'Japanese'), (0xAC00, 0xD7AF, 'Hangul', 'Korean'), (0x0E00, 0x0E7F, 'Thai', 'Thai'),
]
_VOW = {0x04: 'a', 0x05: 'a', 0x06: 'aa', 0x07: 'i', 0x08: 'ee', 0x09: 'u', 0x0A: 'oo', 0x0B: 'ri', 0x0C: 'li', 0x0D: 'e', 0x0E: 'e',
        0x0F: 'e', 0x10: 'ai', 0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'au'}
_MAT = {0x3E: 'aa', 0x3F: 'i', 0x40: 'ee', 0x41: 'u', 0x42: 'oo', 0x43: 'ri', 0x44: 'ri', 0x45: 'e', 0x46: 'e', 0x47: 'e', 0x48: 'ai',
        0x49: 'o', 0x4A: 'o', 0x4B: 'o', 0x4C: 'au'}
_CON = {0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'n', 0x1A: 'ch', 0x1B: 'chh', 0x1C: 'j', 0x1D: 'jh', 0x1E: 'n',
        0x1F: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n', 0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n',
        0x29: 'n', 0x2A: 'p', 0x2B: 'ph', 0x2C: 'b', 0x2D: 'bh', 0x2E: 'm', 0x2F: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l',
        0x33: 'l', 0x34: 'l', 0x35: 'v', 0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h',
        0x58: 'k', 0x59: 'kh', 0x5A: 'g', 0x5B: 'z', 0x5C: 'd', 0x5D: 'dh', 0x5E: 'f', 0x5F: 'y'}
_VIRAMA = 0x4D
_NASAL = {0x01: 'n', 0x02: 'n', 0x03: 'h'}
_IGNORE = {0x3C, 0x3D, 0x4E, 0x4F, 0x50, 0x51, 0x52, 0x53, 0x54, 0x55, 0x56, 0x57}  # nukta, avagraha, om, accents, length marks
_DIGIT_START, _DIGIT_END = 0x66, 0x6F


def _block_of(ch: str):
    cp = ord(ch)
    for base, name, lang in _SCRIPTS:
        if base <= cp < base + 0x80:
            return base, name, lang
    return None


def detect_script(text: str) -> tuple[str, str]:
    """('Latin' | 'Devanagari' | ..., language name). The most common non-Latin script wins."""
    counts: Counter = Counter()
    langs: dict[str, str] = {}
    latin = 0
    for ch in text:
        if not ch.isalpha():
            continue
        b = _block_of(ch)
        if b:
            counts[b[1]] += 1
            langs[b[1]] = b[2]
            continue
        cp = ord(ch)
        for lo, hi, name, lang in _OTHER_SCRIPTS:
            if lo <= cp <= hi:
                counts[name] += 1
                langs[name] = lang
                break
        else:
            latin += 1
    if counts and counts.most_common(1)[0][1] >= max(1, latin // 2):
        name = counts.most_common(1)[0][0]
        return name, langs[name]
    return 'Latin', 'English'


def transliterate(text: str) -> str:
    """Indian-script text -> English letters (approximate, spelling is fixed later by fuzzy matching). Other text passes through."""
    words = re.split(r'(\s+)', text)
    out = []
    for w in words:
        if not w or w.isspace():
            out.append(w)
            continue
        key = w.strip('.,;:!?()[]{}"\'')
        if key in NATIVE_WORDS:
            out.append(NATIVE_WORDS[key])
            continue
        out.append(_transliterate_word(w))
    return ''.join(out)


def _transliterate_word(word: str) -> str:
    res: list[str] = []
    pending_a = False  # a consonant was written and still needs its inherent "a"
    for ch in word:
        blk = _block_of(ch)
        if blk is None:
            if pending_a:
                res.append('a')
                pending_a = False
            res.append(ch)
            continue
        off = ord(ch) - blk[0]
        if _DIGIT_START <= off <= _DIGIT_END:
            if pending_a:
                res.append('a'); pending_a = False
            res.append(str(off - _DIGIT_START))
        elif off in _CON:
            if pending_a:
                res.append('a')
            res.append(_CON[off])
            pending_a = True
        elif off == _VIRAMA:
            pending_a = False
        elif off in _MAT:
            res.append(_MAT[off])
            pending_a = False
        elif off in _VOW:
            if pending_a:
                res.append('a')
                pending_a = False
            res.append(_VOW[off])
        elif off in _NASAL:
            if pending_a:
                res.append('a')
                pending_a = False
            res.append(_NASAL[off])
        elif off in _IGNORE:
            continue
        else:
            if pending_a:
                res.append('a')
                pending_a = False
    # a trailing consonant keeps no "a" (Hindi style: "dilli", not "dilliaa")
    return ''.join(res)


# ----------------------------------------------------------------------------- normalising text
_WORD = re.compile(r"[a-z0-9]+")


def fold(text: str) -> str:
    """lowercase, no accents, only letters and digits separated by single spaces. Indian scripts are transliterated first."""
    if not text:
        return ''
    text = transliterate(unicodedata.normalize('NFC', str(text)))
    text = unicodedata.normalize('NFKD', text)
    text = ''.join(c for c in text if not unicodedata.combining(c)).lower().replace('&', ' and ')
    return ' '.join(_WORD.findall(text))


def canon(token: str) -> str:
    """Same word, one spelling ('bangalore' -> 'bengaluru')."""
    return _ALIAS.get(token, token)


def tokens_of(text: str) -> list[str]:
    return [canon(t) for t in fold(text).split()]


_PHON_RULES = [('sch', 'sk'), ('ph', 'f'), ('ck', 'k'), ('kh', 'k'), ('gh', 'g'), ('bh', 'b'), ('dh', 'd'), ('th', 't'), ('jh', 'j'),
               ('chh', 'ch'), ('sh', 's'), ('oo', 'u'), ('uu', 'u'), ('ee', 'i'), ('ii', 'i'), ('aa', 'a'), ('ou', 'u'),
               ('w', 'v'), ('z', 'j'), ('q', 'k'), ('x', 'ks')]


@lru_cache(maxsize=50000)
def phon(token: str) -> str:
    """Sound key: letters that sound alike share a key ('skool' = 'school', 'dilli' = 'dili')."""
    s = token
    for a, b in _PHON_RULES:
        s = s.replace(a, b)
    s = re.sub(r'c(?=[eiy])', 's', s).replace('c', 'k')
    s = re.sub(r'(.)\1+', r'\1', s)
    s = re.sub(r'(?<=[^aeiou0-9])h', '', s)          # "delhi" -> "deli"
    s = s.replace('e', 'i').replace('o', 'u').replace('y', 'i')
    return re.sub(r'(.)\1+', r'\1', s)


@lru_cache(maxsize=50000)
def skeleton(token: str) -> str:
    """Consonants only: 'bangalore' and 'bengaluru' both give 'bnglr'."""
    p = phon(token)
    return p[:1] + re.sub(r'[aiu]', '', p[1:])


def damerau(a: str, b: str, limit: int) -> int:
    """Edit distance (insert, delete, change, swap two letters). Returns limit + 1 as soon as it is larger than `limit`."""
    la, lb = len(a), len(b)
    if abs(la - lb) > limit:
        return limit + 1
    prev2 = None
    prev = list(range(lb + 1))
    for i in range(1, la + 1):
        cur = [i] + [0] * lb
        row_min = cur[0]
        for j in range(1, lb + 1):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            v = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
            if prev2 is not None and i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                v = min(v, prev2[j - 2] + 1)
            cur[j] = v
            if v < row_min:
                row_min = v
        if row_min > limit:
            return limit + 1
        prev2, prev = prev, cur
    return prev[lb]


# ----------------------------------------------------------------------------- the index
KIND_EXACT, KIND_PREFIX, KIND_PART, KIND_FUZZY, KIND_SOUND = 'exact', 'prefix', 'part', 'fuzzy', 'sound'
TYPE_WORDS = {'Boarding School': 'boarding', 'Day School': 'day', 'Play School': 'play'}


class Index:
    """Search index built from lightweight rows: dicts with id, slug, name, city, state, area, type, boards, gender, hostel,
    international, rating, views, pin. Pure Python, so it can be tested without a database."""

    def __init__(self, rows: list[dict]):
        self.version = time.time()
        self.rows: dict[int, dict] = {}
        self.vocab: dict[str, list[tuple[int, str]]] = defaultdict(list)
        self.name_key: dict[int, str] = {}
        self._disp: dict[str, Counter] = defaultdict(Counter)
        self.state_n: Counter = Counter()
        self.city_n: Counter = Counter()
        self.area_n: Counter = Counter()
        self.board_n: Counter = Counter()
        self.type_n: Counter = Counter()
        self.values: dict[str, dict[str, set]] = {'state': defaultdict(set), 'city': defaultdict(set), 'area': defaultdict(set),
                                                  'board': defaultdict(set)}
        self.entities: list[dict] = []
        for r in rows:
            self._add(r)
        self.vocab = dict(self.vocab)
        self.vocab_list = list(self.vocab)
        self.freq = {t: len({sid for sid, _ in v}) for t, v in self.vocab.items()}
        self._build_entities()
        self._match_cache: dict[tuple[str, bool], dict[str, tuple[float, str]]] = {}
        self._rank_cache: dict[str, tuple] = {}

    # -- building
    def _tok(self, field: str, text: str, sid: int) -> list[str]:
        out = []
        for raw in str(text or '').split():
            for piece in fold(raw).split():
                t = canon(piece)
                self.vocab[t].append((sid, field))
                self._disp[t][raw.strip('.,;:()') or raw] += 1
                out.append(t)
        return out

    def _add(self, r: dict) -> None:
        sid = int(r['id'])
        self.rows[sid] = r
        self.name_key[sid] = ' '.join(self._tok('name', r.get('name'), sid))
        self._tok('area', r.get('area'), sid)
        self._tok('city', r.get('city'), sid)
        self._tok('state', r.get('state'), sid)
        for b in r.get('boards') or []:
            self._tok('board', b, sid)
            self.board_n[b] += 1
            self.values['board'][' '.join(tokens_of(b))].add(b)
        tw = TYPE_WORDS.get(r.get('type') or '')
        extras = [tw] if tw else []
        if r.get('hostel'):
            extras.append('hostel')
        if r.get('international'):
            extras.append('international')
        if r.get('gender') in ('Boys', 'Girls'):
            extras.append(r['gender'].lower())
        for w in extras:
            self.vocab[w].append((sid, 'type'))
            self._disp[w][w.title()] += 1
        if r.get('type'):
            self.type_n[r['type']] += 1
        for fld in ('state', 'city', 'area'):
            v = (r.get(fld) or '').strip()
            if v:
                self.values[fld][' '.join(tokens_of(v))].add(v)
        st, ci, ar = (r.get('state') or '').strip(), (r.get('city') or '').strip(), (r.get('area') or '').strip()
        if st:
            self.state_n[st] += 1
        if ci:
            self.city_n[(ci, st)] += 1
        if ar:
            self.area_n[(ar, ci, st)] += 1

    def _build_entities(self) -> None:
        def ent(kind, label, sub, count, params):
            main = tokens_of(label)
            side = tokens_of(sub) if sub else []
            self.entities.append({'kind': kind, 'label': label, 'sub': sub, 'count': count, 'params': params, 'main': main, 'side': side,
                                  'key': ' '.join(main)})
        for (area, city, state), n in self.area_n.items():
            ent('locality', area, ', '.join(x for x in (city, state) if x), n,
                {k: v for k, v in (('area', area), ('city', city), ('state', state)) if v})
        for (city, state), n in self.city_n.items():
            ent('city', city, state, n, {k: v for k, v in (('city', city), ('state', state)) if v})
        for state, n in self.state_n.items():
            ent('state', state, '', n, {'state': state})
        for board, n in self.board_n.items():
            ent('board', board, 'Board', n, {'board': board})
        for typ, n in self.type_n.items():
            ent('type', typ + 's', '', n, {'type': typ})

    # -- helpers
    def display(self, token: str) -> str:
        c = self._disp.get(token)
        if not c:
            return token.title()
        best = c.most_common(1)[0][0]
        return best if any(ch.isupper() for ch in best) else best.title()

    def resolve(self, field: str, value: str) -> list[str]:
        """The spellings used in the database that mean the same as `value` (Bengaluru -> ['Bangalore'])."""
        found = self.values.get(field, {}).get(' '.join(tokens_of(value)))
        return sorted(found) if found else [value]

    # -- matching one typed word against every word in the database
    def match_token(self, qt: str, is_last: bool) -> dict[str, tuple[float, str]]:
        ck = (qt, is_last)
        hit = self._match_cache.get(ck)
        if hit is not None:
            return hit
        out: dict[str, tuple[float, str]] = {}
        n = len(qt)
        edits = 0 if n < 4 else (1 if n < 7 else 2)
        pq, sq = phon(qt), skeleton(qt)
        for t in self.vocab_list:
            if t == qt:
                out[t] = (1.0, KIND_EXACT)
                continue
            if n >= 2 and t.startswith(qt):
                out[t] = (0.92 - min(0.12, (len(t) - n) * 0.012), KIND_PREFIX)
                continue
            if n >= 3 and qt in t:
                out[t] = (0.70, KIND_PART)
                continue
            if edits and abs(len(t) - n) <= edits:
                d = damerau(qt, t, edits)
                if d <= edits:
                    out[t] = (0.88 - 0.12 * (d - 1), KIND_FUZZY)
                    continue
            if is_last and n >= 4 and len(t) > n and damerau(qt, t[:n], 1) <= 1:
                out[t] = (0.72, KIND_FUZZY)          # typo made while the word is still being typed
                continue
            if n >= 3 and pq and phon(t) == pq:
                out[t] = (0.84, KIND_SOUND)
                continue
            if n >= 4 and len(sq) >= 3 and skeleton(t) == sq and t[0] == qt[0]:
                out[t] = (0.78, KIND_SOUND)
        if len(self._match_cache) > 4000:
            self._match_cache.clear()
        self._match_cache[ck] = out
        return out

    # -- ranking schools
    def rank(self, query: str) -> dict:
        """Returns {'ids': [best first], 'scores': {id: score}, 'tokens': [...], 'fixed': {typed: [fixed, kind]}}."""
        ck = ' '.join(fold(query).split())
        hit = self._rank_cache.get(ck)
        if hit is not None:
            return hit
        toks = tokens_of(query)
        useful = [t for t in toks if t not in STOP_WORDS] or toks
        result = {'ids': [], 'scores': {}, 'tokens': useful, 'matches': []}
        if not useful:
            return self._remember(ck, result)
        per_token: list[dict[int, float]] = []
        matches = []
        for i, qt in enumerate(useful):
            m = self.match_token(qt, i == len(useful) - 1)
            matches.append(m)
            best: dict[int, float] = {}
            for vt, (s, _kind) in m.items():
                for sid, fld in self.vocab[vt]:
                    v = s * FIELD_WEIGHT[fld]
                    if v > best.get(sid, 0.0):
                        best[sid] = v
            per_token.append(best)
        result['matches'] = matches
        need = len(useful) if len(useful) <= 2 else -(-len(useful) * 2 // 3)
        joined = ' '.join(useful)
        candidates = set(per_token[0]) if len(useful) <= 2 else set().union(*per_token)
        scored: list[tuple[float, int]] = []
        for sid in candidates:
            got = [p.get(sid, 0.0) for p in per_token]
            if sum(1 for g in got if g >= 0.5) < need:
                continue
            score = sum(got) / len(got)
            nk = self.name_key[sid]
            if nk == joined:
                score += 0.30
            elif nk.startswith(joined):
                score += 0.15
            elif joined in nk:
                score += 0.08
            if score >= MIN_SCORE:
                scored.append((score, sid))
        r = self.rows
        scored.sort(key=lambda x: (-round(x[0], 3), -(r[x[1]].get('rating') or 0), x[1]))
        scored = scored[:MAX_RANKED]
        result['ids'] = [sid for _, sid in scored]
        result['scores'] = {sid: s for s, sid in scored}
        return self._remember(ck, result)

    def _remember(self, key: str, result: dict) -> dict:
        if len(self._rank_cache) > 500:
            self._rank_cache.clear()
        self._rank_cache[key] = result
        return result

    # -- suggestions for the search box
    def suggest(self, query: str, limit: int = 6) -> dict:
        raw = (query or '').strip()
        script, language = detect_script(raw)
        folded = fold(raw)
        info = {'query': raw, 'detected': {'script': script, 'language': language, 'converted': None}, 'intent': None,
                'didYouMean': None, 'interpreted': None, 'groups': {'schools': [], 'localities': [], 'cities': [], 'states': [],
                                                                    'boards': [], 'types': []}, 'total': 0}
        if script not in ('Latin',) and folded:
            info['detected']['converted'] = ' '.join(self.display(canon(t)) for t in folded.split())
        if len(folded) < 2:
            return info
        ranked = self.rank(raw)
        useful, matches = ranked['tokens'], ranked['matches']
        if not useful:
            return info
        info['didYouMean'] = self._did_you_mean(useful, matches)
        if script != 'Latin' or any(canon(t) != t for t in folded.split()):
            interp = ' '.join(self.display(t) for t in useful)
            if interp.lower() != raw.lower():
                info['interpreted'] = interp

        # schools
        sch = []
        for sid in ranked['ids'][:limit]:
            r = self.rows[sid]
            sch.append({'id': sid, 'slug': r.get('slug'), 'name': r.get('name'), 'area': r.get('area') or '', 'city': r.get('city') or '',
                        'state': r.get('state') or '', 'type': r.get('type') or '', 'boards': list(r.get('boards') or [])[:3],
                        'rating': r.get('rating') or 0, 'score': round(ranked['scores'][sid], 3)})
        info['groups']['schools'] = sch

        # places, boards and school types
        scored = []
        for e in self.entities:
            s = self._entity_score(e, useful, matches)
            if s:
                scored.append((s, e))
        scored.sort(key=lambda x: (-round(x[0], 3), -x[1]['count'], x[1]['label']))
        caps = {'locality': ('localities', 4), 'city': ('cities', 3), 'state': ('states', 2), 'board': ('boards', 2), 'type': ('types', 2)}
        taken: Counter = Counter()
        best_entity = None
        for s, e in scored:
            group, cap = caps[e['kind']]
            if taken[group] >= cap:
                continue
            taken[group] += 1
            info['groups'][group].append({'kind': e['kind'], 'label': e['label'], 'sub': e['sub'], 'count': e['count'], 'params': e['params'],
                                          'score': round(s, 3)})
            if best_entity is None:
                best_entity = (s, e)
        info['total'] = sum(len(v) for v in info['groups'].values())
        top_school = ranked['scores'].get(ranked['ids'][0], 0) if ranked['ids'] else 0
        top_entity = best_entity[0] if best_entity else 0
        if top_school or top_entity:
            info['intent'] = 'school' if top_school >= top_entity + 0.02 else (best_entity[1]['kind'] if best_entity else 'school')
            # a place typed exactly ("pune") is a place even if some school name also contains it
            if best_entity and top_entity >= 0.98 and best_entity[1]['key'] == ' '.join(useful):
                info['intent'] = best_entity[1]['kind']
        return info

    def _entity_score(self, e: dict, useful: list[str], matches: list[dict]) -> float:
        main, side = e['main'], e['side']
        if not main:
            return 0.0
        total, label_hit = 0.0, False
        for m in matches:
            b_main = max((m[t][0] for t in main if t in m), default=0.0)
            b_side = max((m[t][0] for t in side if t in m), default=0.0) * 0.88
            if b_main >= 0.6:
                label_hit = True
            total += max(b_main, b_side)
        if not label_hit:
            return 0.0
        score = total / len(matches)
        if e['key'] == ' '.join(useful):
            score += 0.15
        elif e['key'].startswith(' '.join(useful)):
            score += 0.05
        return score if score >= MIN_SCORE else 0.0

    def _did_you_mean(self, useful: list[str], matches: list[dict]) -> str | None:
        fixed, changed = [], False
        for qt, m in zip(useful, matches):
            if any(k in (KIND_EXACT, KIND_PREFIX) for _s, k in m.values()):
                fixed.append(qt)          # the word (or the start of a word) exists: nothing to correct
                continue
            cand = [(s, self.freq.get(t, 0), t) for t, (s, k) in m.items() if k in (KIND_FUZZY, KIND_SOUND) and s >= 0.7]
            if not cand:
                fixed.append(qt)
                continue
            cand.sort(key=lambda x: (-x[0], -x[1], abs(len(x[2]) - len(qt)), x[2]))
            fixed.append(cand[0][2])
            changed = True
        if not changed:
            return None
        return ' '.join(self.display(t) for t in fixed)


# ----------------------------------------------------------------------------- shared index (rebuilt when schools change)
_lock = threading.Lock()
_state = {'index': None, 'fingerprint': None, 'checked': 0.0}


def _fingerprint():
    from django.db.models import Count, Max
    from .models import HIDDEN_SCHOOL_STATUSES, School
    a = School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES).aggregate(n=Count('id'), t=Max('updated_at'))
    return (a['n'], a['t'])


def _load_rows() -> list[dict]:
    from .models import HIDDEN_SCHOOL_STATUSES, School
    cols = ['id', 'slug', 'name', 'city', 'state', 'area', 'type', 'boards', 'gender', 'hostel', 'international', 'rating', 'views']
    rows = School.objects.exclude(status__in=HIDDEN_SCHOOL_STATUSES).values(*cols)
    return [dict(r) for r in rows]


def get_index() -> Index:
    """The shared index. Checks the database for changes at most every REFRESH_CHECK_SECONDS."""
    now = time.time()
    idx = _state['index']
    if idx is not None and now - _state['checked'] < REFRESH_CHECK_SECONDS:
        return idx
    with _lock:
        now = time.time()
        idx = _state['index']
        if idx is not None and now - _state['checked'] < REFRESH_CHECK_SECONDS:
            return idx
        fp = _fingerprint()
        if idx is None or fp != _state['fingerprint']:
            idx = Index(_load_rows())
            _state['index'], _state['fingerprint'] = idx, fp
        _state['checked'] = time.time()
        return idx


def popular(idx: Index, cities: int = 8, states: int = 6) -> dict:
    """What to show in the box before the visitor types: the places with the most schools."""
    c = [{'kind': 'city', 'label': city, 'sub': state, 'count': n, 'params': {'city': city, **({'state': state} if state else {})}}
         for (city, state), n in idx.city_n.most_common(cities)]
    s = [{'kind': 'state', 'label': state, 'sub': '', 'count': n, 'params': {'state': state}} for state, n in idx.state_n.most_common(states)]
    return {'cities': c, 'states': s}
