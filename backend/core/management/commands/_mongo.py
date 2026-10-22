"""Shared, READ-ONLY MongoDB access + document->model converters used by the migration and verification commands."""
import os
from datetime import datetime, timezone as dt_tz
from urllib.parse import urlparse

from bson import ObjectId
from django.core.management.base import CommandError

from core import models as m
from core.helpers import class_levels_for, fee_label_for, initials_for, slug_for

# Mongoose collection names -> what this batch migrates. Everything else is reported but left alone.
MIGRATED = ['users', 'counters', 'institutions', 'schools', 'reviews', 'facilities', 'photos', 'refreshsessions',
            'schoolregistrations', 'notifications', 'captchas', 'signupverifications', 'auditlogs']

# Foreign keys: collection -> {column: (target collection, nullable)}. A broken link is never dropped silently:
# non-nullable -> the record is skipped and saved to backups/orphans-*.jsonl; nullable -> link cleared, record kept, also logged.
FK_SPEC = {
    'institutions': {'owner_id': ('users', False)},
    'schools': {'owner_id': ('users', True), 'institution_id': ('institutions', True)},
    'reviews': {'school_id': ('schools', False)},
    'facilities': {'school_id': ('schools', False)},
    'photos': {'school_id': ('schools', False), 'owner_id': ('users', True)},
    'refreshsessions': {'user_id': ('users', False)},
    'schoolregistrations': {'owner_id': ('users', False), 'reviewed_by_id': ('users', True), 'school_id': ('schools', True)},
    'notifications': {'user_id': ('users', False)},
    'auditlogs': {'actor_id': ('users', True)},
}


def connect(uri: str | None, dbname: str | None):
    from pymongo import MongoClient
    uri = uri or os.environ.get('MONGODB_URI')
    if not uri:
        raise CommandError('Set MONGODB_URI (or pass --mongo-uri).')
    client = MongoClient(uri, tz_aware=True, serverSelectionTimeoutMS=8000)
    name = dbname or urlparse(uri).path.lstrip('/') or 'gurukulgateway'
    return client, client[name]


def jsonable(v):
    """datetimes -> ISO strings, ObjectId -> str, recursively (for nested JSONB columns)."""
    if isinstance(v, datetime):
        return v.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{v.microsecond // 1000:03d}Z'
    if isinstance(v, ObjectId):
        return str(v)
    if isinstance(v, dict):
        return {k: jsonable(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [jsonable(x) for x in v]
    return v


def _s(v, default=None):
    return default if v is None else str(v)


def _i(v, default=None):
    if v is None or v == '':
        return default
    try:
        return int(round(float(v)))
    except (TypeError, ValueError):
        return default


def _f(v, default=None):
    if v is None or v == '':
        return default
    try:
        return float(v)
    except (TypeError, ValueError):
        return default


def _b(v, default=False):
    return default if v is None else bool(v)


def _l(v):
    return [str(x) for x in v] if isinstance(v, list) else []


def _d(v):
    if v is None:
        return None
    return v if isinstance(v, datetime) else None


def _oid(v):
    return None if v is None else str(v)


def _ts(d):
    """createdAt/updatedAt verbatim. If a hand-inserted document has none, use the moment its ObjectId was minted (deterministic)."""
    oid = d.get('_id')
    fallback = oid.generation_time if isinstance(oid, ObjectId) else datetime(1970, 1, 1, tzinfo=dt_tz.utc)
    created = _d(d.get('createdAt')) or _d(d.get('reviewedOn')) or fallback
    return {'created_at': created, 'updated_at': _d(d.get('updatedAt')) or created}
SCHOOL_EXTRA_KEYS = {
    'sessionStart', 'documents', 'admission', 'ownership', 'district',
    'sourceNote', 'extracurricular', 'coordinates', 'facilitiesAll',
    'programmes', 'images', 'feeBand', 'network', 'feeNote', 'pin',
    'profileScore', 'feeRows', 'similar', 'fees', 'levels', 'yearsOld',
    'contact', 'faqs', 'updated', 'nearby', 'activities', 'counsellor',
    'locality', 'techTools', 'similarNames', 'featured', 'established',
    'feeComponents', 'ratingBreakdown', 'ratingParams', 'campus',
    'security', 'partnerFromPromotion',
}

# ---- known keys: anything else found in Mongo is reported (so a forgotten field can never silently vanish) ----
COMMON = {'_id', '__v', 'createdAt', 'updatedAt'}
KNOWN = {
    'users': COMMON | {'firstName', 'lastName', 'email', 'phone', 'classApplying', 'passwordHash', 'role', 'status', 'emailVerified', 'phoneVerified', 'lastLoginAt'},
    'counters': {'_id', 'seq', '__v'},
    'schools': COMMON | {'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'classLevels', 'gender', 'session',
                         'description', 'hostel', 'rating', 'reviews', 'feeMin', 'feeMax', 'feeLabel', 'status', 'institutionId', 'verification', 'logo',
                         'pinRecommended', 'branchName', 'isMainCampus', 'reviewNote', 'submittedAt', 'verified', 'ownerId', 'admissionsOpen',
                         'international', 'partner', 'categories', 'facilities', 'image', 'sourceUrl', 'views', 'parentRating', 'address', 'lat', 'lng',
                         'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results', 'studentTeacherRatio', 'campusSize', 'boardingType',
                         'medium', 'academicSession', 'languages', 'applicationFee', 'email', 'website', 'phone', 'awards', 'ratingParameters'} | SCHOOL_EXTRA_KEYS,
    'reviews': COMMON | {'id', 'schoolId', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful', 'reviewedOn', 'source', 'status'},
    'facilities': COMMON | {'id', 'schoolId', 'group', 'name', 'description', 'available', 'icon', 'sortOrder'},
    'photos': COMMON | {'id', 'schoolId', 'url', 'caption', 'category', 'ownerId', 'role', 'status', 'reviewNote', 'reviewedAt', 'fileId', 'isCover', 'sortOrder'},
    'refreshsessions': COMMON | {'userId', 'familyId', 'tokenHash', 'expiresAt', 'revokedAt', 'userAgent', 'ip'},
    'institutions': COMMON | {'ownerId', 'name', 'trustName', 'website', 'description', 'foundedYear'},
    'schoolregistrations': COMMON | {'schoolName', 'schoolType', 'schoolEmail', 'schoolPhone', 'website', 'ownerName', 'ownerEmail', 'ownerPhone',
                                     'emailVerified', 'phoneVerified', 'consentAt', 'signupIp', 'ownerId', 'state', 'city', 'locality', 'address',
                                     'status', 'verified', 'reviewNote', 'reviewedBy', 'reviewedAt', 'schoolId'},
    'notifications': COMMON | {'userId', 'type', 'title', 'body', 'link', 'readAt'},
    'captchas': COMMON | {'cid', 'answerHash', 'expiresAt', 'usedAt'},
    'signupverifications': COMMON | {'channel', 'target', 'codeHash', 'expiresAt', 'attempts', 'verifiedAt', 'consumedAt', 'ip'},
    'auditlogs': COMMON | {'actorId', 'action', 'targetType', 'targetId', 'meta', 'ip'},
}


def user_from(d):
    return m.User(id=str(d['_id']), first_name=_s(d.get('firstName'), ''), last_name=_s(d.get('lastName'), ''), email=_s(d.get('email'), '').lower(),
                  phone=_s(d.get('phone')), class_applying=_s(d.get('classApplying')), password_hash=_s(d.get('passwordHash')),
                  role=_s(d.get('role'), 'parent'), status=_s(d.get('status'), 'active'), email_verified=_b(d.get('emailVerified')),
                  phone_verified=_b(d.get('phoneVerified')), last_login_at=_d(d.get('lastLoginAt')), **_ts(d))


def school_from(d):
    name, city, area = _s(d.get('name'), ''), _s(d.get('city'), ''), _s(d.get('area'), '')
    classes = _s(d.get('classes'), '')
    fee_min, fee_max = _f(d.get('feeMin'), 0.0), _f(d.get('feeMax'), 0.0)
    if fee_max < fee_min:
        fee_max = fee_min
    return m.School(
        id=_i(d.get('id')), slug=_s(d.get('slug')) or slug_for(name, area, city), name=name,
        initials=_s(d.get('initials')) or initials_for(name), city=city, state=_s(d.get('state'), ''), area=area,
        type=_s(d.get('type'), 'Day School'), boards=_l(d.get('boards')), classes=classes,
        class_levels=_l(d.get('classLevels')) or class_levels_for(classes), gender=_s(d.get('gender'), 'Co-ed'),
        session=_s(d.get('session'), '2027-28'), description=_s(d.get('description'), ''), hostel=_b(d.get('hostel')),
        rating=_f(d.get('rating'), 0.0), reviews=_i(d.get('reviews'), 0), fee_min=fee_min, fee_max=fee_max,
        fee_label=_s(d.get('feeLabel')) or fee_label_for(fee_min, fee_max), status=_s(d.get('status'), 'approved'),
        institution_id=_oid(d.get('institutionId')), verification=jsonable(d.get('verification') or {'level': 'none'}),
        logo=_s(d.get('logo')), pin_recommended=_b(d.get('pinRecommended')), branch_name=_s(d.get('branchName')),
        is_main_campus=_b(d.get('isMainCampus'), True), review_note=_s(d.get('reviewNote')), submitted_at=_d(d.get('submittedAt')),
        verified=_b(d.get('verified')), owner_id=_oid(d.get('ownerId')), admissions_open=_b(d.get('admissionsOpen'), True),
        international=_b(d.get('international')), partner=_b(d.get('partner')), categories=_l(d.get('categories')),
        facilities=_l(d.get('facilities')), image=_s(d.get('image')), source_url=_s(d.get('sourceUrl')), views=_i(d.get('views')),
        parent_rating=_f(d.get('parentRating')), address=_s(d.get('address')), lat=_f(d.get('lat')), lng=_f(d.get('lng')),
        founded=_i(d.get('founded')), highlights=_l(d.get('highlights')), gallery=_l(d.get('gallery')),
        videos=jsonable(d.get('videos') or []), alumni=jsonable(d.get('alumni') or []), results=jsonable(d.get('results') or []),
        student_teacher_ratio=_s(d.get('studentTeacherRatio')), campus_size=_s(d.get('campusSize')),
        boarding_type=_s(d.get('boardingType')), medium=_s(d.get('medium')), academic_session=_s(d.get('academicSession')),
        languages=_l(d.get('languages')), application_fee=_f(d.get('applicationFee')), email=_s(d.get('email')),
        website=_s(d.get('website')), phone=_s(d.get('phone')), 
        
#         awards=_l(d.get('awards')),
        
#         rating_parameters=jsonable(d['ratingParameters']) if d.get('ratingParameters') else None, **_ts(d)),
#     mongo_extra=jsonable({
#     key: d[key]
#     for key in SCHOOL_EXTRA_KEYS
#     if key in d
# }),


        awards=_l(d.get('awards')),
        rating_parameters=(
            jsonable(d['ratingParameters'])
            if d.get('ratingParameters')
            else None
        ),
        mongo_extra=jsonable({
            key: d[key]
            for key in SCHOOL_EXTRA_KEYS
            if key in d
        }),
        **_ts(d),
    )




def review_from(d):
    return m.Review(id=_i(d.get('id')), school_id=_i(d.get('schoolId')), author=_s(d.get('author'), ''), role=_s(d.get('role'), 'Parent'),
                    rating=_f(d.get('rating'), 0.0), title=_s(d.get('title')), text=_s(d.get('text'), ''),
                    ratings=jsonable(d['ratings']) if d.get('ratings') else None, verified=_b(d.get('verified')),
                    helpful=_i(d.get('helpful'), 0), reviewed_on=_d(d.get('reviewedOn')) or _ts(d)['created_at'],
                    source=_s(d.get('source')), status=_s(d.get('status'), 'published'), **_ts(d))


def facility_from(d):
    return m.Facility(id=_i(d.get('id')), school_id=_i(d.get('schoolId')), group=_s(d.get('group'), 'Other'), name=_s(d.get('name'), ''),
                      description=_s(d.get('description'), ''), available=_b(d.get('available'), True), icon=_s(d.get('icon')),
                      sort_order=_i(d.get('sortOrder'), 0), **_ts(d))


def photo_from(d):
    return m.Photo(id=_i(d.get('id')), school_id=_i(d.get('schoolId')), url=_s(d.get('url'), ''), caption=_s(d.get('caption'), ''),
                   category=_s(d.get('category'), 'Other'), owner_id=_oid(d.get('ownerId')), role=_s(d.get('role'), 'gallery'),
                   status=_s(d.get('status'), 'approved'), review_note=_s(d.get('reviewNote')), reviewed_at=_d(d.get('reviewedAt')),
                   file_id=_s(d.get('fileId')), is_cover=_b(d.get('isCover')), sort_order=_i(d.get('sortOrder'), 0), **_ts(d))


def session_from(d):
    return m.RefreshSession(id=str(d['_id']), user_id=_oid(d.get('userId')), family_id=_s(d.get('familyId'), ''), token_hash=_s(d.get('tokenHash'), ''),
                            expires_at=_d(d.get('expiresAt')) or _ts(d)['created_at'], revoked_at=_d(d.get('revokedAt')),
                            user_agent=_s(d.get('userAgent')), ip=_s(d.get('ip')), **_ts(d))


def counter_from(d):
    return m.Counter(key=str(d['_id']), seq=_i(d.get('seq'), 0))


CONVERTERS = {'users': user_from, 'counters': counter_from, 'schools': school_from, 'reviews': review_from,
              'facilities': facility_from, 'photos': photo_from, 'refreshsessions': session_from}
MODELS = {'users': m.User, 'counters': m.Counter, 'schools': m.School, 'reviews': m.Review,
          'facilities': m.Facility, 'photos': m.Photo, 'refreshsessions': m.RefreshSession}


def institution_from(d):
    return m.Institution(id=str(d['_id']), owner_id=_oid(d.get('ownerId')), name=_s(d.get('name'), ''), trust_name=_s(d.get('trustName')),
                         website=_s(d.get('website')), description=_s(d.get('description')), founded_year=_i(d.get('foundedYear')), **_ts(d))


def registration_from(d):
    return m.SchoolRegistration(
        id=str(d['_id']), school_name=_s(d.get('schoolName'), ''), school_type=_s(d.get('schoolType'), 'Day School'),
        school_email=_s(d.get('schoolEmail'), '').lower(), school_phone=_s(d.get('schoolPhone'), ''), website=_s(d.get('website')),
        owner_name=_s(d.get('ownerName'), ''), owner_email=_s(d.get('ownerEmail')), owner_phone=_s(d.get('ownerPhone')),
        email_verified=_b(d.get('emailVerified')), phone_verified=_b(d.get('phoneVerified')), consent_at=_d(d.get('consentAt')),
        signup_ip=_s(d.get('signupIp')), owner_id=_oid(d.get('ownerId')), state=_s(d.get('state'), ''), city=_s(d.get('city'), ''),
        locality=_s(d.get('locality'), ''), address=_s(d.get('address'), ''), status=_s(d.get('status'), 'pending'),
        verified=_b(d.get('verified')), review_note=_s(d.get('reviewNote')), reviewed_by_id=_oid(d.get('reviewedBy')),
        reviewed_at=_d(d.get('reviewedAt')), school_id=_i(d.get('schoolId')), **_ts(d))


def notification_from(d):
    ts = _ts(d)
    return m.Notification(id=str(d['_id']), user_id=_oid(d.get('userId')), type=_s(d.get('type'), ''), title=_s(d.get('title'), ''),
                          body=_s(d.get('body'), ''), link=_s(d.get('link')), read_at=_d(d.get('readAt')), created_at=ts['created_at'])


def captcha_from(d):
    return m.Captcha(id=str(d['_id']), cid=_s(d.get('cid'), ''), answer_hash=_s(d.get('answerHash'), ''),
                     expires_at=_d(d.get('expiresAt')) or _ts(d)['created_at'], used_at=_d(d.get('usedAt')), **_ts(d))


def signup_verification_from(d):
    return m.SignupVerification(id=str(d['_id']), channel=_s(d.get('channel'), 'email'), target=_s(d.get('target'), ''),
                                code_hash=_s(d.get('codeHash'), ''), expires_at=_d(d.get('expiresAt')) or _ts(d)['created_at'],
                                attempts=_i(d.get('attempts'), 0), verified_at=_d(d.get('verifiedAt')),
                                consumed_at=_d(d.get('consumedAt')), ip=_s(d.get('ip')), **_ts(d))


def audit_from(d):
    return m.AuditLog(id=str(d['_id']), actor_id=_oid(d.get('actorId')), action=_s(d.get('action'), ''), target_type=_s(d.get('targetType'), ''),
                      target_id=_s(d.get('targetId'), ''), meta=jsonable(d.get('meta')), ip=_s(d.get('ip')), created_at=_ts(d)['created_at'])


CONVERTERS.update({'institutions': institution_from, 'schoolregistrations': registration_from, 'notifications': notification_from,
                   'captchas': captcha_from, 'signupverifications': signup_verification_from, 'auditlogs': audit_from})
MODELS.update({'institutions': m.Institution, 'schoolregistrations': m.SchoolRegistration, 'notifications': m.Notification,
               'captchas': m.Captcha, 'signupverifications': m.SignupVerification, 'auditlogs': m.AuditLog})
