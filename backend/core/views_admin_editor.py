# # pyright: reportInvalidTypeForm=false




# """Admin API used by the React school editor (frontend/components/admin/SchoolEditor.tsx).

# GET  /api/admin/schools/<id>/editor   the school plus its tables (class fees, results, videos, resources, facilities) and the facility catalogue
# PUT  /api/admin/schools/<id>/editor   saves any part of it in ONE transaction; a table that is sent replaces that table
# """
# from typing import Annotated

# from django.db import transaction
# from pydantic import Field, create_model

# from .errors import ApiError
# from .facility_catalog import CATALOG
# from .models import FACILITY_GROUPS, ClassFee, Facility, SchoolResource, SchoolResult, SchoolVideo, User
# from .panel_services import audit
# from .schemas import AdminPatchSchool, Base, Lit, Str, StrList, parse
# from .serializers import school_json
# from .validators import json_body
# from .views_panel import admin_view, apply_school, by_method, done, get_school


# class Faq(Base):
#     q: Str(1, 300)
#     a: Str(1, 3000)


# # School fields the older admin schema does not know about.
# AdminFullSchool = create_model(
#     'AdminFullSchool', __base__=AdminPatchSchool,
#     faqs=(Annotated[list[Faq], Field(max_length=40)] | None, None),
#     documentsRequired=(StrList(30) | None, None),
#     documentsOptional=(StrList(30) | None, None),
#     admissionSteps=(StrList(20) | None, None),
# )


# class ClassFeeRow(Base):
#     className: Str(1, 40)
#     session: Str(0, 20) = ''
#     applyBy: Str(0, 60) = ''
#     open: bool = True
#     annualFee: float = Field(default=0, ge=0)
#     monthlyFee: float = Field(default=0, ge=0)
#     minAge: Str(0, 60) = ''
#     ageAsOn: Str(0, 60) = ''


# class ResultRowIn(Base):
#     year: int = Field(ge=1990, le=2100)
#     board: Str(1, 40)
#     level: Str(1, 40)
#     passPercent: float = Field(default=0, ge=0, le=100)
#     distinction: float = Field(default=0, ge=0, le=100)
#     topScore: Str(0, 20) = ''


# class VideoRowIn(Base):
#     title: Str(1, 150)
#     youtubeId: Str(0, 200) = ''


# class ResourceRowIn(Base):
#     title: Str(1, 150)
#     description: Str(0, 200) = ''
#     url: Str(0, 500) = ''


# class FacilityRowIn(Base):
#     group: Lit(FACILITY_GROUPS)
#     name: Str(1, 120)
#     description: Str(0, 2000) = ''
#     available: bool = True


# class EditorBody(Base):
#     school: AdminFullSchool | None = None
#     classFees: Annotated[list[ClassFeeRow], Field(max_length=60)] | None = None
#     results: Annotated[list[ResultRowIn], Field(max_length=40)] | None = None
#     videos: Annotated[list[VideoRowIn], Field(max_length=20)] | None = None
#     resources: Annotated[list[ResourceRowIn], Field(max_length=30)] | None = None
#     facilities: Annotated[list[FacilityRowIn], Field(max_length=300)] | None = None


# def _payload(s) -> dict:
#     o = User.objects.filter(pk=s.owner_id).first() if s.owner_id else None
#     return {
#         'school': school_json(s),
#         'owner': {'id': o.pk, 'firstName': o.first_name, 'lastName': o.last_name, 'email': o.email, 'phone': o.phone} if o else None,
#         'classFees': [{'session': f.session, 'className': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open, 'annualFee': f.annual_fee,
#                        'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on} for f in s.class_fees.all()],
#         'results': [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent, 'distinction': r.distinction,
#                      'topScore': r.top_score} for r in s.result_rows.all()],
#         'videos': [{'title': v.title, 'youtubeId': v.youtube_id} for v in s.video_rows.all()],
#         'resources': [{'title': r.title, 'description': r.description, 'url': r.url} for r in s.resources.all()],
#         'facilities': [{'group': f.group, 'name': f.name, 'description': f.description, 'available': f.available}
#                        for f in Facility.objects.filter(school=s).order_by('group', 'sort_order', 'name')],
#         'catalog': CATALOG,
#         'groups': FACILITY_GROUPS,
#     }


# def _save_tables(s, d: dict) -> None:
#     if 'classFees' in d:
#         s.class_fees.all().delete()
#         for n, r in enumerate(d['classFees']):
#             ClassFee.objects.create(school=s, class_name=r['className'], session=r.get('session') or '2027-2028', apply_by=r.get('applyBy', ''),
#                                     admissions_open=r.get('open', True), annual_fee=r.get('annualFee', 0), monthly_fee=r.get('monthlyFee', 0),
#                                     min_age=r.get('minAge', ''), age_as_on=r.get('ageAsOn', ''), sort_order=n)
#         fees = [f['annualFee'] for f in d['classFees'] if f.get('annualFee', 0) > 0]
#         if fees:  # keep the card / filter fee range in step with the class table (same rule as the old admin form)
#             s.fee_min, s.fee_max = min(fees), max(fees)
#     if 'results' in d:
#         s.result_rows.all().delete()
#         for r in d['results']:
#             SchoolResult.objects.create(school=s, year=r['year'], board=r['board'], level=r['level'], pass_percent=r.get('passPercent', 0),
#                                         distinction=r.get('distinction', 0), top_score=r.get('topScore', ''))
#     if 'videos' in d:
#         s.video_rows.all().delete()
#         for n, v in enumerate(d['videos']):
#             SchoolVideo(school=s, title=v['title'], youtube_id=v.get('youtubeId', ''), sort_order=n).save()  # save() turns a pasted link into the id
#     if 'resources' in d:
#         s.resources.all().delete()
#         for n, r in enumerate(d['resources']):
#             SchoolResource.objects.create(school=s, title=r['title'], description=r.get('description', ''), url=r.get('url', ''), sort_order=n)
#     if 'facilities' in d:
#         rows = d['facilities']
#         keep = {(i['group'], i['name']) for i in rows}
#         for f in Facility.objects.filter(school=s):
#             if (f.group, f.name) not in keep:
#                 f.delete()
#         for n, i in enumerate(rows):
#             f = Facility.objects.filter(school=s, group=i['group'], name=i['name']).first()
#             if f is None:
#                 f = Facility(school=s, group=i['group'], name=i['name'])
#             f.description, f.available, f.sort_order = i.get('description', ''), i.get('available', True), n
#             f.save()
#         s.facilities = [i['name'] for i in rows if i.get('available', True)]


# @admin_view
# def admin_school_editor(request, id):
#     s = get_school(id)

#     def get(r):
#         return done(_payload(s))

#     def put(r):
#         d = parse(EditorBody, json_body(r))
#         if not d:
#             raise ApiError(400, 'Validation failed', {'_': ['Send at least one field']})
#         scalars = dict(d.get('school') or {})
#         scalars.pop('videos', None)   # videos / results are edited as tables here, not as the old JSON columns
#         scalars.pop('results', None)
#         with transaction.atomic():
#             before = s.status
#             if scalars:
#                 apply_school(s, scalars)
#             _save_tables(s, d)
#             s.save()
#         audit(r.me, 'admin.school.editor', 'School', s.pk, {'fields': list(scalars), 'tables': [k for k in d if k != 'school'], 'statusFrom': before}, r)
#         return done(_payload(get_school(s.pk)))
#     return by_method(request, GET=get, PUT=put, PATCH=put)









































# pyright: reportInvalidTypeForm=false




"""Admin API used by the React school editor (frontend/components/admin/SchoolEditor.tsx).

GET  /api/admin/schools/<id>/editor   the school plus its tables (class fees, results, videos, resources, facilities) and the facility catalogue
PUT  /api/admin/schools/<id>/editor   saves any part of it in ONE transaction; a table that is sent replaces that table
"""
from typing import Annotated

from django.db import transaction
from pydantic import Field, create_model

from .errors import ApiError
from .facility_catalog import CATALOG
from .models import FACILITY_GROUPS, ClassFee, Facility, SchoolResource, SchoolResult, SchoolVideo, User
from .panel_services import audit
from .schemas import AdminPatchSchool, Base, Lit, Str, StrList, parse
from .serializers import school_json
from .validators import json_body
from .views_panel import admin_view, apply_school, by_method, done, get_school


class Faq(Base):
    q: Str(1, 300)
    a: Str(1, 3000)


# School fields the older admin schema does not know about.
AdminFullSchool = create_model(
    'AdminFullSchool', __base__=AdminPatchSchool,
    faqs=(Annotated[list[Faq], Field(max_length=40)] | None, None),
    documentsRequired=(StrList(30) | None, None),
    documentsOptional=(StrList(30) | None, None),
    admissionSteps=(StrList(20) | None, None),
    locality=(Str(0, 200) | None, None),
    pincode=(Str(0, 12) | None, None),
    social=(dict[str, str] | None, None),
    affiliationNo=(Str(0, 60) | None, None),
    schoolTiming=(Str(0, 100) | None, None),
    studentCount=(int | None, None),
    teacherCount=(int | None, None),
    about=(Str(0, 20000) | None, None),
)


class ClassFeeRow(Base):
    className: Str(1, 40)
    session: Str(0, 20) = ''
    applyBy: Str(0, 60) = ''
    open: bool = True
    annualFee: float = Field(default=0, ge=0)
    monthlyFee: float = Field(default=0, ge=0)
    minAge: Str(0, 60) = ''
    ageAsOn: Str(0, 60) = ''
    oneTimeFee: float = Field(default=0, ge=0)
    firstYearTotal: float = Field(default=0, ge=0)


class ResultRowIn(Base):
    year: int = Field(ge=1990, le=2100)
    board: Str(1, 40)
    level: Str(1, 40)
    passPercent: float = Field(default=0, ge=0, le=100)
    distinction: float = Field(default=0, ge=0, le=100)
    topScore: Str(0, 20) = ''


class VideoRowIn(Base):
    title: Str(1, 150)
    youtubeId: Str(0, 200) = ''


class ResourceRowIn(Base):
    title: Str(1, 150)
    description: Str(0, 200) = ''
    url: Str(0, 500) = ''


class FacilityRowIn(Base):
    group: Lit(FACILITY_GROUPS)
    name: Str(1, 120)
    description: Str(0, 2000) = ''
    available: bool = True


class EditorBody(Base):
    school: AdminFullSchool | None = None
    classFees: Annotated[list[ClassFeeRow], Field(max_length=60)] | None = None
    results: Annotated[list[ResultRowIn], Field(max_length=40)] | None = None
    videos: Annotated[list[VideoRowIn], Field(max_length=20)] | None = None
    resources: Annotated[list[ResourceRowIn], Field(max_length=30)] | None = None
    facilities: Annotated[list[FacilityRowIn], Field(max_length=300)] | None = None


def _payload(s) -> dict:
    o = User.objects.filter(pk=s.owner_id).first() if s.owner_id else None
    return {
        'school': school_json(s),
        'owner': {'id': o.pk, 'firstName': o.first_name, 'lastName': o.last_name, 'email': o.email, 'phone': o.phone} if o else None,
        'classFees': [{'session': f.session, 'className': f.class_name, 'applyBy': f.apply_by, 'open': f.admissions_open, 'annualFee': f.annual_fee,
                       'monthlyFee': f.monthly_fee, 'minAge': f.min_age, 'ageAsOn': f.age_as_on,
                       'oneTimeFee': f.one_time_fee, 'firstYearTotal': f.first_year_total} for f in s.class_fees.all()],
        'results': [{'year': r.year, 'board': r.board, 'level': r.level, 'passPercent': r.pass_percent, 'distinction': r.distinction,
                     'topScore': r.top_score} for r in s.result_rows.all()],
        'videos': [{'title': v.title, 'youtubeId': v.youtube_id} for v in s.video_rows.all()],
        'resources': [{'title': r.title, 'description': r.description, 'url': r.url} for r in s.resources.all()],
        'facilities': [{'group': f.group, 'name': f.name, 'description': f.description, 'available': f.available}
                       for f in Facility.objects.filter(school=s).order_by('group', 'sort_order', 'name')],
        'catalog': CATALOG,
        'groups': FACILITY_GROUPS,
    }


def _save_tables(s, d: dict) -> None:
    if 'classFees' in d:
        s.class_fees.all().delete()
        for n, r in enumerate(d['classFees']):
            ClassFee.objects.create(school=s, class_name=r['className'], session=r.get('session') or '2027-2028', apply_by=r.get('applyBy', ''),
                                    admissions_open=r.get('open', True), annual_fee=r.get('annualFee', 0), monthly_fee=r.get('monthlyFee', 0),
                                    min_age=r.get('minAge', ''), age_as_on=r.get('ageAsOn', ''),
                                    one_time_fee=r.get('oneTimeFee', 0), first_year_total=r.get('firstYearTotal', 0), sort_order=n)
        fees = [f['annualFee'] for f in d['classFees'] if f.get('annualFee', 0) > 0]
        if fees:  # keep the card / filter fee range in step with the class table (same rule as the old admin form)
            s.fee_min, s.fee_max = min(fees), max(fees)
    if 'results' in d:
        s.result_rows.all().delete()
        for r in d['results']:
            SchoolResult.objects.create(school=s, year=r['year'], board=r['board'], level=r['level'], pass_percent=r.get('passPercent', 0),
                                        distinction=r.get('distinction', 0), top_score=r.get('topScore', ''))
    if 'videos' in d:
        s.video_rows.all().delete()
        for n, v in enumerate(d['videos']):
            SchoolVideo(school=s, title=v['title'], youtube_id=v.get('youtubeId', ''), sort_order=n).save()  # save() turns a pasted link into the id
    if 'resources' in d:
        s.resources.all().delete()
        for n, r in enumerate(d['resources']):
            SchoolResource.objects.create(school=s, title=r['title'], description=r.get('description', ''), url=r.get('url', ''), sort_order=n)
    if 'facilities' in d:
        rows = d['facilities']
        keep = {(i['group'], i['name']) for i in rows}
        for f in Facility.objects.filter(school=s):
            if (f.group, f.name) not in keep:
                f.delete()
        for n, i in enumerate(rows):
            f = Facility.objects.filter(school=s, group=i['group'], name=i['name']).first()
            if f is None:
                f = Facility(school=s, group=i['group'], name=i['name'])
            f.description, f.available, f.sort_order = i.get('description', ''), i.get('available', True), n
            f.save()
        s.facilities = [i['name'] for i in rows if i.get('available', True)]


@admin_view
def admin_school_editor(request, id):
    s = get_school(id)

    def get(r):
        return done(_payload(s))

    def put(r):
        d = parse(EditorBody, json_body(r))
        if not d:
            raise ApiError(400, 'Validation failed', {'_': ['Send at least one field']})
        scalars = dict(d.get('school') or {})
        scalars.pop('videos', None)   # videos / results are edited as tables here, not as the old JSON columns
        scalars.pop('results', None)
        with transaction.atomic():
            before = s.status
            if scalars:
                apply_school(s, scalars)
            _save_tables(s, d)
            s.save()
        audit(r.me, 'admin.school.editor', 'School', s.pk, {'fields': list(scalars), 'tables': [k for k in d if k != 'school'], 'statusFrom': before}, r)
        return done(_payload(get_school(s.pk)))
    return by_method(request, GET=get, PUT=put, PATCH=put)
