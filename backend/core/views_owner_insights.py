"""Owner Insights Views: Real-time Reviews and Analytics for School Owners."""

from datetime import timedelta
from django.http import JsonResponse
from django.utils import timezone
from django.db.models import Avg, Count, Q

from .models import School, Review, Lead, Admission
from .views_panel import done
from .middleware import fail
from .errors import ApiError
from .validators import json_body


def _get_owner_schools(request):
    u = getattr(request, 'me', None)
    if not u:
        raise ApiError(401, 'Authentication required')

    school_id = request.GET.get('schoolId')
    owned = School.objects.filter(owner=u)
    if not owned.exists() and u.role == 'admin':
        # Super admin view: allow viewing any school or first school
        if school_id and str(school_id).isdigit():
            target = School.objects.filter(pk=int(school_id)).first()
            if target:
                return [target]
        first = School.objects.first()
        return [first] if first else []

    if school_id and str(school_id).isdigit():
        target = owned.filter(pk=int(school_id)).first()
        if target:
            return [target]

    return list(owned)


def owner_reviews(request):
    """Real database reviews for owner's claimed institutions with category ratings."""
    if request.method != 'GET':
        return fail(405, 'Method not allowed')

    schools = _get_owner_schools(request)
    if not schools:
        return done({
            'total': 0,
            'averageRating': 0.0,
            'ratingDistribution': {5: 0, 4: 0, 3: 0, 2: 0, 1: 0},
            'categoryAverages': {
                'Academics': 0.0,
                'Infrastructure': 0.0,
                'Sports': 0.0,
                'Safety': 0.0,
                'ValueForMoney': 0.0,
                'Teachers': 0.0,
            },
            'reviews': [],
        })

    reviews_qs = Review.objects.filter(school__in=schools).order_by('-reviewed_on')

    # Status filter if requested
    status = request.GET.get('status')
    if status:
        reviews_qs = reviews_qs.filter(status=status)

    total = reviews_qs.count()
    avg_rating = reviews_qs.aggregate(Avg('rating'))['rating__avg'] or 0.0
    avg_rating = round(float(avg_rating), 1)

    # Star distribution
    dist = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0}
    for r in reviews_qs:
        star = max(1, min(5, int(round(r.rating or 5))))
        dist[star] = dist.get(star, 0) + 1

    # Category averages
    cat_keys = ['Academics', 'Infrastructure', 'Sports', 'Safety', 'ValueForMoney', 'Teachers']
    cat_sums = {k: 0.0 for k in cat_keys}
    cat_counts = {k: 0 for k in cat_keys}

    items = []
    for r in reviews_qs:
        cat_ratings = {}
        if isinstance(r.ratings, dict):
            for k, val in r.ratings.items():
                # Normalize key names
                normalized_k = k.title().replace(' ', '')
                if normalized_k in cat_keys and isinstance(val, (int, float)):
                    cat_ratings[normalized_k] = float(val)
                    cat_sums[normalized_k] += float(val)
                    cat_counts[normalized_k] += 1
        elif r.rating:
            # Fallback baseline
            base_score = float(r.rating)
            for k in cat_keys:
                cat_ratings[k] = base_score
                cat_sums[k] += base_score
                cat_counts[k] += 1

        import json as _json
        from .models import SiteSetting
        rep_row = SiteSetting.objects.filter(key='review_replies_v1').first()
        try:
            rep_map = _json.loads(rep_row.value) if (rep_row and rep_row.value) else {}
        except Exception:
            rep_map = {}
        r_meta = rep_map.get(str(r.id), {}) if isinstance(rep_map, dict) else {}
        items.append({
            'id': r.id,
            'author': r.author or 'Verified Parent',
            'role': r.role or 'Parent',
            'rating': round(float(r.rating or 5.0), 1),
            'title': r.title or '',
            'text': r.text or '',
            'date': r.reviewed_on.strftime('%d %b %Y') if r.reviewed_on else 'Recent',
            'schoolName': r.school.name if r.school else 'School',
            'verified': bool(r.verified),
            'status': r.status,
            'categoryRatings': cat_ratings,
            'reply': r_meta.get('reply', ''),
            'replyStatus': r_meta.get('status', 'approved'),
        })

    cat_averages = {}
    for k in cat_keys:
        count = cat_counts[k]
        cat_averages[k] = round(cat_sums[k] / count, 1) if count > 0 else avg_rating

    return done({
        'total': total,
        'averageRating': avg_rating,
        'ratingDistribution': dist,
        'categoryAverages': cat_averages,
        'reviews': items,
        'data': items,  # Compatible format
    })


def owner_review_reply(request, id):
    """Submit an official school reply to a review."""
    import json as _json
    from django.utils import timezone as _tz
    from .models import SiteSetting
    if request.method != 'POST':
        return fail(405, 'Method not allowed')

    schools = _get_owner_schools(request)
    review = Review.objects.filter(pk=id, school__in=schools).first()
    if not review:
        raise ApiError(404, 'Review not found or not owned by your school')

    body = json_body(request)
    reply_text = (body.get('reply') or '').strip()
    if not reply_text:
        raise ApiError(400, 'Reply text is required')

    row, _ = SiteSetting.objects.get_or_create(key='review_replies_v1', defaults={'value': '{}'})
    try:
        rep_map = _json.loads(row.value) if row.value else {}
    except Exception:
        rep_map = {}
    if not isinstance(rep_map, dict):
        rep_map = {}
    rep_map[str(review.id)] = {
        'reply': reply_text,
        'status': 'pending',
        'school_id': review.school_id,
        'owner_id': str(request.me.pk),
        'updated_at': _tz.now().isoformat(),
    }
    row.value = _json.dumps(rep_map)
    row.save(update_fields=['value'])

    return done({'message': 'Reply submitted successfully and queued for approval.'})


def owner_review_report(request, id):
    """Report an inappropriate review for moderation."""
    import json as _json
    from django.utils import timezone as _tz
    from .models import SiteSetting
    from .notify import notify_admins
    if request.method != 'POST':
        return fail(405, 'Method not allowed')

    schools = _get_owner_schools(request)
    review = Review.objects.filter(pk=id, school__in=schools).first()
    if not review:
        raise ApiError(404, 'Review not found or not owned by your school')

    body = json_body(request)
    reason = (body.get('reason') or '').strip()
    if not reason:
        raise ApiError(400, 'Report reason is required')

    review.status = 'hidden'
    review.save(update_fields=['status'])
    row, _ = SiteSetting.objects.get_or_create(key='review_reports_v1', defaults={'value': '{}'})
    try:
        rep_map = _json.loads(row.value) if row.value else {}
    except Exception:
        rep_map = {}
    if not isinstance(rep_map, dict):
        rep_map = {}
    rep_map[str(review.id)] = {
        'reason': reason,
        'school_id': review.school_id,
        'owner_id': str(request.me.pk),
        'reported_at': _tz.now().isoformat(),
    }
    row.value = _json.dumps(rep_map)
    row.save(update_fields=['value'])
    notify_admins('review.reported', f'Review #{review.id} reported by owner', reason[:200], '/super-admin/reviews')

    return done({'message': 'Report submitted to Super Admin moderation team.'})


def owner_analytics(request):
    """Real database performance and visitor analytics for school owners."""
    if request.method != 'GET':
        return fail(405, 'Method not allowed')

    schools = _get_owner_schools(request)
    if not schools:
        return done({
            'metrics': {
                'profileViews': 0,
                'searchImpressions': 0,
                'parentEnquiries': 0,
                'applications': 0,
                'conversionRate': '0.0%',
            },
            'trends': [],
            'stageBreakdown': {},
        })

    # Real database counts
    from .models import Enquiry, CampusVisit
    from .billing_service import get_school_plan

    leads_qs = Lead.objects.filter(school__in=schools, is_merged=False)
    adm_qs = Admission.objects.filter(school__in=schools)
    enq_qs = Enquiry.objects.filter(school__in=schools)
    reviews_qs = Review.objects.filter(school__in=schools)
    visits_qs = CampusVisit.objects.filter(school__in=schools)

    total_leads = leads_qs.count()
    total_enquiries = enq_qs.count()
    total_applications = adm_qs.count()
    total_visits = visits_qs.count()
    total_reviews = reviews_qs.count()
    avg_rating = round(float(reviews_qs.aggregate(Avg('rating'))['rating__avg'] or 0.0), 1)

    # Stage breakdown
    stages = ['new', 'contacted', 'visit_planned', 'applied', 'admitted', 'lost']
    stage_breakdown = {s: leads_qs.filter(stage=s).count() for s in stages}

    # Source breakdown
    source_breakdown = [
        {'source': row['source'] or 'enquiry', 'count': row['cnt']}
        for row in leads_qs.values('source').annotate(cnt=Count('id')).order_by('-cnt')
    ]

    # Real recorded profile views (sum of real DB view counters across owner's schools)
    total_views = sum(int(getattr(s, 'views_count', 0) or getattr(s, 'views', 0) or 0) for s in schools)
    impressions = sum(int(getattr(s, 'impressions_count', 0) or 0) for s in schools) or total_views

    conversion_rate = '0.0%'
    if total_leads > 0:
        converted = stage_breakdown.get('applied', 0) + stage_breakdown.get('admitted', 0) + total_applications
        rate = (converted / total_leads) * 100
        conversion_rate = f'{min(100.0, max(0.0, rate)):.1f}%'

    # Real 7-Day Trend Breakdown directly from live DB timestamps
    today = timezone.now().date()
    days_map = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    trends = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        day_leads = leads_qs.filter(created_at__date=d).count()
        day_apps = adm_qs.filter(created_at__date=d).count()
        day_visits = visits_qs.filter(created_at__date=d).count()
        trends.append({
            'day': days_map[d.weekday()],
            'date': d.strftime('%d %b'),
            'views': day_leads + day_apps + day_visits,
            'enquiries': day_leads,
            'applications': day_apps,
            'visits': day_visits,
        })

    plan_info = get_school_plan(schools[0])
    payload = {
        'metrics': {
            'profileViews': total_views,
            'searchImpressions': impressions,
            'parentEnquiries': total_leads,
            'directEnquiries': total_enquiries,
            'applications': total_applications,
            'campusVisits': total_visits,
            'reviews': total_reviews,
            'averageRating': avg_rating,
            'conversionRate': conversion_rate,
        },
        'trends': trends,
        'stageBreakdown': stage_breakdown,
        'sourceBreakdown': source_breakdown,
        'plan': plan_info,
        'isFreePlan': not bool(plan_info.get('is_paid', False)),
        'generatedAt': timezone.now().isoformat(),
    }
    resp = done({**payload, 'data': payload})
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp
