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
    'amritsar': 'Punjab', 'anand': 'Gujarat', 'anantapur': 'Andhra Pradesh', 'asansol': 'West Bengal',
    'aurangabad': 'Maharashtra', 'baddi': 'Himachal Pradesh', 'badlapur': 'Maharashtra', 'bahadurgarh': 'Haryana',
    'bangalore': 'Karnataka', 'bengaluru': 'Karnataka', 'bardhaman': 'West Bengal', 'bareilly': 'Uttar Pradesh',
    'bathinda': 'Punjab', 'belgaum': 'Karnataka', 'belagavi': 'Karnataka', 'berhampur': 'Odisha',
    'bhagalpur': 'Bihar', 'bharuch': 'Gujarat', 'bhavnagar': 'Gujarat', 'bhayandar': 'Maharashtra',
    'bhilai': 'Chhattisgarh', 'bhilwara': 'Rajasthan', 'bhimtal': 'Uttarakhand', 'bhiwandi': 'Maharashtra',
    'bhiwani': 'Haryana', 'bhopal': 'Madhya Pradesh', 'bhubaneswar': 'Odisha', 'bikaner': 'Rajasthan',
    'bilaspur': 'Chhattisgarh', 'bokaro': 'Jharkhand', 'burhanpur': 'Madhya Pradesh', 'calcutta': 'West Bengal',
    'kolkata': 'West Bengal', 'calicut': 'Kerala', 'kozhikode': 'Kerala', 'central delhi': 'Delhi', 'chandigarh': 'Chandigarh',
    'chamba': 'Himachal Pradesh', 'chennai': 'Tamil Nadu', 'chittorgarh': 'Rajasthan', 'coimbatore': 'Tamil Nadu',
    'coonoor': 'Tamil Nadu', 'cuttack': 'Odisha', 'dalhousie': 'Himachal Pradesh', 'darbhanga': 'Bihar',
    'darjeeling': 'West Bengal', 'davangere': 'Karnataka', 'dehradun': 'Uttarakhand', 'delhi': 'Delhi',
    'delhi ncr': 'Delhi', 'new delhi': 'Delhi', 'deoghar': 'Jharkhand', 'dewas': 'Madhya Pradesh',
    'dhanbad': 'Jharkhand', 'dharamshala': 'Himachal Pradesh', 'dharwad': 'Karnataka', 'dibrugarh': 'Assam',
    'dimapur': 'Nagaland', 'dindigul': 'Tamil Nadu', 'durg': 'Chhattisgarh', 'durgapur': 'West Bengal', 'east delhi': 'Delhi',
    'eluru': 'Andhra Pradesh', 'ernakulam': 'Kerala', 'erode': 'Tamil Nadu', 'faridabad': 'Haryana',
    'firozabad': 'Uttar Pradesh', 'gandhidham': 'Gujarat', 'gandhinagar': 'Gujarat', 'gangtok': 'Sikkim',
    'gaya': 'Bihar', 'ghaziabad': 'Uttar Pradesh', 'goa': 'Goa', 'gorakhpur': 'Uttar Pradesh',
    'greater noida': 'Uttar Pradesh', 'greater noida west': 'Uttar Pradesh', 'guntur': 'Andhra Pradesh',
    'gurgaon': 'Haryana', 'gurugram': 'Haryana', 'guwahati': 'Assam', 'gwalior': 'Madhya Pradesh',
    'haldwani': 'Uttarakhand', 'hamirpur': 'Himachal Pradesh', 'haridwar': 'Uttarakhand', 'haveri': 'Karnataka',
    'hazaribagh': 'Jharkhand', 'hisar': 'Haryana', 'hosur': 'Tamil Nadu', 'howrah': 'West Bengal',
    'hubballi': 'Karnataka', 'hubli': 'Karnataka', 'hyderabad': 'Telangana', 'idukki': 'Kerala',
    'imphal': 'Manipur', 'indore': 'Madhya Pradesh', 'itanagar': 'Arunachal Pradesh', 'jabalpur': 'Madhya Pradesh',
    'jagdalpur': 'Chhattisgarh', 'jaipur': 'Rajasthan', 'jalandhar': 'Punjab', 'jalpaiguri': 'West Bengal',
    'jammu': 'Jammu and Kashmir', 'jamnagar': 'Gujarat', 'jamshedpur': 'Jharkhand', 'jhajjar': 'Haryana',
    'jhansi': 'Uttar Pradesh', 'jhunjhunu': 'Rajasthan', 'jind': 'Haryana', 'jodhpur': 'Rajasthan',
    'jorhat': 'Assam', 'junagadh': 'Gujarat', 'kadapa': 'Andhra Pradesh', 'kakinada': 'Andhra Pradesh',
    'kalimpong': 'West Bengal', 'kalyan': 'Maharashtra', 'kangra': 'Himachal Pradesh', 'kannur': 'Kerala',
    'kanpur': 'Uttar Pradesh', 'karimnagar': 'Telangana', 'karnal': 'Haryana', 'kasauli': 'Himachal Pradesh',
    'kashipur': 'Uttarakhand', 'katra': 'Jammu and Kashmir', 'khammam': 'Telangana', 'khandwa': 'Madhya Pradesh',
    'kharagpur': 'West Bengal', 'kharar': 'Punjab', 'kochi': 'Kerala', 'kochi (cochin)': 'Kerala',
    'kodaikanal': 'Tamil Nadu', 'kohima': 'Nagaland', 'kolhapur': 'Maharashtra', 'kollam': 'Kerala',
    'korba': 'Chhattisgarh', 'kota': 'Rajasthan', 'kottayam': 'Kerala', 'kullu': 'Himachal Pradesh',
    'kumbakonam': 'Tamil Nadu', 'kurnool': 'Andhra Pradesh', 'kurseong': 'West Bengal', 'kurukshetra': 'Haryana',
    'lucknow': 'Uttar Pradesh', 'ludhiana': 'Punjab', 'madurai': 'Tamil Nadu', 'malappuram': 'Kerala',
    'manali': 'Himachal Pradesh', 'mandi': 'Himachal Pradesh', 'manesar': 'Haryana', 'mangalore': 'Karnataka',
    'mangaluru': 'Karnataka', 'mapusa': 'Goa', 'margao': 'Goa', 'mathura': 'Uttar Pradesh',
    'meerut': 'Uttar Pradesh', 'mehsana': 'Gujarat', 'mohali': 'Punjab', 'moradabad': 'Uttar Pradesh',
    'mount abu': 'Rajasthan', 'mumbai': 'Maharashtra', 'mumbra': 'Maharashtra', 'mussoorie': 'Uttarakhand',
    'muzaffarpur': 'Bihar', 'mysore': 'Karnataka', 'mysuru': 'Karnataka', 'nagercoil': 'Tamil Nadu',
    'nagpur': 'Maharashtra', 'nahan': 'Himachal Pradesh', 'nainital': 'Uttarakhand', 'nashik': 'Maharashtra',
    'navi mumbai': 'Maharashtra', 'navsari': 'Gujarat', 'nellore': 'Andhra Pradesh', 'nerul': 'Maharashtra',
    'nizamabad': 'Telangana', 'noida': 'Uttar Pradesh', 'ooty': 'Tamil Nadu', 'palakkad': 'Kerala',
    'palampur': 'Himachal Pradesh', 'palghar': 'Maharashtra', 'pali': 'Rajasthan', 'palwal': 'Haryana',
    'panchgani': 'Maharashtra', 'panchkula': 'Haryana', 'panipat': 'Haryana', 'panaji': 'Goa',
    'panvel': 'Maharashtra', 'pathanamthitta': 'Kerala', 'pathankot': 'Punjab', 'patiala': 'Punjab',
    'patna': 'Bihar', 'phagwara': 'Punjab', 'pilani': 'Rajasthan', 'pondicherry': 'Puducherry',
    'port blair': 'Andaman and Nicobar Islands', 'prayagraj': 'Uttar Pradesh', 'puducherry': 'Puducherry',
    'pune': 'Maharashtra', 'puri': 'Odisha', 'purnia': 'Bihar', 'raigarh': 'Chhattisgarh',
    'raipur': 'Chhattisgarh', 'rajahmundry': 'Andhra Pradesh', 'rajkot': 'Gujarat', 'ranchi': 'Jharkhand',
    'ranikhet': 'Uttarakhand', 'ratlam': 'Madhya Pradesh', 'rewa': 'Madhya Pradesh', 'rewari': 'Haryana',
    'rishikesh': 'Uttarakhand', 'rohtak': 'Haryana', 'roorkee': 'Uttarakhand', 'rourkela': 'Odisha',
    'rudrapur': 'Uttarakhand', 'sagar': 'Madhya Pradesh', 'salem': 'Tamil Nadu', 'sambalpur': 'Odisha',
    'sangli': 'Maharashtra', 'satna': 'Madhya Pradesh', 'secunderabad': 'Telangana',
    'north delhi': 'Delhi', 'north east delhi': 'Delhi', 'north west delhi': 'Delhi',
    'shahdara': 'Delhi', 'shillong': 'Meghalaya',
    'shimla': 'Himachal Pradesh', 'shimoga': 'Karnataka', 'shivamogga': 'Karnataka', 'sikar': 'Rajasthan',
    'silchar': 'Assam', 'siliguri': 'West Bengal', 'silvassa': 'Dadra and Nagar Haveli and Daman and Diu',
    'sirsa': 'Haryana', 'solan': 'Himachal Pradesh', 'sonipat': 'Haryana',
    'south delhi': 'Delhi', 'south east delhi': 'Delhi', 'south west delhi': 'Delhi', 'srikakulam': 'Andhra Pradesh',
    'srinagar': 'Jammu and Kashmir', 'surat': 'Gujarat', 'thane': 'Maharashtra', 'thanjavur': 'Tamil Nadu',
    'thiruvananthapuram': 'Kerala', 'thoothukudi': 'Tamil Nadu', 'thrissur': 'Kerala', 'tiruchirappalli': 'Tamil Nadu',
    'tirunelveli': 'Tamil Nadu', 'tirupati': 'Andhra Pradesh', 'tiruppur': 'Tamil Nadu', 'trivandrum': 'Kerala',
    'tumkur': 'Karnataka', 'tumakuru': 'Karnataka', 'udaipur': 'Rajasthan', 'udhampur': 'Jammu and Kashmir',
    'udupi': 'Karnataka', 'ujjain': 'Madhya Pradesh', 'una': 'Himachal Pradesh', 'vadodara': 'Gujarat',
    'vadodara (baroda)': 'Gujarat', 'valsad': 'Gujarat', 'vapi': 'Gujarat', 'varanasi': 'Uttar Pradesh',
    'vashi': 'Maharashtra', 'vellore': 'Tamil Nadu', 'vijayawada': 'Andhra Pradesh', 'visakhapatnam': 'Andhra Pradesh',
    'visakhapatnam (vizag)': 'Andhra Pradesh', 'warangal': 'Telangana', 'wayanad': 'Kerala',
    'yamuna nagar': 'Haryana', 'west delhi': 'Delhi', 'zirakpur': 'Punjab',
}


def normalize_city_label(raw) -> str:
    """Clean city label and strip state names / 'India' placeholders."""
    c = clean_text(raw)
    if not c:
        return ''
    low = c.casefold()
    if low == 'india':
        return ''
    if low == 'delhi ncr':
        return 'Delhi'
    if low == 'greater noida west':
        return 'Greater Noida'
    return c if is_city_name(c) else ''


def is_city_name(raw) -> bool:
    c = clean_text(raw)
    if not c or c.casefold() == 'india':
        return False
    return not is_state_name(c) or c.casefold() in CITY_THAT_IS_ALSO_STATE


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
