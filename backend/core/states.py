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

BUILTIN_CITY_TO_STATE = {
    'agra': 'Uttar Pradesh', 'ahmedabad': 'Gujarat', 'ahmednagar': 'Maharashtra', 'ajmer': 'Rajasthan',
    'aligarh': 'Uttar Pradesh', 'almora': 'Uttarakhand', 'alwar': 'Rajasthan', 'ambala': 'Haryana',
    'amritsar': 'Punjab', 'anand': 'Gujarat', 'aurangabad': 'Maharashtra', 'bangalore': 'Karnataka',
    'bengaluru': 'Karnataka', 'bareilly': 'Uttar Pradesh', 'belgaum': 'Karnataka', 'belagavi': 'Karnataka',
    'bharuch': 'Gujarat', 'bhiwani': 'Haryana', 'bhopal': 'Madhya Pradesh', 'bhubaneswar': 'Odisha',
    'bilaspur': 'Chhattisgarh', 'calcutta': 'West Bengal', 'kolkata': 'West Bengal', 'calicut': 'Kerala',
    'kozhikode': 'Kerala', 'chandigarh': 'Chandigarh', 'chennai': 'Tamil Nadu', 'coimbatore': 'Tamil Nadu',
    'coonoor': 'Tamil Nadu', 'cuttack': 'Odisha', 'dalhousie': 'Himachal Pradesh', 'darjeeling': 'West Bengal',
    'davangere': 'Karnataka', 'dehradun': 'Uttarakhand', 'delhi': 'Delhi', 'delhi ncr': 'Delhi',
    'new delhi': 'Delhi', 'dhanbad': 'Jharkhand', 'dharwad': 'Karnataka', 'durgapur': 'West Bengal',
    'ernakulam': 'Kerala', 'erode': 'Tamil Nadu', 'faridabad': 'Haryana', 'firozabad': 'Uttar Pradesh',
    'gandhinagar': 'Gujarat', 'gangtok': 'Sikkim', 'ghaziabad': 'Uttar Pradesh', 'goa': 'Goa',
    'gorakhpur': 'Uttar Pradesh', 'guntur': 'Andhra Pradesh', 'gurgaon': 'Haryana', 'gurugram': 'Haryana',
    'guwahati': 'Assam', 'gwalior': 'Madhya Pradesh', 'haldwani': 'Uttarakhand', 'haridwar': 'Uttarakhand',
    'haveri': 'Karnataka', 'hisar': 'Haryana', 'hosur': 'Tamil Nadu', 'hubballi': 'Karnataka',
    'hubli': 'Karnataka', 'hyderabad': 'Telangana', 'indore': 'Madhya Pradesh', 'itanagar': 'Arunachal Pradesh',
    'jabalpur': 'Madhya Pradesh', 'jaipur': 'Rajasthan', 'jalandhar': 'Punjab', 'jammu': 'Jammu and Kashmir',
    'jamshedpur': 'Jharkhand', 'jhunjhunu': 'Rajasthan', 'jodhpur': 'Rajasthan', 'kalimpong': 'West Bengal',
    'kanpur': 'Uttar Pradesh', 'karnal': 'Haryana', 'kochi': 'Kerala', 'kodaikanal': 'Tamil Nadu',
    'kolhapur': 'Maharashtra', 'kota': 'Rajasthan', 'kottayam': 'Kerala', 'lucknow': 'Uttar Pradesh',
    'ludhiana': 'Punjab', 'madurai': 'Tamil Nadu', 'mangalore': 'Karnataka', 'mangaluru': 'Karnataka',
    'mathura': 'Uttar Pradesh', 'meerut': 'Uttar Pradesh', 'mohali': 'Punjab', 'mount abu': 'Rajasthan',
    'mumbai': 'Maharashtra', 'mussoorie': 'Uttarakhand', 'mysore': 'Karnataka', 'mysuru': 'Karnataka',
    'nagpur': 'Maharashtra', 'nainital': 'Uttarakhand', 'nashik': 'Maharashtra', 'navi mumbai': 'Maharashtra',
    'noida': 'Uttar Pradesh', 'ooty': 'Tamil Nadu', 'palakkad': 'Kerala', 'panchgani': 'Maharashtra',
    'panchkula': 'Haryana', 'patna': 'Bihar', 'pilani': 'Rajasthan', 'pondicherry': 'Puducherry',
    'puducherry': 'Puducherry', 'prayagraj': 'Uttar Pradesh', 'pune': 'Maharashtra', 'raipur': 'Chhattisgarh',
    'rajkot': 'Gujarat', 'ranchi': 'Jharkhand', 'rishikesh': 'Uttarakhand', 'rohtak': 'Haryana',
    'shimla': 'Himachal Pradesh', 'shillong': 'Meghalaya', 'sikar': 'Rajasthan', 'siliguri': 'West Bengal',
    'solan': 'Himachal Pradesh', 'sonipat': 'Haryana', 'surat': 'Gujarat', 'thane': 'Maharashtra',
    'thiruvananthapuram': 'Kerala', 'trivandrum': 'Kerala', 'tiruchirappalli': 'Tamil Nadu', 'tirupati': 'Andhra Pradesh',
    'udaipur': 'Rajasthan', 'udupi': 'Karnataka', 'vadodara': 'Gujarat', 'varanasi': 'Uttar Pradesh',
    'vijayawada': 'Andhra Pradesh', 'visakhapatnam': 'Andhra Pradesh', 'yamuna nagar': 'Haryana',
}


def is_city_name(raw) -> bool:
    c = clean_text(raw)
    return bool(c) and (not is_state_name(c) or c.casefold() in CITY_THAT_IS_ALSO_STATE)


def infer_state(state_raw, city_raw, city_to_state: dict) -> tuple[str | None, str | None]:
    """Strict repair of one row. Returns (state, city) to store, or (None, None) when it can not be decided safely."""
    good = normalize_state(state_raw)
    if good:
        return good, None
    token = clean_text(state_raw).casefold()
    if token in city_to_state:
        return city_to_state[token], clean_text(state_raw)
    if token in BUILTIN_CITY_TO_STATE:
        return BUILTIN_CITY_TO_STATE[token], clean_text(state_raw)
    c = clean_text(city_raw).casefold()
    if c in city_to_state:
        return city_to_state[c], None
    if c in BUILTIN_CITY_TO_STATE:
        return BUILTIN_CITY_TO_STATE[c], None
    return None, None
