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
