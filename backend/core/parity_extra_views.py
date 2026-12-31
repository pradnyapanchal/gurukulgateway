import json
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone

from .errors import ApiError
from .models import (
    AuditLog,
    CategoryContact,
    ChangeSnapshot,
    Notification,
    PaymentGatewayConfig,
    School,
    SiteSetting,
    SlugRedirect,
    User,
)
from .validators import json_body
from .views import route
from .views_superadmin import sa_view


APPEARANCE_ENTITY_TYPES = {'appearance', 'theme', 'admin_appearance', 'owner_appearance', 'student_appearance'}


def _ok(data=None, status: int = 200, **extra) -> JsonResponse:
    out = {'success': True}
    if data is not None:
        out['data'] = data
    out.update(extra)
    return JsonResponse(out, status=status, json_dumps_params={'ensure_ascii': False})


def _owner_or_admin_user(request):
    u = request.get_user()
    if u is None or u.status != 'active' or u.role not in ('admin', 'owner', 'school_owner'):
        raise ApiError(401, 'Please sign in as an Owner or Super Admin')
    return u


def record_change_and_notify(
    actor,
    entity_type: str,
    entity_id,
    entity_label: str,
    action: str,
    before_data=None,
    after_data=None,
    notify_owners: bool = False,
    notify_parents: bool = False,
    notify_admins: bool = True,
    owner_user_ids=None,
    link: str = '',
    admin_link: str = '',
):
    """Record a revertible ChangeSnapshot + AuditLog and dispatch bell notifications across all panels (excluding appearance)."""
    def _safe(v):
        if v is None:
            return None
        d = v if isinstance(v, dict) else {'raw': v}
        return json.loads(json.dumps(d, default=str))

    actor_email = getattr(actor, 'email', None) or 'System'
    snap = ChangeSnapshot.objects.create(
        entity_type=entity_type,
        entity_id=str(entity_id),
        entity_label=str(entity_label)[:255],
        action=action,
        before_data=_safe(before_data),
        after_data=_safe(after_data),
        actor_email=actor_email[:200],
    )
    AuditLog.objects.create(
        actor=actor if getattr(actor, 'id', None) else None,
        action=f'{entity_type}.{action}',
        target_type=entity_type,
        target_id=str(entity_id),
        meta={'label': entity_label, 'snapshot_id': snap.id},
    )

    # Exclude appearance-related changes from cross-panel notifications
    if entity_type.lower() in APPEARANCE_ENTITY_TYPES:
        return snap

    title = f'{entity_type.replace("_", " ").title()} {action.title()}: {entity_label}'[:160]
    body = f'Updated by {actor_email} at {timezone.localtime().strftime("%d %b %Y %I:%M %p")}.'
    notified_ids = set()

    if notify_admins:
        admin_ids = list(User.objects.filter(role='admin', status='active').values_list('id', flat=True)[:200])
        admin_notes = [
            Notification(
                user_id=uid,
                type=f'{entity_type}_{action}',
                title=title,
                body=body,
                link=admin_link or link or '/super-admin/audit',
            )
            for uid in admin_ids
            if uid not in notified_ids
        ]
        if admin_notes:
            Notification.objects.bulk_create(admin_notes)
            notified_ids.update(admin_ids)

    if owner_user_ids:
        specific_owner_ids = [uid for uid in owner_user_ids if uid and uid not in notified_ids]
        if specific_owner_ids:
            Notification.objects.bulk_create([
                Notification(
                    user_id=uid,
                    type=f'{entity_type}_{action}',
                    title=title,
                    body=body,
                    link=link or '/owner/dashboard',
                )
                for uid in specific_owner_ids
            ])
            notified_ids.update(specific_owner_ids)
    elif notify_owners:
        # User.ROLES uses 'school_owner' (keep 'owner' in filter for backward compatibility)
        owner_ids = [
            uid for uid in User.objects.filter(role__in=['school_owner', 'owner'], status='active').values_list('id', flat=True)[:200]
            if uid not in notified_ids
        ]
        if owner_ids:
            Notification.objects.bulk_create([
                Notification(user_id=uid, type=f'{entity_type}_{action}', title=title, body=body, link=link or '/owner/dashboard')
                for uid in owner_ids
            ])
            notified_ids.update(owner_ids)

    if notify_parents:
        parent_ids = [
            uid for uid in User.objects.filter(role__in=['parent', 'student'], status='active').values_list('id', flat=True)[:200]
            if uid not in notified_ids
        ]
        if parent_ids:
            Notification.objects.bulk_create([
                Notification(user_id=uid, type=f'{entity_type}_{action}', title=title, body=body, link=link or '/account')
                for uid in parent_ids
            ])
            notified_ids.update(parent_ids)
    return snap


@sa_view
def sa_change_history(request):
    if request.method != 'GET':
        raise ApiError(405, 'Method not allowed')
    qs = ChangeSnapshot.objects.all()
    etype = (request.GET.get('entity_type') or '').strip()
    q = (request.GET.get('search') or '').strip()
    if etype:
        qs = qs.filter(entity_type=etype)
    if q:
        qs = qs.filter(Q(entity_label__icontains=q) | Q(entity_type__icontains=q) | Q(actor_email__icontains=q))
    items = [
        {
            'id': s.id,
            'entity_type': s.entity_type,
            'entity_id': s.entity_id,
            'entity_label': s.entity_label,
            'action': s.action,
            'before_data': s.before_data,
            'after_data': s.after_data,
            'actor_email': s.actor_email,
            'reverted': s.reverted,
            'reverted_at': s.reverted_at.isoformat() if s.reverted_at else None,
            'created_at': s.created_at.isoformat() if s.created_at else None,
        }
        for s in qs[:200]
    ]
    resp = _ok({'items': items})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@sa_view
def sa_change_history_revert(request, id):
    if request.method != 'POST':
        raise ApiError(405, 'Method not allowed')
    snap = ChangeSnapshot.objects.filter(id=id).first()
    if not snap:
        raise ApiError(404, 'Change snapshot not found')
    if snap.reverted:
        raise ApiError(400, 'This change has already been reverted')
    before = snap.before_data
    if not before and snap.action != 'create':
        raise ApiError(400, 'No previous snapshot data available to revert')

    et = snap.entity_type
    eid = snap.entity_id

    if et == 'redirect':
        if snap.action == 'create':
            SlugRedirect.objects.filter(id=eid).delete()
        else:
            school = None
            if before.get('school_id'):
                school = School.objects.filter(id=before['school_id']).first()
            elif before.get('toSlug'):
                school = School.objects.filter(slug=before['toSlug']).first()
            if school and before.get('old_slug'):
                SlugRedirect.objects.update_or_create(
                    old_slug=before['old_slug'],
                    defaults={'school': school},
                )
    elif et == 'site_brand':
        SiteSetting.objects.update_or_create(
            key='site_brand_draft',
            defaults={'value': json.dumps(before), 'note': 'Reverted Site Studio draft'},
        )
        if before.get('_published'):
            pub_data = {k: v for k, v in before.items() if k != '_published'}
            SiteSetting.objects.update_or_create(
                key='site_brand_config',
                defaults={'value': json.dumps(pub_data), 'note': 'Reverted Site Studio published'},
            )
    elif et == 'legal_pages':
        SiteSetting.objects.update_or_create(
            key='legal_pages_config',
            defaults={'value': json.dumps(before), 'note': 'Reverted Legal Pages'},
        )
    elif et == 'category_contact':
        if snap.action == 'create':
            CategoryContact.objects.filter(id=eid).delete()
        else:
            CategoryContact.objects.update_or_create(
                id=int(eid) if str(eid).isdigit() else None,
                defaults={
                    k: v for k, v in before.items()
                    if k in ('category', 'state', 'city', 'label', 'phone', 'is_active', 'is_visible', 'show_phone', 'show_on_listing', 'show_on_mobile_sticky', 'show_on_detail')
                },
            )
    elif et == 'payment_gateway':
        if snap.action == 'create':
            PaymentGatewayConfig.objects.filter(id=eid).delete()
        else:
            gw = PaymentGatewayConfig.objects.filter(id=eid).first()
            if gw:
                for f in ('display_name', 'is_active', 'is_sandbox', 'key_id', 'upi_id', 'validation_status'):
                    if f in before:
                        setattr(gw, f, before[f])
                gw.save()
    elif et == 'watermark':
        SiteSetting.objects.update_or_create(
            key='watermark_config',
            defaults={'value': json.dumps(before), 'note': 'Reverted Watermark Config'},
        )
    elif et == 'display_counts':
        from django.core.cache import cache
        SiteSetting.objects.update_or_create(
            key='school_display_counts',
            defaults={'value': json.dumps(before or {}), 'note': 'Reverted Display Counts'},
        )
        cache.delete('gg_display_count_overrides')
    elif et == 'featured_config':
        from django.core.cache import cache
        SiteSetting.objects.update_or_create(
            key='featured_schools_config_v1',
            defaults={'value': json.dumps(before if isinstance(before, dict) else {'items': {}}), 'note': 'Reverted Featured Ordering & Visibility'},
        )
        cache.delete('gg_display_count_overrides')
        cache.delete('gg_featured_school_ids')
    elif et == 'featured_status':
        from django.core.cache import cache
        sid_val = before.get('school_id') or (int(eid) if str(eid).isdigit() else None)
        if sid_val is not None:
            School.objects.filter(id=int(sid_val)).update(
                partner=bool(before.get('partner', False)),
                pin_recommended=bool(before.get('pin_recommended', False)),
            )
        if isinstance(before.get('featured_ids'), list):
            SiteSetting.objects.update_or_create(
                key='featured_school_ids',
                defaults={'value': json.dumps(before['featured_ids']), 'note': 'Reverted Featured school IDs'},
            )
        if 'override' in before and sid_val is not None:
            ov_row = SiteSetting.objects.filter(key='school_display_counts').first()
            try:
                cur_ov = json.loads(ov_row.value) if ov_row and ov_row.value else {}
            except Exception:
                cur_ov = {}
            if not isinstance(cur_ov, dict):
                cur_ov = {}
            if before['override'] is None:
                cur_ov.pop(str(sid_val), None)
            elif isinstance(before['override'], dict):
                cur_ov[str(sid_val)] = before['override']
            SiteSetting.objects.update_or_create(
                key='school_display_counts',
                defaults={'value': json.dumps(cur_ov), 'note': 'Reverted school display count override'},
            )
        cache.delete('gg_display_count_overrides')
        cache.delete('gg_featured_school_ids')
    elif et == 'top_schools':
        lists_val = before.get('lists') if isinstance(before, dict) and isinstance(before.get('lists'), list) else None
        if lists_val is None:
            raise ApiError(400, 'Legacy snapshot has no full Top Schools list data to revert')
        SiteSetting.objects.update_or_create(
            key='top_schools_lists',
            defaults={'value': json.dumps(lists_val), 'note': 'Reverted Top Schools lists'},
        )
    elif et == 'ranking_system':
        if not isinstance(before, dict):
            raise ApiError(400, 'Snapshot has no Ranking System config to revert')
        SiteSetting.objects.update_or_create(
            key='ranking_system_config',
            defaults={'value': json.dumps(before), 'note': 'Reverted Ranking System Config'},
        )
    elif et == 'fee_tiers':
        tiers_val = before.get('tiers') if isinstance(before, dict) and isinstance(before.get('tiers'), list) else None
        if tiers_val is None:
            raise ApiError(400, 'Snapshot has no fee tiers data to revert')
        SiteSetting.objects.update_or_create(
            key='fee_tiers_config',
            defaults={'value': json.dumps(tiers_val), 'note': 'Reverted Fee Tiers'},
        )
    elif et == 'school':
        sc = School.objects.filter(id=int(eid)).first() if str(eid).isdigit() else None
        if sc and isinstance(before, dict):
            allowed = (
                'name', 'city', 'state', 'area', 'type', 'gender', 'hostel',
                'fee_min', 'fee_max', 'fee_label', 'status', 'partner',
                'pin_recommended', 'admissions_open', 'international', 'verified',
                'description', 'about', 'website', 'phone', 'email',
            )
            for f in allowed:
                if f in before:
                    setattr(sc, f, before[f])
            sc.save()
    elif et == 'review':
        from .models import Review
        if snap.action == 'create':
            rv = Review.objects.filter(id=int(eid)).first() if str(eid).isdigit() else None
            sid_sync = rv.school_id if rv else (before.get('school_id') if isinstance(before, dict) else None)
            if rv:
                rv.delete()
            if sid_sync:
                School.objects.filter(id=sid_sync).update(
                    reviews=Review.objects.filter(school_id=sid_sync, status='published').count()
                )
        elif isinstance(before, dict):
            rv = Review.objects.filter(id=int(eid)).first() if str(eid).isdigit() else None
            sid_sync = before.get('school_id') or (rv.school_id if rv else None)
            if rv:
                for f in ('author', 'role', 'rating', 'title', 'text', 'status', 'verified', 'source'):
                    if f in before:
                        setattr(rv, f, before[f])
                rv.save()
            elif sid_sync:
                Review.objects.create(
                    school_id=int(sid_sync),
                    author=before.get('author') or 'Parent',
                    role=before.get('role') or 'Parent',
                    rating=float(before.get('rating') or 5.0),
                    title=before.get('title'),
                    text=before.get('text') or '',
                    status=before.get('status') or 'published',
                    verified=bool(before.get('verified', True)),
                    source=before.get('source'),
                )
            if sid_sync:
                School.objects.filter(id=int(sid_sync)).update(
                    reviews=Review.objects.filter(school_id=int(sid_sync), status='published').count()
                )
    else:
        raise ApiError(400, f'Revert not supported for entity_type "{et}"')

    snap.reverted = True
    snap.reverted_at = timezone.now()
    snap.save(update_fields=['reverted', 'reverted_at'])
    record_change_and_notify(
        request.me,
        et,
        eid,
        f'Reverted: {snap.entity_label}',
        'revert',
        before_data=snap.after_data,
        after_data=before,
        notify_owners=True,
        notify_admins=True,
    )
    resp = _ok({'reverted': True, 'id': snap.id, 'entity_type': et})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


def validate_gateway_payload(provider: str, key_id: str, key_secret: str, upi_id: str, is_sandbox: bool = True, salt: str = '') -> tuple[bool, str]:
    from .gateway_adapters import validate_credentials
    return validate_credentials(provider, key_id, key_secret, salt=salt, upi_id=upi_id, is_sandbox=is_sandbox)


def _mask_secret(val: str) -> str:
    if not val:
        return ''
    return ('*' * max(4, min(12, len(val) - 4))) + val[-4:]


def _gw_json(gw: PaymentGatewayConfig) -> dict:
    return {
        'id': gw.id,
        'owner_id': gw.owner_id,
        'owner_email': gw.owner.email if gw.owner else '',
        'school_name': gw.owner.institution_name if gw.owner and gw.owner.institution_name else 'Platform Default',
        'provider': gw.gateway,
        'gateway': gw.gateway,
        'display_name': gw.display_name,
        'is_active': gw.is_active,
        'is_default': bool(getattr(gw, 'is_default', False)),
        'is_sandbox': gw.is_sandbox,
        'key_id': gw.key_id,
        'key_secret_masked': _mask_secret(gw.key_secret),
        'salt_masked': _mask_secret(getattr(gw, 'salt', '') or ''),
        'key_secret': '••••••••' if gw.key_secret else '',
        'salt': '••••••••' if getattr(gw, 'salt', '') else '',
        'webhook_secret': '••••••••' if gw.webhook_secret else '',
        'upi_id': gw.upi_id,
        'beneficiary_name': getattr(gw, 'beneficiary_name', '') or '',
        'supported_methods': getattr(gw, 'supported_methods', None) or ['UPI', 'Cards', 'NetBanking'],
        'validation_status': gw.validation_status,
        'last_error': gw.last_error,
        'last_validated_at': gw.last_validated_at.isoformat() if gw.last_validated_at else None,
        'created_at': gw.created_at.isoformat() if gw.created_at else None,
        'updated_at': gw.updated_at.isoformat() if gw.updated_at else None,
    }


def payment_gateways(request):
    def get(r):
        u = _owner_or_admin_user(r)
        qs = PaymentGatewayConfig.objects.select_related('owner').all()
        if u.role in ('owner', 'school_owner'):
            qs = qs.filter(Q(owner=u) | Q(owner__isnull=True))
        return _ok({'items': [_gw_json(g) for g in qs]})

    def post(r):
        u = _owner_or_admin_user(r)
        b = json_body(r)
        from .gateway_adapters import normalize_provider
        provider = normalize_provider(b.get('provider') or b.get('gateway') or 'razorpay')
        key_id = (b.get('key_id') or '').strip()
        key_secret = (b.get('key_secret') or '').strip()
        salt = (b.get('salt') or '').strip()
        upi_id = (b.get('upi_id') or '').strip()
        is_sandbox = bool(b.get('is_sandbox', True))
        valid, msg = validate_gateway_payload(provider, key_id, key_secret, upi_id, is_sandbox, salt=salt)
        if not valid:
            raise ApiError(400, msg)

        owner_val = None if u.role == 'admin' else u
        make_default = bool(b.get('is_default')) or not PaymentGatewayConfig.objects.filter(owner=owner_val, is_default=True).exists()
        if make_default:
            PaymentGatewayConfig.objects.filter(owner=owner_val, is_default=True).update(is_default=False)

        gw = PaymentGatewayConfig.objects.create(
            owner=owner_val,
            gateway=provider,
            display_name=(b.get('display_name') or provider.replace('_', ' ').title()).strip()[:120],
            is_active=bool(b.get('is_active', True)),
            is_default=make_default,
            is_sandbox=is_sandbox,
            key_id=key_id,
            key_secret=key_secret,
            salt=salt,
            webhook_secret=(b.get('webhook_secret') or '').strip(),
            upi_id=upi_id,
            beneficiary_name=(b.get('beneficiary_name') or '').strip()[:160],
            supported_methods=b.get('supported_methods') if isinstance(b.get('supported_methods'), list) else ['UPI', 'Cards', 'NetBanking'],
            validation_status='valid',
            last_error='',
            last_validated_at=timezone.now(),
        )
        record_change_and_notify(
            u,
            'payment_gateway',
            gw.id,
            f'{gw.display_name} ({gw.gateway})',
            'create',
            None,
            _gw_json(gw),
            notify_owners=True,
            notify_parents=(u.role in ('owner', 'school_owner')),
            link='/owner/billing',
        )
        return _ok(_gw_json(gw), status=201)

    return route(request, {'GET': get, 'POST': post})


def payment_gateway_detail(request, id):
    def patch(r, id):
        u = _owner_or_admin_user(r)
        gw = PaymentGatewayConfig.objects.filter(id=id).first()
        if not gw:
            raise ApiError(404, 'Payment gateway not found')
        if u.role in ('owner', 'school_owner') and gw.owner_id != u.id:
            raise ApiError(403, 'Permission denied')
        b = json_body(r)
        before = _gw_json(gw)
        provider = (b.get('provider') or b.get('gateway') or gw.gateway).strip().lower()
        key_id = b.get('key_id', gw.key_id)
        key_secret = b.get('key_secret', gw.key_secret)
        if key_secret == '••••••••':
            key_secret = gw.key_secret
        salt_val = b.get('salt', getattr(gw, 'salt', ''))
        if str(salt_val or '').startswith('••••'):
            salt_val = getattr(gw, 'salt', '')
        upi_id = b.get('upi_id', gw.upi_id)
        is_sandbox = bool(b.get('is_sandbox', gw.is_sandbox))
        valid, msg = validate_gateway_payload(provider, key_id, key_secret, upi_id, is_sandbox, salt=salt_val)
        if not valid:
            gw.validation_status = 'invalid'
            gw.last_error = msg
            gw.is_active = False
            gw.save(update_fields=['validation_status', 'last_error', 'is_active'])
            raise ApiError(400, msg)

        gw.gateway = provider
        if 'display_name' in b:
            gw.display_name = str(b['display_name']).strip()[:120]
        if 'is_sandbox' in b:
            gw.is_sandbox = bool(b['is_sandbox'])
        if 'is_active' in b:
            gw.is_active = bool(b['is_active'])
        gw.key_id = key_id
        gw.key_secret = key_secret
        if 'salt' in b and not str(b['salt'] or '').startswith('••••'):
            gw.salt = str(b['salt'] or '').strip()
        if 'webhook_secret' in b and b['webhook_secret'] != '••••••••':
            gw.webhook_secret = b['webhook_secret']
        gw.upi_id = upi_id
        gw.validation_status = 'valid'
        gw.last_error = ''
        gw.last_validated_at = timezone.now()
        gw.save()
        record_change_and_notify(
            u,
            'payment_gateway',
            gw.id,
            f'{gw.display_name} ({gw.gateway})',
            'update',
            before,
            _gw_json(gw),
            notify_owners=True,
            notify_parents=False,
            link='/owner/billing',
        )
        return _ok(_gw_json(gw))

    def delete(r, id):
        u = _owner_or_admin_user(r)
        gw = PaymentGatewayConfig.objects.filter(id=id).first()
        if not gw:
            raise ApiError(404, 'Payment gateway not found')
        if u.role in ('owner', 'school_owner') and gw.owner_id != u.id:
            raise ApiError(403, 'Permission denied')
        before = _gw_json(gw)
        lbl = f'{gw.display_name} ({gw.gateway})'
        gw.delete()
        record_change_and_notify(u, 'payment_gateway', id, lbl, 'delete', before, None, notify_owners=True)
        return _ok({'deleted': True})

    return route(request, {'PATCH': patch, 'PUT': patch, 'DELETE': delete}, id)


def payment_gateway_toggle(request, id):
    def post(r, id):
        u = _owner_or_admin_user(r)
        gw = PaymentGatewayConfig.objects.filter(id=id).first()
        if not gw:
            raise ApiError(404, 'Payment gateway not found')
        if u.role in ('owner', 'school_owner') and gw.owner_id != u.id:
            raise ApiError(403, 'Permission denied')
        before = _gw_json(gw)
        if not gw.is_active:
            valid, msg = validate_gateway_payload(gw.gateway, gw.key_id, gw.key_secret, gw.upi_id, gw.is_sandbox, salt=getattr(gw, 'salt', ''))
            if not valid:
                gw.validation_status = 'invalid'
                gw.last_error = msg
                gw.save(update_fields=['validation_status', 'last_error'])
                raise ApiError(400, f'Cannot activate invalid gateway: {msg}')
        gw.is_active = not gw.is_active
        gw.validation_status = 'valid' if gw.is_active else gw.validation_status
        gw.save(update_fields=['is_active', 'validation_status'])
        record_change_and_notify(
            u,
            'payment_gateway',
            gw.id,
            f'{gw.display_name} ({"Activated" if gw.is_active else "Deactivated"})',
            'toggle',
            before,
            _gw_json(gw),
            notify_owners=True,
            notify_parents=(u.role in ('owner', 'school_owner')),
            link='/owner/billing',
        )
        return _ok(_gw_json(gw))

    return route(request, {'POST': post}, id)


def payment_gateway_set_default(request, id):
    def post(r, id):
        u = _owner_or_admin_user(r)
        gw = PaymentGatewayConfig.objects.filter(id=id).first()
        if not gw:
            raise ApiError(404, 'Payment gateway not found')
        if u.role in ('owner', 'school_owner') and gw.owner_id != u.id:
            raise ApiError(403, 'Permission denied')
        valid, msg = validate_gateway_payload(gw.gateway, gw.key_id, gw.key_secret, gw.upi_id, gw.is_sandbox, salt=getattr(gw, 'salt', ''))
        if not valid:
            raise ApiError(400, f'Cannot set default: {msg}')
        PaymentGatewayConfig.objects.filter(owner_id=gw.owner_id, is_default=True).update(is_default=False)
        gw.is_default = True
        gw.is_active = True
        gw.save(update_fields=['is_default', 'is_active'])
        return _ok(_gw_json(gw))

    return route(request, {'POST': post}, id)


def payment_gateway_validate(request, id):
    def post(r, id):
        u = _owner_or_admin_user(r)
        gw = PaymentGatewayConfig.objects.filter(id=id).first()
        if not gw:
            raise ApiError(404, 'Payment gateway not found')
        from .gateway_adapters import test_gateway_connection
        valid, msg = test_gateway_connection(gw)
        gw.validation_status = 'valid' if valid else 'invalid'
        gw.last_error = '' if valid else msg
        gw.last_validated_at = timezone.now()
        if not valid:
            gw.is_active = False
        gw.save(update_fields=['validation_status', 'last_error', 'last_validated_at', 'is_active'])
        if not valid:
            raise ApiError(400, msg)
        return _ok({'valid': True, 'message': msg, 'gateway': _gw_json(gw)})

    return route(request, {'POST': post}, id)


def payment_gateway_checkout_mode(request):
    from .billing_service import get_plan_setting, set_plan_setting

    def get(r):
        _owner_or_admin_user(r)
        mode = str(get_plan_setting('checkout_mode', 'multi') or 'multi').lower()
        return _ok({'checkout_mode': mode if mode in ('single', 'multi') else 'multi'})

    def post(r):
        u = _owner_or_admin_user(r)
        if u.role != 'admin':
            raise ApiError(403, 'Super Admin access required')
        b = json_body(r)
        mode = str(b.get('checkout_mode') or 'multi').strip().lower()
        if mode not in ('single', 'multi'):
            raise ApiError(400, 'Invalid checkout mode')
        set_plan_setting('checkout_mode', mode)
        return _ok({'checkout_mode': mode})

    return route(request, {'GET': get, 'POST': post})


def owner_announcements(request):
    """DB-backed Owner Announcements stored in SiteSetting ('owner_announcements_v1')."""
    import uuid

    def _load():
        row = SiteSetting.objects.filter(key='owner_announcements_v1').first()
        if not row or not row.value:
            return []
        try:
            parsed = json.loads(row.value)
            return parsed if isinstance(parsed, list) else []
        except Exception:
            return []

    def get(r):
        u = _owner_or_admin_user(r)
        items = _load()
        if u.role != 'admin':
            items = [it for it in items if str(it.get('ownerId') or '') in ('', str(u.id))]
        return _ok({'items': items, 'data': items})

    def post(r):
        u = _owner_or_admin_user(r)
        b = json_body(r)
        title = str(b.get('title') or '').strip()[:200]
        body_txt = str(b.get('body') or b.get('message') or '').strip()
        if not title or not body_txt:
            raise ApiError(400, 'Announcement title and message are required')
        items = _load()
        entry = {
            'id': uuid.uuid4().hex[:12],
            'title': title,
            'body': body_txt,
            'audience': str(b.get('audience') or 'parents'),
            'schoolId': b.get('schoolId') or None,
            'ownerId': str(u.id),
            'authorName': f'{u.first_name} {u.last_name}'.strip() or u.email,
            'createdAt': timezone.now().isoformat(),
        }
        items.insert(0, entry)
        SiteSetting.objects.update_or_create(
            key='owner_announcements_v1',
            defaults={'value': json.dumps(items[:200]), 'note': 'Owner announcements'},
        )
        return _ok(entry, status=201)

    return route(request, {'GET': get, 'POST': post})


PORTAL_STORE_ALLOWED = {
    'videos', 'admission_dates', 'admission_process', 'register_prompt',
    'our_story', 'institutions', 'enquiries_config', 'footer_contact',
    'homepage_images', 'faqs_extra', 'site_limits', 'duplicates_dismissed',
    'gg_student_theme', 'gg_owner_theme', 'gg_admin_theme',
    'gg_pending_date_requests', 'gg_approved_dates',
}


def sa_portal_store(request, key):
    """DB-backed JSON store for Super Admin modules via SiteSetting ('portal_mod_<key>')."""
    clean_key = str(key or '').strip().lower().replace('-', '_')
    if clean_key not in PORTAL_STORE_ALLOWED:
        raise ApiError(404, 'Unknown portal store key')
    setting_key = f'portal_mod_{clean_key}'[:60]

    def get(r):
        row = SiteSetting.objects.filter(key=setting_key).first()
        val = None
        if row and row.value:
            try:
                val = json.loads(row.value)
            except Exception:
                val = None
        return _ok({'key': clean_key, 'value': val})

    def post(r):
        u = r.get_user()
        if u is None or u.status != 'active' or u.role != 'admin':
            raise ApiError(403, 'Super Admin access required')
        b = json_body(r)
        val = b.get('value') if 'value' in b else b
        SiteSetting.objects.update_or_create(
            key=setting_key,
            defaults={'value': json.dumps(val), 'note': f'Portal module config: {clean_key}'},
        )
        from .cache_epoch import bump_cache_epoch
        bump_cache_epoch()
        return _ok({'key': clean_key, 'value': val, 'saved': True})

    return route(request, {'GET': get, 'POST': post, 'PUT': post}, key)


def sa_duplicates_view(request):
    """GET/POST /api/super-admin/duplicates — detect and merge or dismiss real DB duplicate schools."""
    from .models import Admission, CampusVisit, Enquiry, Lead, Photo, Review, School

    def _dismissed_set():
        row = SiteSetting.objects.filter(key='portal_mod_duplicates_dismissed').first()
        if not row or not row.value:
            return set()
        try:
            arr = json.loads(row.value)
            return set(str(x) for x in arr) if isinstance(arr, list) else set()
        except Exception:
            return set()

    def get(r):
        require_admin(r)
        dismissed = _dismissed_set()
        buckets: dict[tuple[str, str], list] = {}
        rows = list(
            School.objects.exclude(status='archived')
            .values('id', 'name', 'city', 'state', 'status', 'verified', 'reviews')
            .order_by('id')[:3000]
        )
        for s in rows:
            nm = ''.join(ch for ch in str(s['name'] or '').lower() if ch.isalnum())
            ct = str(s['city'] or '').strip().lower()
            if not nm or not ct:
                continue
            buckets.setdefault((nm[:24], ct), []).append(s)

        candidates = []
        for (_nm, _ct), grp in buckets.items():
            if len(grp) < 2:
                continue
            grp_sorted = sorted(grp, key=lambda x: (not bool(x['verified']), -(x['reviews'] or 0), x['id']))
            primary = grp_sorted[0]
            for sec in grp_sorted[1:]:
                pair_key = f"{min(primary['id'], sec['id'])}:{max(primary['id'], sec['id'])}"
                if pair_key in dismissed:
                    continue
                candidates.append({
                    'id': pair_key,
                    'name': primary['name'],
                    'city': primary['city'],
                    'matchReason': 'Matching normalized school name and city in directory.',
                    'primaryId': primary['id'],
                    'primaryName': f"{primary['name']} ({primary['status']})",
                    'secondaryId': sec['id'],
                    'secondaryName': f"{sec['name']} ({sec['status']})",
                    'similarity': '95%' if primary['name'].lower() == sec['name'].lower() else '88%',
                })
                if len(candidates) >= 50:
                    break
            if len(candidates) >= 50:
                break
        return _ok({'duplicates': candidates})

    def post(r):
        u = require_admin(r)
        b = json_body(r)
        action = str(b.get('action') or '').strip().lower()
        p_id = int(b.get('primaryId') or 0)
        s_id = int(b.get('secondaryId') or 0)
        if p_id <= 0 or s_id <= 0 or p_id == s_id:
            raise ApiError(400, 'Valid distinct primaryId and secondaryId are required')
        pair_key = f'{min(p_id, s_id)}:{max(p_id, s_id)}'

        if action == 'dismiss':
            dismissed = list(_dismissed_set() | {pair_key})
            SiteSetting.objects.update_or_create(
                key='portal_mod_duplicates_dismissed',
                defaults={'value': json.dumps(dismissed[:500]), 'note': 'Dismissed duplicate school pairs'},
            )
            return _ok({'dismissed': True, 'pair': pair_key})

        if action == 'merge':
            primary = School.objects.filter(pk=p_id).first()
            secondary = School.objects.filter(pk=s_id).first()
            if not primary or not secondary:
                raise ApiError(404, 'Primary or secondary school record not found')
            for ModelCls in (Photo, Review, Lead, Enquiry, Admission, CampusVisit):
                try:
                    ModelCls.objects.filter(school=secondary).update(school=primary)
                except Exception:
                    pass
            secondary.status = 'archived'
            secondary.save(update_fields=['status'])
            from .cache_epoch import bump_cache_epoch
            bump_cache_epoch()
            record_change_and_notify(
                u, 'school_merge', primary.id,
                f'Merged #{secondary.id} into #{primary.id}', 'merge',
                {'secondaryId': secondary.id}, {'primaryId': primary.id},
            )
            return _ok({'merged': True, 'primaryId': primary.id, 'archivedId': secondary.id})

        raise ApiError(400, 'action must be dismiss or merge')

    return route(request, {'GET': get, 'POST': post})
