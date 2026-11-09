# # # # """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# # # # import math
# # # # from datetime import datetime, timezone as dt_tz


# # # # def camel(snake: str) -> str:
# # # #     head, *rest = snake.split('_')
# # # #     return head + ''.join(p.capitalize() for p in rest)


# # # # def iso(dt: datetime) -> str:
# # # #     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
# # # #     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# # # # def _clean(v):
# # # #     if isinstance(v, datetime):
# # # #         return iso(v)
# # # #     if isinstance(v, float):
# # # #         if math.isnan(v) or math.isinf(v):
# # # #             return None
# # # #         return int(v) if v.is_integer() else v
# # # #     return v


# # # # def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
# # # #     out = {}
# # # #     for f in fields:
# # # #         v = getattr(obj, f)
# # # #         if v is None or (f in drop_empty_dict and not v):
# # # #             continue
# # # #         out[camel(f)] = _clean(v)
# # # #     return out


# # # # SCHOOL_FIELDS = [
# # # #     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
# # # #     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
# # # #     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
# # # #     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
# # # #     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
# # # #     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
# # # #     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
# # # # ]
# # # # REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
# # # #                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# # # # FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# # # # PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
# # # #                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# # # # USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
# # # #                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# # # # def school_json(o): return serialize(o, SCHOOL_FIELDS)
# # # # def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# # # # def facility_json(o): return serialize(o, FACILITY_FIELDS)
# # # # def photo_json(o): return serialize(o, PHOTO_FIELDS)
# # # # def user_json(o): return serialize(o, USER_FIELDS)


# # # # def _plus_id(d, obj):
# # # #     d['_id'] = obj.id
# # # #     return d


# # # # REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
# # # #                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
# # # #                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# # # # INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# # # # NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# # # # AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# # # # ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# # # # def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# # # # def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# # # # def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# # # # def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# # # # def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# # # # def user_full_json(o):
# # # #     """User as the admin/owner screens read it (`_id` next to `id`)."""
# # # #     return _plus_id(user_json(o), o)


# # # # def school_row_json(o):
# # # #     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
# # # #             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
# # # #     return serialize(o, keys)


# # # # def school_profile_json(o):
# # # #     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
# # # #     Only used for the single-school endpoints, so list pages stay as fast as before."""
# # # #     d = school_json(o)
# # # #     fees = list(o.class_fees.all())
# # # #     if fees:
# # # #         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
# # # #                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on} for f in fees]
# # # #     res = list(o.resources.all())
# # # #     if res:
# # # #         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
# # # #     rows = list(o.result_rows.all())
# # # #     if rows:
# # # #         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
# # # #                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
# # # #     vids = list(o.video_rows.all())
# # # #     if vids:
# # # #         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
# # # #     return d











































# # # """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# # # import math
# # # from datetime import datetime, timezone as dt_tz


# # # def camel(snake: str) -> str:
# # #     head, *rest = snake.split('_')
# # #     return head + ''.join(p.capitalize() for p in rest)


# # # def iso(dt: datetime) -> str:
# # #     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
# # #     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# # # def _clean(v):
# # #     if isinstance(v, datetime):
# # #         return iso(v)
# # #     if isinstance(v, float):
# # #         if math.isnan(v) or math.isinf(v):
# # #             return None
# # #         return int(v) if v.is_integer() else v
# # #     return v


# # # def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
# # #     out = {}
# # #     for f in fields:
# # #         v = getattr(obj, f)
# # #         if v is None or (f in drop_empty_dict and not v):
# # #             continue
# # #         out[camel(f)] = _clean(v)
# # #     return out


# # # SCHOOL_FIELDS = [
# # #     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
# # #     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
# # #     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
# # #     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
# # #     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
# # #     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
# # #     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
# # #     'locality', 'pincode', 'social', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count', 'about','fees_note',
# # # ]
# # # REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
# # #                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# # # FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# # # PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
# # #                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# # # USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
# # #                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# # # def school_json(o): return serialize(o, SCHOOL_FIELDS)
# # # def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# # # def facility_json(o): return serialize(o, FACILITY_FIELDS)
# # # def photo_json(o): return serialize(o, PHOTO_FIELDS)
# # # def user_json(o): return serialize(o, USER_FIELDS)


# # # def _plus_id(d, obj):
# # #     d['_id'] = obj.id
# # #     return d


# # # REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
# # #                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
# # #                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# # # INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# # # NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# # # AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# # # ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# # # def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# # # def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# # # def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# # # def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# # # def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# # # def user_full_json(o):
# # #     """User as the admin/owner screens read it (`_id` next to `id`)."""
# # #     return _plus_id(user_json(o), o)


# # # def school_row_json(o):
# # #     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
# # #             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
# # #     return serialize(o, keys)


# # # def school_profile_json(o):
# # #     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
# # #     Only used for the single-school endpoints, so list pages stay as fast as before."""
# # #     d = school_json(o)
# # #     fees = list(o.class_fees.all())
# # #     if fees:
# # #         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
# # #                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on,
# # #                            'oneTimeFee': f.one_time_fee, 'firstYearTotal': f.first_year_total} for f in fees]
# # #     res = list(o.resources.all())
# # #     if res:
# # #         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
# # #     rows = list(o.result_rows.all())
# # #     if rows:
# # #         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
# # #                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
# # #     vids = list(o.video_rows.all())
# # #     if vids:
# # #         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
# # #     return d















































# # # """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# # # import math
# # # from datetime import datetime, timezone as dt_tz


# # # def camel(snake: str) -> str:
# # #     head, *rest = snake.split('_')
# # #     return head + ''.join(p.capitalize() for p in rest)


# # # def iso(dt: datetime) -> str:
# # #     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
# # #     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# # # def _clean(v):
# # #     if isinstance(v, datetime):
# # #         return iso(v)
# # #     if isinstance(v, float):
# # #         if math.isnan(v) or math.isinf(v):
# # #             return None
# # #         return int(v) if v.is_integer() else v
# # #     return v


# # # def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
# # #     out = {}
# # #     for f in fields:
# # #         v = getattr(obj, f)
# # #         if v is None or (f in drop_empty_dict and not v):
# # #             continue
# # #         out[camel(f)] = _clean(v)
# # #     return out


# # # SCHOOL_FIELDS = [
# # #     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
# # #     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
# # #     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
# # #     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
# # #     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
# # #     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
# # #     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
# # # ]
# # # REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
# # #                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# # # FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# # # PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
# # #                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# # # USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
# # #                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# # # def school_json(o): return serialize(o, SCHOOL_FIELDS)
# # # def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# # # def facility_json(o): return serialize(o, FACILITY_FIELDS)
# # # def photo_json(o): return serialize(o, PHOTO_FIELDS)
# # # def user_json(o): return serialize(o, USER_FIELDS)


# # # def _plus_id(d, obj):
# # #     d['_id'] = obj.id
# # #     return d


# # # REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
# # #                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
# # #                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# # # INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# # # NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# # # AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# # # ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# # # def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# # # def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# # # def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# # # def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# # # def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# # # def user_full_json(o):
# # #     """User as the admin/owner screens read it (`_id` next to `id`)."""
# # #     return _plus_id(user_json(o), o)


# # # def school_row_json(o):
# # #     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
# # #             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
# # #     return serialize(o, keys)


# # # def school_profile_json(o):
# # #     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
# # #     Only used for the single-school endpoints, so list pages stay as fast as before."""
# # #     d = school_json(o)
# # #     fees = list(o.class_fees.all())
# # #     if fees:
# # #         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
# # #                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on} for f in fees]
# # #     res = list(o.resources.all())
# # #     if res:
# # #         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
# # #     rows = list(o.result_rows.all())
# # #     if rows:
# # #         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
# # #                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
# # #     vids = list(o.video_rows.all())
# # #     if vids:
# # #         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
# # #     return d











































# # """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# # import math
# # from datetime import datetime, timezone as dt_tz
# # import re

# # from . import conf


# # def camel(snake: str) -> str:
# #     head, *rest = snake.split('_')
# #     return head + ''.join(p.capitalize() for p in rest)


# # def iso(dt: datetime) -> str:
# #     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
# #     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# # _MEDIA_URL = re.compile(r'^https?://[^/\s]+(/api/media/[A-Za-z0-9]+)')


# # def _media(v):
# #     """Uploaded photos are saved with the address that was current at upload time (e.g. http://localhost:8000/api/media/<id>).
# #     Always answer with this server's PUBLIC_API_URL so the links keep working after a deploy, a DB copy or a domain change."""
# #     if isinstance(v, str):
# #         m = _MEDIA_URL.match(v)
# #         return conf.PUBLIC_API_URL.rstrip('/') + m.group(1) if m else v
# #     if isinstance(v, list):
# #         return [_media(x) for x in v]
# #     return v


# # def _clean(v):
# #     if isinstance(v, datetime):
# #         return iso(v)
# #     if isinstance(v, float):
# #         if math.isnan(v) or math.isinf(v):
# #             return None
# #         return int(v) if v.is_integer() else v
# #     return v


# # def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
# #     out = {}
# #     for f in fields:
# #         v = getattr(obj, f)
# #         if v is None or (f in drop_empty_dict and not v):
# #             continue
# #         out[camel(f)] = _clean(_media(v))
# #     return out


# # SCHOOL_FIELDS = [
# #     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
# #     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
# #     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
# #     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
# #     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
# #     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
# #     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
# #     'locality', 'pincode', 'social', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count', 'about',
# # ]
# # REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
# #                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# # FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# # PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
# #                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# # USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
# #                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# # def school_json(o): return serialize(o, SCHOOL_FIELDS)
# # def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# # def facility_json(o): return serialize(o, FACILITY_FIELDS)
# # def photo_json(o): return serialize(o, PHOTO_FIELDS)
# # def user_json(o): return serialize(o, USER_FIELDS)


# # def _plus_id(d, obj):
# #     d['_id'] = obj.id
# #     return d


# # REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
# #                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
# #                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# # INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# # NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# # AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# # ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# # def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# # def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# # def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# # def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# # def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# # def user_full_json(o):
# #     """User as the admin/owner screens read it (`_id` next to `id`)."""
# #     return _plus_id(user_json(o), o)


# # def school_row_json(o):
# #     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
# #             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
# #     return serialize(o, keys)


# # def school_profile_json(o):
# #     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
# #     Only used for the single-school endpoints, so list pages stay as fast as before."""
# #     d = school_json(o)
# #     fees = list(o.class_fees.all())
# #     if fees:
# #         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
# #                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on,
# #                            'oneTimeFee': f.one_time_fee, 'firstYearTotal': f.first_year_total} for f in fees]
# #     res = list(o.resources.all())
# #     if res:
# #         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
# #     rows = list(o.result_rows.all())
# #     if rows:
# #         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
# #                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
# #     vids = list(o.video_rows.all())
# #     if vids:
# #         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
# #     return d



































































# # # """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# # # import math
# # # from datetime import datetime, timezone as dt_tz


# # # def camel(snake: str) -> str:
# # #     head, *rest = snake.split('_')
# # #     return head + ''.join(p.capitalize() for p in rest)


# # # def iso(dt: datetime) -> str:
# # #     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
# # #     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# # # def _clean(v):
# # #     if isinstance(v, datetime):
# # #         return iso(v)
# # #     if isinstance(v, float):
# # #         if math.isnan(v) or math.isinf(v):
# # #             return None
# # #         return int(v) if v.is_integer() else v
# # #     return v


# # # def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
# # #     out = {}
# # #     for f in fields:
# # #         v = getattr(obj, f)
# # #         if v is None or (f in drop_empty_dict and not v):
# # #             continue
# # #         out[camel(f)] = _clean(v)
# # #     return out


# # # SCHOOL_FIELDS = [
# # #     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
# # #     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
# # #     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
# # #     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
# # #     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
# # #     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
# # #     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
# # # ]
# # # REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
# # #                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# # # FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# # # PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
# # #                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# # # USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
# # #                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# # # def school_json(o): return serialize(o, SCHOOL_FIELDS)
# # # def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# # # def facility_json(o): return serialize(o, FACILITY_FIELDS)
# # # def photo_json(o): return serialize(o, PHOTO_FIELDS)
# # # def user_json(o): return serialize(o, USER_FIELDS)


# # # def _plus_id(d, obj):
# # #     d['_id'] = obj.id
# # #     return d


# # # REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
# # #                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
# # #                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# # # INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# # # NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# # # AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# # # ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# # # def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# # # def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# # # def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# # # def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# # # def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# # # def user_full_json(o):
# # #     """User as the admin/owner screens read it (`_id` next to `id`)."""
# # #     return _plus_id(user_json(o), o)


# # # def school_row_json(o):
# # #     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
# # #             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
# # #     return serialize(o, keys)


# # # def school_profile_json(o):
# # #     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
# # #     Only used for the single-school endpoints, so list pages stay as fast as before."""
# # #     d = school_json(o)
# # #     fees = list(o.class_fees.all())
# # #     if fees:
# # #         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
# # #                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on} for f in fees]
# # #     res = list(o.resources.all())
# # #     if res:
# # #         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
# # #     rows = list(o.result_rows.all())
# # #     if rows:
# # #         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
# # #                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
# # #     vids = list(o.video_rows.all())
# # #     if vids:
# # #         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
# # #     return d











































# # """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# # import math
# # from datetime import datetime, timezone as dt_tz


# # def camel(snake: str) -> str:
# #     head, *rest = snake.split('_')
# #     return head + ''.join(p.capitalize() for p in rest)


# # def iso(dt: datetime) -> str:
# #     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
# #     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# # def _clean(v):
# #     if isinstance(v, datetime):
# #         return iso(v)
# #     if isinstance(v, float):
# #         if math.isnan(v) or math.isinf(v):
# #             return None
# #         return int(v) if v.is_integer() else v
# #     return v


# # def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
# #     out = {}
# #     for f in fields:
# #         v = getattr(obj, f)
# #         if v is None or (f in drop_empty_dict and not v):
# #             continue
# #         out[camel(f)] = _clean(v)
# #     return out


# # SCHOOL_FIELDS = [
# #     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
# #     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
# #     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
# #     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
# #     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
# #     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
# #     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
# #     'locality', 'pincode', 'social', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count', 'about','fees_note',
# # ]
# # REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
# #                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# # FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# # PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
# #                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# # USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
# #                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# # def school_json(o): return serialize(o, SCHOOL_FIELDS)
# # def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# # def facility_json(o): return serialize(o, FACILITY_FIELDS)
# # def photo_json(o): return serialize(o, PHOTO_FIELDS)
# # def user_json(o): return serialize(o, USER_FIELDS)


# # def _plus_id(d, obj):
# #     d['_id'] = obj.id
# #     return d


# # REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
# #                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
# #                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# # INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# # NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# # AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# # ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# # def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# # def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# # def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# # def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# # def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# # def user_full_json(o):
# #     """User as the admin/owner screens read it (`_id` next to `id`)."""
# #     return _plus_id(user_json(o), o)


# # def school_row_json(o):
# #     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
# #             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
# #     return serialize(o, keys)


# # def school_profile_json(o):
# #     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
# #     Only used for the single-school endpoints, so list pages stay as fast as before."""
# #     d = school_json(o)
# #     fees = list(o.class_fees.all())
# #     if fees:
# #         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
# #                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on,
# #                            'oneTimeFee': f.one_time_fee, 'firstYearTotal': f.first_year_total} for f in fees]
# #     res = list(o.resources.all())
# #     if res:
# #         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
# #     rows = list(o.result_rows.all())
# #     if rows:
# #         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
# #                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
# #     vids = list(o.video_rows.all())
# #     if vids:
# #         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
# #     return d















































# # """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# # import math
# # from datetime import datetime, timezone as dt_tz


# # def camel(snake: str) -> str:
# #     head, *rest = snake.split('_')
# #     return head + ''.join(p.capitalize() for p in rest)


# # def iso(dt: datetime) -> str:
# #     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
# #     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# # def _clean(v):
# #     if isinstance(v, datetime):
# #         return iso(v)
# #     if isinstance(v, float):
# #         if math.isnan(v) or math.isinf(v):
# #             return None
# #         return int(v) if v.is_integer() else v
# #     return v


# # def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
# #     out = {}
# #     for f in fields:
# #         v = getattr(obj, f)
# #         if v is None or (f in drop_empty_dict and not v):
# #             continue
# #         out[camel(f)] = _clean(v)
# #     return out


# # SCHOOL_FIELDS = [
# #     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
# #     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
# #     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
# #     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
# #     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
# #     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
# #     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
# # ]
# # REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
# #                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# # FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# # PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
# #                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# # USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
# #                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# # def school_json(o): return serialize(o, SCHOOL_FIELDS)
# # def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# # def facility_json(o): return serialize(o, FACILITY_FIELDS)
# # def photo_json(o): return serialize(o, PHOTO_FIELDS)
# # def user_json(o): return serialize(o, USER_FIELDS)


# # def _plus_id(d, obj):
# #     d['_id'] = obj.id
# #     return d


# # REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
# #                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
# #                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# # INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# # NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# # AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# # ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# # def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# # def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# # def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# # def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# # def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# # def user_full_json(o):
# #     """User as the admin/owner screens read it (`_id` next to `id`)."""
# #     return _plus_id(user_json(o), o)


# # def school_row_json(o):
# #     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
# #             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
# #     return serialize(o, keys)


# # def school_profile_json(o):
# #     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
# #     Only used for the single-school endpoints, so list pages stay as fast as before."""
# #     d = school_json(o)
# #     fees = list(o.class_fees.all())
# #     if fees:
# #         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
# #                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on} for f in fees]
# #     res = list(o.resources.all())
# #     if res:
# #         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
# #     rows = list(o.result_rows.all())
# #     if rows:
# #         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
# #                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
# #     vids = list(o.video_rows.all())
# #     if vids:
# #         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
# #     return d











































# """Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
# import math
# from datetime import datetime, timezone as dt_tz
# import re

# from . import conf


# def camel(snake: str) -> str:
#     head, *rest = snake.split('_')
#     return head + ''.join(p.capitalize() for p in rest)


# def iso(dt: datetime) -> str:
#     """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
#     return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


# _MEDIA_URL = re.compile(r'^https?://[^/\s]+(/api/media/[A-Za-z0-9]+)')


# def _media(v):
#     """Uploaded photos are saved with the address that was current at upload time (e.g. http://localhost:8000/api/media/<id>).
#     Always answer with this server's PUBLIC_API_URL so the links keep working after a deploy, a DB copy or a domain change."""
#     if isinstance(v, str):
#         m = _MEDIA_URL.match(v)
#         return conf.PUBLIC_API_URL.rstrip('/') + m.group(1) if m else v
#     if isinstance(v, list):
#         return [_media(x) for x in v]
#     return v


# def _clean(v):
#     if isinstance(v, datetime):
#         return iso(v)
#     if isinstance(v, float):
#         if math.isnan(v) or math.isinf(v):
#             return None
#         return int(v) if v.is_integer() else v
#     return v


# def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
#     out = {}
#     for f in fields:
#         v = getattr(obj, f)
#         if v is None or (f in drop_empty_dict and not v):
#             continue
#         out[camel(f)] = _clean(_media(v))
#     return out


# SCHOOL_FIELDS = [
#     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
#     'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
#     'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
#     'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
#     'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
#     'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
#     'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
#     'locality', 'pincode', 'social', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count', 'about',
# ]
# REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
#                  'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
# FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
# PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
#                 'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
# USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
#                'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


# def school_json(o): return serialize(o, SCHOOL_FIELDS)

# # Light version for list pages (home, browse): only what a card needs. No about/description/gallery/alumni/results/
# # address/email/phone/owner/review_note..., so each school is ~10x smaller and private fields are never sent.
# LIGHT_SCHOOL_FIELDS = [
#     'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'gender', 'hostel',
#     'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'pin_recommended', 'admissions_open', 'international',
#     'partner', 'categories', 'image', 'views', 'parent_rating', 'highlights',
# ]


# def school_light_json(o):
#     d = serialize(o, LIGHT_SCHOOL_FIELDS)
#     if d.get('highlights'):
#         d['highlights'] = d['highlights'][:1]  # cards show only the first highlight
#     return d
# def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
# def facility_json(o): return serialize(o, FACILITY_FIELDS)
# def photo_json(o): return serialize(o, PHOTO_FIELDS)
# def user_json(o): return serialize(o, USER_FIELDS)


# def _plus_id(d, obj):
#     d['_id'] = obj.id
#     return d


# REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
#                        'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
#                        'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
# INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
# NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
# AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
# ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


# def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
# def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
# def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
# def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
# def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


# def user_full_json(o):
#     """User as the admin/owner screens read it (`_id` next to `id`)."""
#     return _plus_id(user_json(o), o)


# def school_row_json(o):
#     keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
#             'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
#     return serialize(o, keys)


# def school_profile_json(o):
#     """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
#     Only used for the single-school endpoints, so list pages stay as fast as before."""
#     d = school_json(o)
#     fees = list(o.class_fees.all())
#     if fees:
#         d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
#                            'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on,
#                            'oneTimeFee': f.one_time_fee, 'firstYearTotal': f.first_year_total} for f in fees]
#     res = list(o.resources.all())
#     if res:
#         d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
#     rows = list(o.result_rows.all())
#     if rows:
#         d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
#                          'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
#     vids = list(o.video_rows.all())
#     if vids:
#         d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
#     return d




































































"""Model -> JSON exactly like Mongoose toJSON did: camelCase keys, no _id/__v, unset (null) fields omitted."""
import math
from datetime import datetime, timezone as dt_tz
import re

from . import conf


def camel(snake: str) -> str:
    head, *rest = snake.split('_')
    return head + ''.join(p.capitalize() for p in rest)


def iso(dt: datetime) -> str:
    """JavaScript Date.toJSON() format: 2026-10-20T03:48:00.000Z"""
    return dt.astimezone(dt_tz.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f'{dt.microsecond // 1000:03d}Z'


_MEDIA_URL = re.compile(r'^https?://[^/\s]+(/api/media/[A-Za-z0-9]+)')


def _media(v):
    """Uploaded photos are saved with the address that was current at upload time (e.g. http://localhost:8000/api/media/<id>).
    Always answer with this server's PUBLIC_API_URL so the links keep working after a deploy, a DB copy or a domain change."""
    if isinstance(v, str):
        m = _MEDIA_URL.match(v)
        return conf.PUBLIC_API_URL.rstrip('/') + m.group(1) if m else v
    if isinstance(v, list):
        return [_media(x) for x in v]
    return v


def _clean(v):
    if isinstance(v, datetime):
        return iso(v)
    if isinstance(v, float):
        if math.isnan(v) or math.isinf(v):
            return None
        return int(v) if v.is_integer() else v
    return v


def serialize(obj, fields: list[str], drop_empty_dict: tuple[str, ...] = ()) -> dict:
    out = {}
    for f in fields:
        v = getattr(obj, f)
        if v is None or (f in drop_empty_dict and not v):
            continue
        out[camel(f)] = _clean(_media(v))
    return out


SCHOOL_FIELDS = [
    'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'class_levels', 'gender',
    'session', 'description', 'hostel', 'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'status', 'institution_id',
    'verification', 'logo', 'pin_recommended', 'branch_name', 'is_main_campus', 'review_note', 'submitted_at', 'verified',
    'owner_id', 'admissions_open', 'international', 'partner', 'categories', 'facilities', 'image', 'source_url', 'views',
    'parent_rating', 'address', 'lat', 'lng', 'founded', 'highlights', 'gallery', 'videos', 'alumni', 'results',
    'student_teacher_ratio', 'campus_size', 'boarding_type', 'medium', 'academic_session', 'languages', 'application_fee',
    'email', 'website', 'phone', 'awards', 'rating_parameters', 'created_at', 'updated_at',
    'locality', 'pincode', 'social', 'affiliation_no', 'school_timing', 'student_count', 'teacher_count', 'about',
]
REVIEW_FIELDS = ['id', 'school_id', 'author', 'role', 'rating', 'title', 'text', 'ratings', 'verified', 'helpful',
                 'reviewed_on', 'source', 'status', 'created_at', 'updated_at']
FACILITY_FIELDS = ['id', 'school_id', 'group', 'name', 'description', 'available', 'icon', 'sort_order', 'created_at', 'updated_at']
PHOTO_FIELDS = ['id', 'school_id', 'url', 'caption', 'category', 'owner_id', 'role', 'status', 'review_note', 'reviewed_at',
                'file_id', 'is_cover', 'sort_order', 'created_at', 'updated_at']
USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'phone', 'class_applying', 'role', 'status', 'email_verified',
               'phone_verified', 'last_login_at', 'created_at', 'updated_at']  # password_hash is never listed


def school_json(o): return serialize(o, SCHOOL_FIELDS)

# Light version for list pages (home, browse): only what a card needs. No about/description/gallery/alumni/results/
# address/email/phone/owner/review_note..., so each school is ~10x smaller and private fields are never sent.
LIGHT_SCHOOL_FIELDS = [
    'id', 'slug', 'name', 'initials', 'city', 'state', 'area', 'type', 'boards', 'classes', 'gender', 'hostel',
    'rating', 'reviews', 'fee_min', 'fee_max', 'fee_label', 'pin_recommended', 'admissions_open', 'international',
    'partner', 'categories', 'image', 'views', 'parent_rating', 'highlights',
]


def school_light_json(o):
    d = serialize(o, LIGHT_SCHOOL_FIELDS)
    if d.get('highlights'):
        d['highlights'] = d['highlights'][:1]  # cards show only the first highlight
    return d
def review_json(o): return serialize(o, REVIEW_FIELDS, drop_empty_dict=('ratings',))
def facility_json(o): return serialize(o, FACILITY_FIELDS)
def photo_json(o): return serialize(o, PHOTO_FIELDS)
def user_json(o): return serialize(o, USER_FIELDS)


def _plus_id(d, obj):
    d['_id'] = obj.id
    return d


REGISTRATION_FIELDS = ['id', 'school_name', 'school_type', 'school_email', 'school_phone', 'website', 'owner_name', 'owner_email', 'owner_phone',
                       'email_verified', 'phone_verified', 'consent_at', 'signup_ip', 'owner_id', 'state', 'city', 'locality', 'address', 'status',
                       'verified', 'review_note', 'reviewed_by_id', 'reviewed_at', 'school_id', 'created_at', 'updated_at']
INSTITUTION_FIELDS = ['id', 'owner_id', 'name', 'trust_name', 'website', 'description', 'founded_year', 'created_at', 'updated_at']
NOTIFICATION_FIELDS = ['id', 'user_id', 'type', 'title', 'body', 'link', 'read_at', 'created_at']
AUDIT_FIELDS = ['id', 'actor_id', 'action', 'target_type', 'target_id', 'meta', 'ip', 'created_at']
ENQUIRY_FIELDS = ['id', 'school_id', 'parent_name', 'email', 'phone', 'class_applying', 'message', 'status', 'created_at', 'updated_at']


def registration_json(o): return _plus_id(serialize(o, REGISTRATION_FIELDS), o)
def institution_json(o): return _plus_id(serialize(o, INSTITUTION_FIELDS), o)
def notification_json(o): return _plus_id(serialize(o, NOTIFICATION_FIELDS), o)
def audit_json(o): return _plus_id(serialize(o, AUDIT_FIELDS), o)
def enquiry_json(o): return serialize(o, ENQUIRY_FIELDS)


def user_full_json(o):
    """User as the admin/owner screens read it (`_id` next to `id`)."""
    return _plus_id(user_json(o), o)


def school_row_json(o):
    keys = ['id', 'slug', 'name', 'city', 'state', 'type', 'status', 'verified', 'partner', 'pin_recommended', 'admissions_open', 'image',
            'fee_min', 'fee_max', 'branch_name', 'owner_id', 'created_at']
    return serialize(o, keys)


def school_profile_json(o):
    """school_json + the rows typed into the admin 'Add school' form (class fees, results, videos, resources).
    Only used for the single-school endpoints, so list pages stay as fast as before."""
    d = school_json(o)
    fees = list(o.class_fees.all())
    if fees:
        d['classFees'] = [{'session': f.session, 'cls': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open,
                           'annualFee': f.annual_fee, 'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on,
                           'oneTimeFee': f.one_time_fee, 'firstYearTotal': f.first_year_total} for f in fees]
    res = list(o.resources.all())
    if res:
        d['resources'] = [{'title': r.title, 'description': r.description, 'url': r.url} for r in res]
    rows = list(o.result_rows.all())
    if rows:
        d['results'] = [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent,
                         'distinction': r.distinction, 'topScore': r.top_score or '-'} for r in rows]
    vids = list(o.video_rows.all())
    if vids:
        d['videos'] = [{'title': v.title, **({'youtubeId': v.youtube_id} if v.youtube_id else {})} for v in vids]
    return d