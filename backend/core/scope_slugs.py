"""Pure helpers for clean scoped URLs (no Django imports, so they can be unit-tested anywhere).

Clean URL shape (built in frontend/lib/scope.ts, resolved here):
    /schools-in/maharashtra                       state
    /schools-in/pune                              city
    /schools-in/maharashtra/pune                  state + city
    /schools-in/maharashtra/cbse-boarding         state + board + type
    /schools-in/pune/boarding                     city + type
    /schools-in/maharashtra/pune/cbse-boarding-girls
    /schools-in/india/cbse                        board nationally ('india' = no place)
Keep slugify(), TYPE_SLUGS and GENDER_SLUGS identical to frontend/lib/scope.ts.
"""
import re

TYPE_SLUGS = {'Day School': 'day', 'Boarding School': 'boarding', 'Play School': 'play'}
GENDER_SLUGS = {'Boys': 'boys', 'Girls': 'girls', 'Co-ed': 'coed'}
_TYPE_BY_SLUG = {v: k for k, v in TYPE_SLUGS.items()}
_GENDER_BY_SLUG = {v: k for k, v in GENDER_SLUGS.items()}

# Master data: a real city / board with zero schools must show the empty state, not a 404.
MASTER_BOARDS = ['CBSE', 'ICSE', 'IGCSE', 'IB', 'NIOS']
MASTER_CITIES = [
    'Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Chandigarh',
    'Gurugram', 'Thane', 'Navi Mumbai', 'Nashik', 'Nagpur', 'Noida', 'Ghaziabad', 'Kanpur', 'Varanasi', 'Indore', 'Bhopal',
    'Surat', 'Vadodara', 'Kochi', 'Thiruvananthapuram', 'Coimbatore', 'Madurai', 'Mysuru', 'Visakhapatnam', 'Patna',
    'Bhubaneswar', 'Guwahati', 'Dehradun', 'Amritsar', 'Ludhiana', 'Faridabad', 'Jodhpur', 'Udaipur', 'Ranchi', 'Mangaluru',
    'Rajkot', 'Aurangabad', 'Agra', 'Mohali', 'Panchkula', 'Vijayawada', 'Goa',
]
# Same city, two spellings. If the database uses one, the scope is rewritten to it so the count is right.
CITY_ALIASES = [('Bengaluru', 'Bangalore'), ('Gurugram', 'Gurgaon'), ('Mysuru', 'Mysore'), ('Mangaluru', 'Mangalore'),
                ('Thiruvananthapuram', 'Trivandrum'), ('Kochi', 'Cochin'), ('Visakhapatnam', 'Vizag'), ('Kolkata', 'Calcutta'),
                ('Delhi', 'Delhi Ncr', 'New Delhi')]


def slugify(value: str) -> str:
    s = (value or '').lower().replace('&', ' and ')
    return re.sub(r'^-+|-+$', '', re.sub(r'[^a-z0-9]+', '-', s))


def alias_group(city: str) -> set[str]:
    low = city.lower()
    for group in CITY_ALIASES:
        if low in (g.lower() for g in group):
            return set(group)
    return {city}


def parse_modifiers(mods: str, board_by_slug: dict[str, str]) -> dict | None:
    """'cbse-boarding-girls' -> {board:'CBSE', type:'Boarding School', gender:'Girls'}. None when anything is unknown."""
    mods = slugify(mods)
    if not mods:
        return None
    if mods in board_by_slug:  # a board whose own name contains a type word, e.g. 'state-board'
        return {'board': board_by_slug[mods]}
    out: dict = {}
    rest = []
    for tok in mods.split('-'):
        if tok in _TYPE_BY_SLUG:
            if 'type' in out:
                return None
            out['type'] = _TYPE_BY_SLUG[tok]
        elif tok in _GENDER_BY_SLUG:
            if 'gender' in out:
                return None
            out['gender'] = _GENDER_BY_SLUG[tok]
        else:
            rest.append(tok)
    if rest:
        board = board_by_slug.get('-'.join(rest))
        if not board:
            return None
        out['board'] = board
    return out or None


def resolve_path(parts: list[str], states: list[str], cities: list[str], boards: list[str]) -> dict | None:
    """Turns URL segments into a scope dict using canonical master values, or None when anything is unknown."""
    parts = [slugify(p) for p in parts if p and p.strip()]
    if not 1 <= len(parts) <= 3:
        return None
    state_by = {slugify(x): x for x in states}
    city_by = {slugify(x): x for x in cities}
    board_by = {slugify(x): x for x in boards}
    scope: dict = {}
    i = 0
    first = parts[0]
    if first == 'india':
        i = 1
    elif first in state_by:
        scope['state'] = state_by[first]
        i = 1
        if len(parts) > i and parts[i] in city_by:
            scope['city'] = city_by[parts[i]]
            i += 1
    elif first in city_by:
        scope['city'] = city_by[first]
        i = 1
    rest = parts[i:]
    if len(rest) > 1:
        return None
    if rest:
        mods = parse_modifiers(rest[0], board_by)
        if mods is None:
            return None
        scope.update(mods)
    return scope or None
