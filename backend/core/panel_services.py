"""Business rules shared by the JSON API (owner panel, admin screens) and the Django admin actions."""
import ipaddress
import socket
from urllib.parse import urlparse

import requests
from django.db.models import Q
from django.utils import timezone

from .auth import revoke_all_sessions
from .errors import ApiError
from .helpers import slug_for
from .middleware import client_ip
from .models import AuditLog, Photo, School, SchoolRegistration
from .notify import notify_admins, notify_listing_decision, notify_owner_decision, notify_photo_decision
from .photo_service import apply_approved


_AUDIT_LINKS = {
    'School': '/super-admin/schools',
    'SchoolRegistration': '/super-admin/school-registrations',
    'User': '/super-admin/users',
    'Lead': '/super-admin/leads',
    'Admission': '/super-admin/admissions',
    'Photo': '/super-admin/photos',
    'Review': '/super-admin/reviews',
    'Blog': '/super-admin/news-desk',
    'Video': '/super-admin/videos',
    'SuperAdminLogin': '/super-admin/audit',
    'Enquiry': '/super-admin/enquiries',
    'Subscription': '/super-admin/subscriptions',
    'ListingGuide': '/super-admin/listing-guide',
    'CategoryContact': '/super-admin/category-contacts',
    'HomeSection': '/super-admin/home-sections',
}


# ------------------------------------------------------------------ audit
def audit(actor, action: str, target_type: str, target_id, meta=None, request=None) -> None:
    ip = client_ip(request) if request is not None else None
    AuditLog.objects.create(actor=actor, action=action, target_type=target_type, target_id=str(target_id), meta=meta,
                            ip=ip)
    try:
        actor_label = getattr(actor, 'email', None) or (str(actor) if actor else 'System')
        pretty_action = str(action or 'change').replace('.', ' · ').replace('_', ' ')
        title = f"{target_type}: {pretty_action}"[:160]
        parts = [f"By: {actor_label}", f"Target: {target_id}"]
        if ip:
            parts.append(f"IP: {ip}")
        link = _AUDIT_LINKS.get(target_type, '/super-admin/audit')
        notify_admins(
            f"audit.{action}"[:64],
            title,
            " • ".join(parts)[:500],
            link,
            meta={'action': action, 'targetType': target_type, 'targetId': str(target_id), 'actor': actor_label},
        )
    except Exception:
        pass


# ------------------------------------------------------------------ School.verification is a JSON object (kept nested like in Mongo)
def vget(s: School, key: str):
    return (s.verification or {}).get(key)


def vset(s: School, **kw) -> None:
    v = dict(s.verification or {})
    for k, val in kw.items():
        if val is None:
            v.pop(k, None)
        else:
            v[k] = val
    s.verification = v


def now_iso() -> str:
    from .serializers import iso
    return iso(timezone.now())


def unique_slug(name: str, area: str, city: str, state: str = '') -> str:
    base = slug_for(name, area, city, state)
    for n in range(1, 200):
        slug = base if n == 1 else f'{base}-{n}'
        if not School.objects.filter(slug=slug).exists():
            return slug
    raise ApiError(500, 'Could not generate a unique slug')


# ------------------------------------------------------------------ wizard: website check (SSRF-safe) and the submit gate
def check_website(url: str) -> dict:
    """Is the school's website reachable right now? Only public http(s) hosts are contacted."""
    url = url.strip()
    if not url.lower().startswith(('http://', 'https://')):
        url = 'https://' + url
    p = urlparse(url)
    if not p.hostname or '.' not in p.hostname:
        return {'ok': False, 'url': url, 'reason': 'Enter a full website address such as https://myschool.edu.in'}
    try:
        for info in socket.getaddrinfo(p.hostname, p.port or (443 if p.scheme == 'https' else 80)):
            ip = ipaddress.ip_address(info[4][0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
                return {'ok': False, 'url': url, 'reason': 'This address is not a public website.'}
    except socket.gaierror:
        return {'ok': False, 'url': url, 'reason': 'We could not find this website. Check the spelling.'}
    try:
        r = requests.get(url, timeout=6, allow_redirects=True, headers={'User-Agent': 'GurukulGatewayBot/1.0 (+website check)'}, stream=True)
        r.close()
        if r.status_code < 400:
            return {'ok': True, 'url': r.url, 'status': r.status_code}
        return {'ok': False, 'url': url, 'reason': f'The website answered with an error ({r.status_code}).'}
    except requests.RequestException:
        return {'ok': False, 'url': url, 'reason': 'The website did not answer in time. Check that it is online.'}


REQUIRED_FIELDS = [('name', 'School name'), ('type', 'School type'), ('city', 'City'), ('state', 'State'), ('classes', 'Classes'), ('boards', 'Boards'),
                   ('description', 'Description'), ('address', 'Address'), ('phone', 'Phone'), ('email', 'Email'), ('website', 'Website')]


def missing_for_submit(s: School, recheck_site: bool = True) -> list[dict]:
    """Server-side gate (never trusted from the browser). Returns [{field, message}]; empty = may submit."""
    out = [{'field': f, 'message': f'{label} is required'} for f, label in REQUIRED_FIELDS if not getattr(s, f)]
    if not vget(s, 'udiseCode'):
        out.append({'field': 'udiseCode', 'message': 'UDISE code is required'})
    if not vget(s, 'emailVerifiedAt'):
        out.append({'field': 'email', 'message': 'Verify the school email'})
    if s.website and recheck_site:
        res = check_website(s.website)
        if not res['ok']:
            out.append({'field': 'website', 'message': res['reason']})
    if not Photo.objects.filter(school=s).exclude(status='rejected').exists():
        out.append({'field': 'photos', 'message': 'Upload at least one photo (it can still be pending approval)'})
    return out


def content_score(s: School) -> int:
    """0-100: how complete the public profile is (shown in the owner's school table)."""
    checks = [s.description, s.address, s.phone, s.email, s.website, s.image, s.logo, s.boards, s.facilities, s.highlights, s.gallery,
              s.fee_max, s.lat, s.founded, s.alumni, s.results, s.languages, s.medium, vget(s, 'emailVerifiedAt'), vget(s, 'udiseCode')]
    return round(100 * sum(1 for c in checks if c) / len(checks))


def todo_for(s: School, pending_photos: int) -> list[str]:
    todo = []
    if s.status in ('rejected', 'info_requested') and s.review_note:
        todo.append(f'Fix rejected item: {s.review_note}')
    if not vget(s, 'emailVerifiedAt'):
        todo.append('Verify email')
    if not s.website:
        todo.append('Verify website')
    if not (s.image or s.gallery):
        todo.append('Add photos')
    if not s.description:
        todo.append('Write a description')
    return [f'{s.name}: {t}' for t in todo]


# ------------------------------------------------------------------ admin decisions (API + Django admin actions use the same code)
def decide_registration(reg: SchoolRegistration, decision: str, actor, reason: str | None = None, request=None) -> bool:
    """decision: approved | rejected | suspended | info_requested | pending. Returns whether the owner email was handed to the mail provider."""
    from django.db import transaction as db_tx
    from .models import User

    with db_tx.atomic():
        reg = SchoolRegistration.objects.select_for_update().get(pk=reg.pk)
        if decision == 'approved':
            if reg.status == 'approved':
                raise ApiError(409, 'Already approved')
            owner = User.objects.filter(pk=reg.owner_id).first() if reg.owner_id else None
            is_owner_verified = bool(owner and (owner.email_verified or owner.phone_verified))

            # Critical fix: for Claim School requests, link the exact existing claimed_school
            # without creating a duplicate School or overwriting official school identity/address.
            target_school_id = reg.claimed_school_id or reg.school_id
            school = School.objects.select_for_update().filter(pk=target_school_id).first() if target_school_id else None

            if reg.is_claim and not school:
                raise ApiError(404, 'The claimed school record no longer exists.')

            if school:
                if reg.is_claim and school.owner_id and str(school.owner_id) != str(reg.owner_id):
                    raise ApiError(409, 'This school is already claimed by another verified owner.')
                school.owner_id = reg.owner_id
                if school.status not in ('approved', 'published'):
                    school.status = 'approved'
                school.verified = True if reg.is_claim else is_owner_verified
                school.save(update_fields=['owner', 'status', 'verified', 'updated_at'])
                reg.school = school
                # Reject any other competing pending claim requests on the same school
                if reg.is_claim:
                    SchoolRegistration.objects.filter(
                        claimed_school_id=school.pk,
                        status__in=('pending', 'info_requested'),
                    ).exclude(pk=reg.pk).update(
                        status='rejected',
                        review_note='Another claim request for this school was approved.',
                        reviewed_by=actor,
                        reviewed_at=timezone.now(),
                    )
            else:
                school = School(
                    name=reg.school_name,
                    city=reg.city,
                    state=reg.state,
                    district=getattr(reg, 'district', '') or '',
                    area=reg.locality,
                    locality=reg.locality,
                    pincode=getattr(reg, 'pincode', '') or '',
                    type=reg.school_type,
                    classes='Nursery - 12',
                    address=reg.address,
                    email=reg.school_email,
                    phone=reg.school_phone,
                    website=reg.website,
                    owner_id=reg.owner_id,
                    status='approved',
                    verified=is_owner_verified,
                    slug=unique_slug(reg.school_name, reg.locality or '', reg.city, reg.state or ''),
                )
                school.save()
                reg.school = school

            reg.status = 'approved'
            reg.verified = True
            reg.review_note = reason if reason is not None else reg.review_note
            if reg.owner_id:
                User.objects.filter(pk=reg.owner_id).update(owner_status='approved')
            action = 'claim.approve' if reg.is_claim else 'registration.approve'
        else:
            if decision == 'pending' and reg.status == 'approved':
                raise ApiError(409, 'An approved registration cannot go back to pending. Use Suspend instead.')
            reg.status, reg.review_note = decision, reason or ''
            action = {
                'rejected': 'claim.reject' if reg.is_claim else 'registration.reject',
                'suspended': 'registration.suspend',
                'info_requested': 'claim.request_info' if reg.is_claim else 'registration.request_info',
                'pending': 'registration.pending',
            }[decision]
            if reg.owner_id:
                User.objects.filter(pk=reg.owner_id).update(owner_status=decision)
            if decision in ('suspended', 'rejected') and reg.school_id and not reg.is_claim:
                School.objects.filter(pk=reg.school_id).update(verified=False, **({'status': 'suspended'} if decision == 'suspended' else {}))
            if decision in ('rejected', 'suspended'):
                revoke_all_sessions(reg.owner_id)  # signed out everywhere at once
        reg.reviewed_by, reg.reviewed_at = actor, timezone.now()
        reg.save()

    audit(actor, action, 'SchoolRegistration', reg.pk, {'reason': reason, 'isClaim': reg.is_claim, 'schoolId': reg.school_id or reg.claimed_school_id}, request)
    return notify_owner_decision(reg, decision)


def review_listing(school: School, decision: str, actor, note: str | None = None, request=None) -> bool:
    if school.status not in ('pending', 'info_requested'):
        raise ApiError(404, 'No pending submission for this school')
    norm_decision = {
        'approve': 'approved',
        'reject': 'rejected',
        'request_info': 'info_requested',
    }.get(str(decision or '').strip().lower(), str(decision or '').strip().lower())
    school.status, school.review_note = norm_decision, note or ''
    if norm_decision == 'approved' and vget(school, 'emailVerifiedAt'):
        school.verified = True
    school.save()
    audit(actor, f'school.review.{norm_decision}', 'School', school.pk, {'note': note}, request)
    return notify_listing_decision(school, norm_decision)


def review_photo(photo: Photo, decision: str, actor, note: str | None = None, request=None) -> None:
    school = School.objects.filter(pk=photo.school_id).first()
    photo.status, photo.review_note, photo.reviewed_at = decision, note or '', timezone.now()
    photo.save()
    if decision == 'approved':
        apply_approved(photo.pk)
    audit(actor, f'photo.{decision}', 'Photo', photo.pk, {'note': note}, request)
    if school and photo.owner_id:
        notify_photo_decision(school, photo.role, decision, note)
