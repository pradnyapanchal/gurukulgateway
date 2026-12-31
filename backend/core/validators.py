# # """Query-string and body validation (replaces the zod schemas). Failures raise ApiError(400, 'Validation failed', {field: [msgs]})."""
# # import json
# # import re

# # from .errors import ApiError
# # from .models import FACILITY_GROUPS, GENDERS, PHOTO_CATEGORIES, RATING_KEYS, SCHOOL_TYPES

# # SCHOOL_SORTS = ['rating', '-rating', 'fee', '-fee', 'name', '-name', 'newest', 'recommended', 'fee-low', 'popularity']
# # REVIEW_SORTS = ['newest', 'oldest', 'helpful', 'rating', '-rating']
# # REVIEW_STATUSES = ['published', 'pending', 'hidden']


# # class Errors:
# #     def __init__(self):
# #         self.d: dict[str, list[str]] = {}

# #     def add(self, field, msg):
# #         self.d.setdefault(field, []).append(msg)

# #     def raise_if_any(self):
# #         if self.d:
# #             raise ApiError(400, 'Validation failed', self.d)


# # def _str(q, name, errs):
# #     v = q.get(name)
# #     return v.strip() if isinstance(v, str) and v.strip() != '' else None


# # def _enum(q, name, allowed, errs):
# #     v = _str(q, name, errs)
# #     if v is not None and v not in allowed:
# #         errs.add(name, f'Invalid option: expected one of {", ".join(allowed)}')
# #         return None
# #     return v


# # def _bool(q, name, errs):
# #     v = q.get(name)
# #     if v is None or v == '':
# #         return None
# #     if v in ('true', 'false'):
# #         return v == 'true'
# #     errs.add(name, 'Invalid input: expected boolean')
# #     return None


# # def _num(q, name, errs, *, integer=False, minimum=None, maximum=None, default=None):
# #     v = q.get(name)
# #     if v is None or v == '':
# #         return default
# #     try:
# #         n = float(v)
# #     except ValueError:
# #         errs.add(name, 'Invalid input: expected number')
# #         return default
# #     if integer and not n.is_integer():
# #         errs.add(name, 'Invalid input: expected int')
# #         return default
# #     if minimum is not None and n < minimum:
# #         errs.add(name, f'Too small: expected number to be >={minimum}')
# #         return default
# #     if maximum is not None and n > maximum:
# #         errs.add(name, f'Too big: expected number to be <={maximum}')
# #         return default
# #     return int(n) if integer else n


# # def school_list_query(q) -> dict:
# #     e = Errors()
# #     out = {
# #         'q': _str(q, 'q', e), 'city': _str(q, 'city', e), 'state': _str(q, 'state', e),
# #         'type': _enum(q, 'type', SCHOOL_TYPES, e), 'board': _str(q, 'board', e), 'gender': _enum(q, 'gender', GENDERS, e),
# #         'minFee': _num(q, 'minFee', e, minimum=0), 'maxFee': _num(q, 'maxFee', e, minimum=0),
# #         'admissionsOpen': _bool(q, 'admissionsOpen', e), 'hostel': _bool(q, 'hostel', e),
# #         'sort': _enum(q, 'sort', SCHOOL_SORTS, e) or '-rating',
# #         'page': _num(q, 'page', e, integer=True, minimum=1, default=1),
# #         'limit': _num(q, 'limit', e, integer=True, minimum=1, maximum=100, default=20),
# #     }
# #     e.raise_if_any()
# #     return out


# # def related_list_query(q) -> dict:
# #     e = Errors()
# #     out = {
# #         'schoolId': _num(q, 'schoolId', e, integer=True, minimum=1),
# #         'page': _num(q, 'page', e, integer=True, minimum=1, default=1),
# #         'limit': _num(q, 'limit', e, integer=True, minimum=1, maximum=200, default=50),
# #         'status': _enum(q, 'status', REVIEW_STATUSES, e),
# #         'minRating': _num(q, 'minRating', e, minimum=1, maximum=5),
# #         'sort': _enum(q, 'sort', REVIEW_SORTS, e) or 'newest',
# #         'group': _enum(q, 'group', FACILITY_GROUPS, e),
# #         'category': _enum(q, 'category', PHOTO_CATEGORIES, e),
# #     }
# #     e.raise_if_any()
# #     return out


# # def json_body(request) -> dict:
# #     try:
# #         body = json.loads(request.body or b'null')
# #     except json.JSONDecodeError:
# #         raise ApiError(400, 'Invalid JSON body')
# #     if not isinstance(body, dict):
# #         raise ApiError(400, 'Validation failed', {'body': ['Invalid input: expected object']})
# #     return body


# # def public_review_body(body: dict) -> dict:
# #     """createReviewSchema + the publicReview step: parents can only send these fields; the review is held as 'pending'."""
# #     e = Errors()
# #     author = body.get('author')
# #     if not isinstance(author, str) or not 1 <= len(author.strip()) <= 120:
# #         e.add('author', 'Enter your name (1-120 characters)')
# #     rating = body.get('rating')
# #     if isinstance(rating, bool) or not isinstance(rating, (int, float)) or not 1 <= rating <= 5:
# #         e.add('rating', 'Rating must be a number from 1 to 5')
# #     for name, mx in (('role', 40), ('title', 200), ('text', 3000)):
# #         v = body.get(name)
# #         if v is not None and (not isinstance(v, str) or len(v.strip()) > mx):
# #             e.add(name, f'Must be text of at most {mx} characters')
# #     e.raise_if_any()
# #     return {
# #         'author': author.strip(), 'rating': rating,
# #         'role': (body.get('role') or 'Parent').strip(), 'title': (body.get('title') or '').strip() or None,
# #         'text': (body.get('text') or '').strip(), 'status': 'pending', 'verified': False, 'helpful': 0,
# #     }


# # CLASS_OPTIONS = ['Playgroup', 'Nursery', 'LKG', 'UKG'] + [f'Class {i}' for i in range(1, 13)]
# # _EMAIL = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
# # _PHONE = re.compile(r'^[6-9]\d{9}$')


# # def _email(body, e, field='email'):
# #     v = body.get(field)
# #     v = v.strip().lower() if isinstance(v, str) else ''
# #     if not v or len(v) > 254 or not _EMAIL.match(v):
# #         e.add(field, 'Enter a valid email address')
# #     return v


# # def login_body(body: dict) -> dict:
# #     e = Errors()
# #     email = _email(body, e)
# #     pw = body.get('password')
# #     if not isinstance(pw, str) or not 1 <= len(pw) <= 128:
# #         e.add('password', 'Enter your password')
# #     portal = body.get('portal')
# #     if portal not in (None, 'owner'):
# #         e.add('portal', 'Invalid option')
# #     e.raise_if_any()
# #     return {'email': email, 'password': pw, 'portal': portal}


# # def register_body(body: dict) -> dict:
# #     e = Errors()
# #     out = {}
# #     for f in ('firstName', 'lastName'):
# #         v = body.get(f)
# #         if not isinstance(v, str) or not 1 <= len(v.strip()) <= 60:
# #             e.add(f, 'Required (max 60 characters)')
# #         out[f] = (v or '').strip()
# #     if body.get('classApplying') not in CLASS_OPTIONS:
# #         e.add('classApplying', 'Select a valid class')
# #     out['classApplying'] = body.get('classApplying')
# #     out['email'] = _email(body, e)
# #     phone = body.get('phone')
# #     if not isinstance(phone, str) or not _PHONE.match(phone.strip()):
# #         e.add('phone', 'Enter a valid 10-digit Indian mobile number')
# #     out['phone'] = (phone or '').strip()
# #     pw = body.get('password')
# #     if not isinstance(pw, str) or not 8 <= len(pw) <= 128:
# #         e.add('password', 'At least 8 characters')
# #     if body.get('confirmPassword') != pw:
# #         e.add('confirmPassword', 'Passwords do not match')
# #     if body.get('consent') is not True:
# #         e.add('consent', 'Please accept the terms and privacy policy')
# #     out['password'] = pw
# #     e.raise_if_any()
# #     return out





































































# """Query-string and body validation (replaces the zod schemas). Failures raise ApiError(400, 'Validation failed', {field: [msgs]})."""
# import json
# import re

# from .errors import ApiError
# from .models import FACILITY_GROUPS, GENDERS, PHOTO_CATEGORIES, RATING_KEYS, SCHOOL_TYPES

# SCHOOL_SORTS = ['rating', '-rating', 'fee', '-fee', 'name', '-name', 'newest', 'recommended', 'fee-low', 'popularity']
# REVIEW_SORTS = ['newest', 'oldest', 'helpful', 'rating', '-rating']
# REVIEW_STATUSES = ['published', 'pending', 'hidden']


# class Errors:
#     def __init__(self):
#         self.d: dict[str, list[str]] = {}

#     def add(self, field, msg):
#         self.d.setdefault(field, []).append(msg)

#     def raise_if_any(self):
#         if self.d:
#             raise ApiError(400, 'Validation failed', self.d)


# def _str(q, name, errs):
#     v = q.get(name)
#     return v.strip() if isinstance(v, str) and v.strip() != '' else None


# def _enum(q, name, allowed, errs):
#     v = _str(q, name, errs)
#     if v is not None and v not in allowed:
#         errs.add(name, f'Invalid option: expected one of {", ".join(allowed)}')
#         return None
#     return v


# def _bool(q, name, errs):
#     v = q.get(name)
#     if v is None or v == '':
#         return None
#     if v in ('true', 'false'):
#         return v == 'true'
#     errs.add(name, 'Invalid input: expected boolean')
#     return None


# def _num(q, name, errs, *, integer=False, minimum=None, maximum=None, default=None):
#     v = q.get(name)
#     if v is None or v == '':
#         return default
#     try:
#         n = float(v)
#     except ValueError:
#         errs.add(name, 'Invalid input: expected number')
#         return default
#     if integer and not n.is_integer():
#         errs.add(name, 'Invalid input: expected int')
#         return default
#     if minimum is not None and n < minimum:
#         errs.add(name, f'Too small: expected number to be >={minimum}')
#         return default
#     if maximum is not None and n > maximum:
#         errs.add(name, f'Too big: expected number to be <={maximum}')
#         return default
#     return int(n) if integer else n


# def school_list_query(q) -> dict:
#     e = Errors()
#     out = {
#         'q': _str(q, 'q', e), 'city': _str(q, 'city', e), 'state': _str(q, 'state', e),
#         'type': _enum(q, 'type', SCHOOL_TYPES, e), 'board': _str(q, 'board', e), 'gender': _enum(q, 'gender', GENDERS, e),
#         'minFee': _num(q, 'minFee', e, minimum=0), 'maxFee': _num(q, 'maxFee', e, minimum=0),
#         'admissionsOpen': _bool(q, 'admissionsOpen', e), 'hostel': _bool(q, 'hostel', e),
#         'sort': _enum(q, 'sort', SCHOOL_SORTS, e) or '-rating',
#         'page': _num(q, 'page', e, integer=True, minimum=1, default=1),
#         'limit': _num(q, 'limit', e, integer=True, minimum=1, maximum=300, default=20),
#     }
#     e.raise_if_any()
#     return out


# def related_list_query(q) -> dict:
#     e = Errors()
#     out = {
#         'schoolId': _num(q, 'schoolId', e, integer=True, minimum=1),
#         'page': _num(q, 'page', e, integer=True, minimum=1, default=1),
#         'limit': _num(q, 'limit', e, integer=True, minimum=1, maximum=200, default=50),
#         'status': _enum(q, 'status', REVIEW_STATUSES, e),
#         'minRating': _num(q, 'minRating', e, minimum=1, maximum=5),
#         'sort': _enum(q, 'sort', REVIEW_SORTS, e) or 'newest',
#         'group': _enum(q, 'group', FACILITY_GROUPS, e),
#         'category': _enum(q, 'category', PHOTO_CATEGORIES, e),
#     }
#     e.raise_if_any()
#     return out


# def json_body(request) -> dict:
#     try:
#         body = json.loads(request.body or b'null')
#     except json.JSONDecodeError:
#         raise ApiError(400, 'Invalid JSON body')
#     if not isinstance(body, dict):
#         raise ApiError(400, 'Validation failed', {'body': ['Invalid input: expected object']})
#     return body


# def public_review_body(body: dict) -> dict:
#     """createReviewSchema + the publicReview step: parents can only send these fields; the review is held as 'pending'."""
#     e = Errors()
#     author = body.get('author')
#     if not isinstance(author, str) or not 1 <= len(author.strip()) <= 120:
#         e.add('author', 'Enter your name (1-120 characters)')
#     rating = body.get('rating')
#     if isinstance(rating, bool) or not isinstance(rating, (int, float)) or not 1 <= rating <= 5:
#         e.add('rating', 'Rating must be a number from 1 to 5')
#     for name, mx in (('role', 40), ('title', 200), ('text', 3000)):
#         v = body.get(name)
#         if v is not None and (not isinstance(v, str) or len(v.strip()) > mx):
#             e.add(name, f'Must be text of at most {mx} characters')
#     e.raise_if_any()
#     return {
#         'author': author.strip(), 'rating': rating,
#         'role': (body.get('role') or 'Parent').strip(), 'title': (body.get('title') or '').strip() or None,
#         'text': (body.get('text') or '').strip(), 'status': 'pending', 'verified': False, 'helpful': 0,
#     }


# CLASS_OPTIONS = ['Playgroup', 'Nursery', 'LKG', 'UKG'] + [f'Class {i}' for i in range(1, 13)]
# _EMAIL = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
# _PHONE = re.compile(r'^[6-9]\d{9}$')


# def _email(body, e, field='email'):
#     v = body.get(field)
#     v = v.strip().lower() if isinstance(v, str) else ''
#     if not v or len(v) > 254 or not _EMAIL.match(v):
#         e.add(field, 'Enter a valid email address')
#     return v


# def login_body(body: dict) -> dict:
#     e = Errors()
#     email = _email(body, e)
#     pw = body.get('password')
#     if not isinstance(pw, str) or not 1 <= len(pw) <= 128:
#         e.add('password', 'Enter your password')
#     portal = body.get('portal')
#     if portal not in (None, 'owner'):
#         e.add('portal', 'Invalid option')
#     e.raise_if_any()
#     return {'email': email, 'password': pw, 'portal': portal}


# def register_body(body: dict) -> dict:
#     e = Errors()
#     out = {}
#     for f in ('firstName', 'lastName'):
#         v = body.get(f)
#         if not isinstance(v, str) or not 1 <= len(v.strip()) <= 60:
#             e.add(f, 'Required (max 60 characters)')
#         out[f] = (v or '').strip()
#     if body.get('classApplying') not in CLASS_OPTIONS:
#         e.add('classApplying', 'Select a valid class')
#     out['classApplying'] = body.get('classApplying')
#     out['email'] = _email(body, e)
#     phone = body.get('phone')
#     if not isinstance(phone, str) or not _PHONE.match(phone.strip()):
#         e.add('phone', 'Enter a valid 10-digit Indian mobile number')
#     out['phone'] = (phone or '').strip()
#     pw = body.get('password')
#     if not isinstance(pw, str) or not 8 <= len(pw) <= 128:
#         e.add('password', 'At least 8 characters')
#     if body.get('confirmPassword') != pw:
#         e.add('confirmPassword', 'Passwords do not match')
#     if body.get('consent') is not True:
#         e.add('consent', 'Please accept the terms and privacy policy')
#     out['password'] = pw
#     e.raise_if_any()
#     return out























"""Query-string and body validation (replaces the zod schemas). Failures raise ApiError(400, 'Validation failed', {field: [msgs]})."""
import json
import re

from .errors import ApiError
from .models import FACILITY_GROUPS, GENDERS, PHOTO_CATEGORIES, RATING_KEYS, SCHOOL_TYPES

SCHOOL_SORTS = ['rating', '-rating', 'fee', '-fee', 'name', '-name', 'newest', 'recommended', 'fee-low', 'popularity']
REVIEW_SORTS = ['newest', 'oldest', 'helpful', 'rating', '-rating']
REVIEW_STATUSES = ['published', 'pending', 'hidden']


class Errors:
    def __init__(self):
        self.d: dict[str, list[str]] = {}

    def add(self, field, msg):
        self.d.setdefault(field, []).append(msg)

    def raise_if_any(self):
        if self.d:
            raise ApiError(400, 'Validation failed', self.d)


def _str(q, name, errs):
    v = q.get(name)
    return v.strip() if isinstance(v, str) and v.strip() != '' else None


def _enum(q, name, allowed, errs):
    v = _str(q, name, errs)
    if v is not None and v not in allowed:
        errs.add(name, f'Invalid option: expected one of {", ".join(allowed)}')
        return None
    return v


def _bool(q, name, errs):
    v = q.get(name)
    if v is None or v == '':
        return None
    if v in ('true', 'false'):
        return v == 'true'
    errs.add(name, 'Invalid input: expected boolean')
    return None


def _num(q, name, errs, *, integer=False, minimum=None, maximum=None, default=None):
    v = q.get(name)
    if v is None or v == '':
        return default
    try:
        n = float(v)
    except ValueError:
        errs.add(name, 'Invalid input: expected number')
        return default
    if integer and not n.is_integer():
        errs.add(name, 'Invalid input: expected int')
        return default
    if minimum is not None and n < minimum:
        errs.add(name, f'Too small: expected number to be >={minimum}')
        return default
    if maximum is not None and n > maximum:
        errs.add(name, f'Too big: expected number to be <={maximum}')
        return default
    return int(n) if integer else n


def school_list_query(q) -> dict:
    e = Errors()
    out = {
        'q': _str(q, 'q', e), 'city': _str(q, 'city', e), 'state': _str(q, 'state', e),
        'type': _enum(q, 'type', SCHOOL_TYPES, e), 'board': _str(q, 'board', e), 'gender': _enum(q, 'gender', GENDERS, e),
        'minFee': _num(q, 'minFee', e, minimum=0), 'maxFee': _num(q, 'maxFee', e, minimum=0),
        'admissionsOpen': _bool(q, 'admissionsOpen', e), 'hostel': _bool(q, 'hostel', e),
        'sort': _enum(q, 'sort', SCHOOL_SORTS, e) or '-rating',
        'page': _num(q, 'page', e, integer=True, minimum=1, default=1),
        'limit': _num(q, 'limit', e, integer=True, minimum=1, maximum=300, default=20),
    }
    e.raise_if_any()
    return out


def related_list_query(q) -> dict:
    e = Errors()
    out = {
        'schoolId': _num(q, 'schoolId', e, integer=True, minimum=1),
        'page': _num(q, 'page', e, integer=True, minimum=1, default=1),
        'limit': _num(q, 'limit', e, integer=True, minimum=1, maximum=200, default=50),
        'status': _enum(q, 'status', REVIEW_STATUSES, e),
        'minRating': _num(q, 'minRating', e, minimum=1, maximum=5),
        'sort': _enum(q, 'sort', REVIEW_SORTS, e) or 'newest',
        'group': _enum(q, 'group', FACILITY_GROUPS, e),
        'category': _enum(q, 'category', PHOTO_CATEGORIES, e),
    }
    e.raise_if_any()
    return out


def json_body(request) -> dict:
    try:
        body = json.loads(request.body or b'null')
    except json.JSONDecodeError:
        raise ApiError(400, 'Invalid JSON body')
    if not isinstance(body, dict):
        raise ApiError(400, 'Validation failed', {'body': ['Invalid input: expected object']})
    return body


def public_review_body(body: dict) -> dict:
    """Flexible parent review submission: supports rating-only, text-only, category-only (e.g. only Infrastructure), or full reviews."""
    e = Errors()
    author = (body.get('author') or 'Anonymous Parent')
    if not isinstance(author, str) or not 1 <= len(author.strip()) <= 120:
        e.add('author', 'Enter your name (1-120 characters)')

    raw_ratings = body.get('ratings')
    clean_ratings = {}
    numeric_scores = []
    if isinstance(raw_ratings, dict):
        for k, v in raw_ratings.items():
            key = str(k).strip()[:60]
            if not key:
                continue
            if isinstance(v, (int, float)) and not isinstance(v, bool) and 1 <= v <= 5:
                clean_ratings[key] = round(float(v), 1)
                numeric_scores.append(float(v))
            elif isinstance(v, dict):
                entry = {}
                rv = v.get('rating')
                cv = v.get('comment')
                if isinstance(rv, (int, float)) and not isinstance(rv, bool) and 1 <= rv <= 5:
                    entry['rating'] = round(float(rv), 1)
                    numeric_scores.append(float(rv))
                if isinstance(cv, str) and cv.strip():
                    entry['comment'] = cv.strip()[:600]
                if entry:
                    clean_ratings[key] = entry

    text_val = (body.get('text') or '').strip() if isinstance(body.get('text'), str) else ''
    rating = body.get('rating')
    if rating is None or rating == 0:
        if numeric_scores:
            rating = round(sum(numeric_scores) / len(numeric_scores), 1)
        elif text_val or clean_ratings:
            rating = 4.0
        else:
            e.add('rating', 'Provide an overall rating, a category rating/comment, or a written review')
    elif isinstance(rating, bool) or not isinstance(rating, (int, float)) or not 1 <= rating <= 5:
        e.add('rating', 'Rating must be a number from 1 to 5')

    for name, mx in (('role', 40), ('title', 200), ('text', 3000)):
        v = body.get(name)
        if v is not None and (not isinstance(v, str) or len(v.strip()) > mx):
            e.add(name, f'Must be text of at most {mx} characters')
    e.raise_if_any()
    return {
        'author': author.strip(),
        'rating': float(rating),
        'role': (body.get('role') or 'Parent').strip(),
        'title': (body.get('title') or '').strip() or None,
        'text': text_val,
        'ratings': clean_ratings or None,
        'status': 'pending',
        'verified': False,
        'helpful': 0,
    }


CLASS_OPTIONS = ['Playgroup', 'Nursery', 'LKG', 'UKG'] + [f'Class {i}' for i in range(1, 13)]
_EMAIL = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
_PHONE = re.compile(r'^[6-9]\d{9}$')


def _email(body, e, field='email'):
    v = body.get(field)
    v = v.strip().lower() if isinstance(v, str) else ''
    if not v or len(v) > 254 or not _EMAIL.match(v):
        e.add(field, 'Enter a valid email address')
    return v


def login_body(body: dict) -> dict:
    e = Errors()
    email = _email(body, e)
    pw = body.get('password')
    if not isinstance(pw, str) or not 1 <= len(pw) <= 128:
        e.add('password', 'Enter your password')
    portal = body.get('portal')
    if portal not in (None, 'owner'):
        e.add('portal', 'Invalid option')
    e.raise_if_any()
    return {'email': email, 'password': pw, 'portal': portal}


def register_body(body: dict) -> dict:
    e = Errors()
    out = {}
    for f in ('firstName', 'lastName'):
        v = body.get(f)
        if not isinstance(v, str) or not 1 <= len(v.strip()) <= 60:
            e.add(f, 'Required (max 60 characters)')
        out[f] = (v or '').strip()
    if body.get('classApplying') not in CLASS_OPTIONS:
        e.add('classApplying', 'Select a valid class')
    out['classApplying'] = body.get('classApplying')
    out['email'] = _email(body, e)
    phone = body.get('phone')
    if not isinstance(phone, str) or not _PHONE.match(phone.strip()):
        e.add('phone', 'Enter a valid 10-digit Indian mobile number')
    out['phone'] = (phone or '').strip()
    pw = body.get('password')
    if not isinstance(pw, str) or not 8 <= len(pw) <= 128:
        e.add('password', 'At least 8 characters')
    if body.get('confirmPassword') != pw:
        e.add('confirmPassword', 'Passwords do not match')
    if body.get('consent') is not True:
        e.add('consent', 'Please accept the terms and privacy policy')
    out['schoolType'] = str(body.get('schoolType') or 'Boarding School').strip()
    out['preferredCity'] = str(body.get('preferredCity') or '').strip()
    out['password'] = pw
    e.raise_if_any()
    return out
