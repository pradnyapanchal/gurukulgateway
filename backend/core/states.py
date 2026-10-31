# # """One canonical spelling for every Indian state / UT, and a strict normalizer.

# # normalize_state("maharashtra ")                    -> "Maharashtra"
# # normalize_state("Gujarat | 57.96 km from Bharuch") -> "Gujarat"
# # normalize_state("Darjeeling")                      -> "West Bengal"   (district -> state)
# # normalize_state("Narnia")                          -> None            (unknown: never saved as a new state)
# # """
# # import re

# # INDIA_STATES = [
# #     'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
# #     'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
# #     'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
# #     'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
# #     'Ladakh', 'Lakshadweep', 'Puducherry',
# # ]

# # _CANON = {s.casefold(): s for s in INDIA_STATES}

# # # old names, spellings and districts that show up in imported sheets -> canonical state
# # ALIASES = {
# #     'orissa': 'Odisha', 'uttaranchal': 'Uttarakhand', 'pondicherry': 'Puducherry', 'nct of delhi': 'Delhi', 'new delhi': 'Delhi',
# #     'delhi ncr': 'Delhi', 'andaman & nicobar islands': 'Andaman and Nicobar Islands', 'andaman and nicobar': 'Andaman and Nicobar Islands',
# #     'jammu & kashmir': 'Jammu and Kashmir', 'j&k': 'Jammu and Kashmir', 'chattisgarh': 'Chhattisgarh', 'chhatisgarh': 'Chhattisgarh',
# #     'tamilnadu': 'Tamil Nadu', 'telengana': 'Telangana', 'uttarpradesh': 'Uttar Pradesh', 'madhyapradesh': 'Madhya Pradesh',
# #     'himachalpradesh': 'Himachal Pradesh', 'westbengal': 'West Bengal', 'bengal': 'West Bengal', 'up': 'Uttar Pradesh',
# #     'mp': 'Madhya Pradesh', 'hp': 'Himachal Pradesh', 'uk': 'Uttarakhand', 'wb': 'West Bengal', 'tn': 'Tamil Nadu',
# #     'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu', 'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
# #     'daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
# #     # districts that were typed into the state column (add more as you find them)
# #     'darjeeling': 'West Bengal', 'kalimpong': 'West Bengal', 'west godavari': 'Andhra Pradesh', 'junagadh': 'Gujarat',
# #     'bharuch': 'Gujarat', 'linch': 'Gujarat',
# # }


# # def clean_text(raw) -> str:
# #     """Drop '| 57.96 km from X' tails and '(12)' counts, collapse spaces."""
# #     s = str(raw or '').split('|')[0]
# #     s = re.sub(r'\(\s*\d+\s*\)', '', s)
# #     s = re.sub(r'[\s\u00a0]+', ' ', s).strip(' ,.-')
# #     return s


# # def normalize_state(raw) -> str | None:
# #     s = clean_text(raw)
# #     if not s:
# #         return None
# #     key = s.casefold()
# #     return _CANON.get(key) or ALIASES.get(key) or ALIASES.get(key.replace(' ', ''))

















# """One canonical spelling for every Indian state / UT, and a strict normalizer.

# normalize_state("maharashtra ")                    -> "Maharashtra"
# normalize_state("Gujarat | 57.96 km from Bharuch") -> "Gujarat"
# normalize_state("Darjeeling")                      -> "West Bengal"   (district -> state)
# normalize_state("Narnia")                          -> None            (unknown: never saved as a new state)
# """
# import re

# INDIA_STATES = [
#     'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
#     'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
#     'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
#     'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
#     'Ladakh', 'Lakshadweep', 'Puducherry',
# ]

# _CANON = {s.casefold(): s for s in INDIA_STATES}

# # old names, spellings and districts that show up in imported sheets -> canonical state
# ALIASES = {
#     'orissa': 'Odisha', 'uttaranchal': 'Uttarakhand', 'pondicherry': 'Puducherry', 'nct of delhi': 'Delhi', 'new delhi': 'Delhi',
#     'delhi ncr': 'Delhi', 'andaman & nicobar islands': 'Andaman and Nicobar Islands', 'andaman and nicobar': 'Andaman and Nicobar Islands',
#     'jammu & kashmir': 'Jammu and Kashmir', 'j&k': 'Jammu and Kashmir', 'chattisgarh': 'Chhattisgarh', 'chhatisgarh': 'Chhattisgarh',
#     'tamilnadu': 'Tamil Nadu', 'telengana': 'Telangana', 'uttarpradesh': 'Uttar Pradesh', 'madhyapradesh': 'Madhya Pradesh',
#     'himachalpradesh': 'Himachal Pradesh', 'westbengal': 'West Bengal', 'bengal': 'West Bengal', 'up': 'Uttar Pradesh',
#     'mp': 'Madhya Pradesh', 'hp': 'Himachal Pradesh', 'uk': 'Uttarakhand', 'wb': 'West Bengal', 'tn': 'Tamil Nadu',
#     'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu', 'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
#     'daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
#     # districts that were typed into the state column (add more as you find them)
#     'darjeeling': 'West Bengal', 'kalimpong': 'West Bengal', 'west godavari': 'Andhra Pradesh', 'junagadh': 'Gujarat',
#     'bharuch': 'Gujarat', 'linch': 'Gujarat',
# }


# def clean_text(raw) -> str:
#     """Drop '| 57.96 km from X' tails and '(12)' counts, collapse spaces."""
#     s = str(raw or '').split('|')[0]
#     s = re.sub(r'\(\s*\d+\s*\)', '', s)
#     s = re.sub(r'[\s\u00a0]+', ' ', s).strip(' ,.-')
#     return s


# def normalize_state(raw) -> str | None:
#     s = clean_text(raw)
#     if not s:
#         return None
#     key = s.casefold()
#     return _CANON.get(key) or ALIASES.get(key) or ALIASES.get(key.replace(' ', ''))




























"""One canonical spelling for every Indian state / UT, and a strict normalizer.

normalize_state("maharashtra ")                    -> "Maharashtra"
normalize_state("Gujarat | 57.96 km from Bharuch") -> "Gujarat"
normalize_state("Darjeeling")                      -> "West Bengal"   (district -> state)
normalize_state("Narnia")                          -> None            (unknown: never saved as a new state)
"""
import re

INDIA_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
    'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
    'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
    'Ladakh', 'Lakshadweep', 'Puducherry',
]

_CANON = {s.casefold(): s for s in INDIA_STATES}

# old names, spellings and districts that show up in imported sheets -> canonical state
ALIASES = {
    'orissa': 'Odisha', 'uttaranchal': 'Uttarakhand', 'pondicherry': 'Puducherry', 'nct of delhi': 'Delhi', 'new delhi': 'Delhi',
    'delhi ncr': 'Delhi', 'andaman & nicobar islands': 'Andaman and Nicobar Islands', 'andaman and nicobar': 'Andaman and Nicobar Islands',
    'jammu & kashmir': 'Jammu and Kashmir', 'j&k': 'Jammu and Kashmir', 'chattisgarh': 'Chhattisgarh', 'chhatisgarh': 'Chhattisgarh',
    'tamilnadu': 'Tamil Nadu', 'telengana': 'Telangana', 'uttarpradesh': 'Uttar Pradesh', 'madhyapradesh': 'Madhya Pradesh',
    'himachalpradesh': 'Himachal Pradesh', 'westbengal': 'West Bengal', 'bengal': 'West Bengal', 'up': 'Uttar Pradesh',
    'mp': 'Madhya Pradesh', 'hp': 'Himachal Pradesh', 'uk': 'Uttarakhand', 'wb': 'West Bengal', 'tn': 'Tamil Nadu',
    'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu', 'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
    'daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
    # districts that were typed into the state column (add more as you find them)
    'darjeeling': 'West Bengal', 'kalimpong': 'West Bengal', 'west godavari': 'Andhra Pradesh', 'junagadh': 'Gujarat',
    'bharuch': 'Gujarat', 'linch': 'Gujarat',
}


def clean_text(raw) -> str:
    """Drop '| 57.96 km from X' tails and '(12)' counts, collapse spaces."""
    s = str(raw or '').split('|')[0]
    s = re.sub(r'\(\s*\d+\s*\)', '', s)
    s = re.sub(r'[\s\u00a0]+', ' ', s).strip(' ,.-')
    return s


def normalize_state(raw) -> str | None:
    s = clean_text(raw)
    if not s:
        return None
    key = s.casefold()
    return _CANON.get(key) or ALIASES.get(key) or ALIASES.get(key.replace(' ', ''))


# names that are both a state/UT and a real city, so they may stay in the city column
CITY_THAT_IS_ALSO_STATE = {'delhi', 'new delhi', 'chandigarh', 'puducherry'}


def is_state_name(raw) -> bool:
    """True only for a real state / UT (or another spelling of one). A city name is NOT a state name."""
    key = clean_text(raw).casefold()
    return key in _CANON or (key in ALIASES and ALIASES[key].casefold() in _CANON and key not in _DISTRICT_KEYS)


_DISTRICT_KEYS = {'darjeeling', 'kalimpong', 'west godavari', 'junagadh', 'bharuch', 'linch'}


def is_city_name(raw) -> bool:
    c = clean_text(raw)
    return bool(c) and (not is_state_name(c) or c.casefold() in CITY_THAT_IS_ALSO_STATE)


def infer_state(state_raw, city_raw, city_to_state: dict) -> tuple[str | None, str | None]:
    """Strict repair of one row. Returns (state, city) to store, or (None, None) when it can not be decided safely.
    - state is a real state                      -> keep it
    - state column holds a city ("Mumbai | ..")  -> that text is the city, the state is looked up from other schools in that city
    - state is junk but the school's city is known -> state comes from the city
    city_to_state: {'mumbai': 'Maharashtra', ...} built from schools that already have a valid state.
    """
    good = normalize_state(state_raw)
    if good:
        return good, None
    token = clean_text(state_raw).casefold()
    if token in city_to_state:
        return city_to_state[token], clean_text(state_raw)
    c = clean_text(city_raw).casefold()
    if c in city_to_state:
        return city_to_state[c], None
    return None, None
