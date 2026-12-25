"""Display-field helpers. Line-for-line port of backend/src/utils/schoolHelpers.ts."""
import re

CLASS_ORDER = ['Toddler', 'Pre Nursery', 'Nursery', 'LKG', 'UKG'] + [f'Class {i}' for i in range(1, 13)]
LEVELS = {
    'pre': 'Pre-primary', 'primary': 'Primary (1-5)', 'middle': 'Middle (6-8)',
    'secondary': 'Secondary (9-10)', 'senior': 'Senior secondary (11-12)',
}


def _class_index(token: str) -> int:
    t = token.strip()
    name = f'Class {t}' if t.isdigit() else t
    for i, c in enumerate(CLASS_ORDER):
        if c.lower() == name.lower():
            return i
    return -1


def class_levels_for(classes: str) -> list[str]:
    """'Nursery - 12' -> ['Pre-primary', 'Primary (1-5)', ...]"""
    parts = re.split(r'\s*[-–]\s*', classes or '')
    a = parts[0] if parts else ''
    b = parts[1] if len(parts) > 1 else ''
    start, end = _class_index(a), _class_index(b)
    if start < 0 or end < start:
        return []
    levels: list[str] = []
    for i in range(start, end + 1):
        key = 'pre' if i <= 4 else 'primary' if i <= 9 else 'middle' if i <= 12 else 'secondary' if i <= 14 else 'senior'
        if LEVELS[key] not in levels:
            levels.append(LEVELS[key])
    return levels


def initials_for(name: str) -> str:
    words = [w for w in re.sub(r"[^A-Za-z0-9' ]", ' ', name).split() if not re.fullmatch(r'(?i)the|of|and', w)]
    return (''.join(w[0] for w in words[:2]) or name[:2]).upper()


def slugify(text: str) -> str:
    t = text.lower().replace('&', ' and ')
    return re.sub(r'^-+|-+$', '', re.sub(r'[^a-z0-9]+', '-', t))


def slug_for(name: str, area: str | None, city: str, state: str = '') -> str:
    a = area if area and area.lower() != (city or '').lower() else ''
    base = slugify(' '.join(p for p in (name, a) if p)) or 'school'
    for tok in (slugify(city or ''), slugify(state or '')):
        if tok and not re.search(rf'(?:^|-){re.escape(tok)}(?:$|-)', base):
            base = f'{base}-{tok}'
    return base[:240].strip('-')


def _short(n: float) -> str:
    if n >= 1000:
        v = round(n / 1000, 2)
        return f'{int(v) if float(v).is_integer() else v}K'
    return str(int(n)) if float(n).is_integer() else str(n)


def fee_label_for(fee_min: float, fee_max: float) -> str:
    """Annual fee range in rupees -> '₹97.79K – 254K'. 0 means 'not disclosed'."""
    if fee_max == 0:
        return 'On request'
    return f'₹{_short(fee_max)}' if fee_min == fee_max else f'₹{_short(fee_min)} – {_short(fee_max)}'




def snake(value: str) -> str:
    """Convert camelCase field names to snake_case."""
    value = re.sub(r'([A-Z]+)([A-Z][a-z])', r'\1_\2', value)
    value = re.sub(r'([a-z0-9])([A-Z])', r'\1_\2', value)
    return re.sub(r'[^a-zA-Z0-9]+', '_', value).strip('_').lower()
