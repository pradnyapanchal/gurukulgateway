"""
PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

Mongo -> Postgres mapping rules (so nothing is lost):
  * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
  * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
    so JWT cookies (`sub` = ObjectId) stay valid after the switch.
  * `schoolId` numbers become real foreign keys (column `school_id`).
  * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
  * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
"""
import secrets

from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.db import models, transaction
from django.utils import timezone

from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# Preserve additional MongoDB fields without losing their original structure.
SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School', 'Engineering College', 'Management College', 'College']
GENDERS = ['Co-ed', 'Boys', 'Girls']
SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'published', 'rejected', 'suspended', 'archived', 'hidden']
HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived', 'hidden']  # everything but approved & published
RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
               'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
                   'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
                    'Safety', 'Activities', 'Other']
ROLES = ['parent', 'student', 'school_owner', 'admin']
USER_STATUSES = ['active', 'suspended', 'deleted']


def new_oid() -> str:
    """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
    return secrets.token_hex(12)


def choices(values):
    return [(v, v) for v in values]


class TimestampedModel(models.Model):
    """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        self.updated_at = timezone.now()
        if kwargs.get('update_fields') is not None:
            kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
        super().save(*args, **kwargs)


class Counter(models.Model):
    """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
    key = models.CharField(max_length=40, primary_key=True)
    seq = models.BigIntegerField(default=0)

    class Meta:
        db_table = 'counters'

    @classmethod
    def next(cls, key: str) -> int:
        with transaction.atomic():
            obj, _ = cls.objects.select_for_update().get_or_create(key=key)
            obj.seq += 1
            obj.save(update_fields=['seq'])
            return obj.seq

    @classmethod
    def ensure_at_least(cls, key: str, value: int) -> None:
        with transaction.atomic():
            obj, _ = cls.objects.select_for_update().get_or_create(key=key)
            if obj.seq < value:
                obj.seq = value
                obj.save(update_fields=['seq'])


class User(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
    first_name = models.CharField(max_length=60)
    last_name = models.CharField(max_length=60)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=40, null=True, blank=True)
    class_applying = models.CharField(max_length=40, null=True, blank=True)
    password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
    role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
    status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
    email_verified = models.BooleanField(default=False)
    phone_verified = models.BooleanField(default=False)
    last_login_at = models.DateTimeField(null=True, blank=True)
    owner_status = models.CharField(max_length=30, choices=choices(['pending_verification', 'info_requested', 'approved', 'rejected', 'suspended']), default='approved', db_index=True)
    designation = models.CharField(max_length=120, blank=True, default='')
    designation_other = models.CharField(max_length=120, blank=True, default='')
    institution_name = models.CharField(max_length=200, blank=True, default='')
    affiliation_ref = models.CharField(max_length=100, blank=True, default='')
    parent_email = models.EmailField(null=True, blank=True)
    city = models.CharField(max_length=100, default='', blank=True)
    state = models.CharField(max_length=100, default='', blank=True)
    consent_terms = models.BooleanField(default=True)
    consent_contact = models.BooleanField(default=True)
    consent_email_updates = models.BooleanField(default=False)
    active_child_id = models.CharField(max_length=40, default='', blank=True)
    permissions = models.JSONField(default=list, blank=True)
    staff_role_label = models.CharField(max_length=80, blank=True, default='')

    class Meta:
        db_table = 'users'

    def __str__(self) -> str:
        return f'{self.first_name} {self.last_name} <{self.email}>'


class RefreshSession(models.Model):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
    family_id = models.CharField(max_length=64, db_index=True)
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField(db_index=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    user_agent = models.TextField(null=True, blank=True)
    ip = models.CharField(max_length=64, null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'refresh_sessions'


class SchoolOwner(TimestampedModel):
    """The person / company behind one or more schools (a "vendor"). ADMIN-ONLY data: it is never put in the public API,
    so it can not appear on the listing or profile pages. Not the same as School.owner (that is a website login account)."""
    name = models.CharField('Owner name', max_length=150, db_index=True)
    email = models.EmailField('Email', unique=True)
    phone = models.CharField('Phone number', max_length=40, blank=True, default='')
    designation = models.CharField('Designation', max_length=120, blank=True, default='', help_text='e.g. Director, Chairman, Principal, Trustee')
    vendor_name = models.CharField('Vendor name', max_length=200, blank=True, default='', db_index=True, help_text='Company / trust / society name')
    notes = models.TextField('Private notes', blank=True, default='')

    class Meta:
        db_table = 'school_owners'
        ordering = ['name']
        verbose_name = 'school owner (vendor)'
        verbose_name_plural = 'school owners (vendors)'

    def save(self, *args, **kwargs):
        self.email = (self.email or '').strip().lower()
        super().save(*args, **kwargs)

    def __str__(self) -> str:  # always 3 parts, the admin form's live card splits on " — "
        return f'{self.name} — {self.vendor_name or "no vendor name"} — {self.email}'


class School(TimestampedModel):
    id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
    slug = models.CharField(max_length=250, unique=True)
    name = models.CharField(max_length=300, db_index=True)
    initials = models.CharField(max_length=10, null=True, blank=True)
    city = models.CharField(max_length=150, db_index=True)
    state = models.CharField(max_length=150, db_index=True)
    area = models.CharField(max_length=200, default='', blank=True)
    type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
    boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
    classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
    class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
    gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
    session = models.CharField(max_length=20, default='2027-28')
    description = models.TextField(default='', blank=True)
    hostel = models.BooleanField(default=False)
    rating = models.FloatField(default=0)
    reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
    fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
    fee_max = models.FloatField(default=0)
    fee_label = models.CharField(max_length=60, null=True, blank=True)
    status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
    institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
    verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
    logo = models.TextField(null=True, blank=True)
    pin_recommended = models.BooleanField(default=False)
    branch_name = models.CharField(max_length=200, null=True, blank=True)
    is_main_campus = models.BooleanField(default=True)
    review_note = models.TextField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    verified = models.BooleanField(default=False)
    owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
    vendor = models.ForeignKey('SchoolOwner', null=True, blank=True, on_delete=models.SET_NULL, related_name='schools', db_column='vendor_id',
                               verbose_name='School owner (vendor)', help_text='Admin-only. Never shown on the listing or profile pages.')
    admissions_open = models.BooleanField(default=True)
    international = models.BooleanField(default=False)
    partner = models.BooleanField(default=False)
    categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
    facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
    image = models.TextField(null=True, blank=True)
    source_url = models.TextField(null=True, blank=True)
    views = models.IntegerField(null=True, blank=True)
    parent_rating = models.FloatField(null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    lat = models.FloatField(null=True, blank=True)
    lng = models.FloatField(null=True, blank=True)
    founded = models.IntegerField(null=True, blank=True)
    highlights = ArrayField(models.TextField(), default=list, blank=True)
    gallery = ArrayField(models.TextField(), default=list, blank=True)
    videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
    alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
    results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
    student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
    campus_size = models.CharField(max_length=60, null=True, blank=True)
    boarding_type = models.CharField(max_length=60, null=True, blank=True)
    medium = models.CharField(max_length=100, null=True, blank=True)
    academic_session = models.CharField(max_length=60, null=True, blank=True)
    languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
    application_fee = models.FloatField(null=True, blank=True)
    email = models.CharField(max_length=200, null=True, blank=True)
    website = models.CharField(max_length=300, null=True, blank=True)
    phone = models.CharField(max_length=60, null=True, blank=True)
    awards = ArrayField(models.TextField(), default=list, blank=True)
    rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}
    faqs = models.JSONField(default=list, blank=True, help_text='[{q, a}] shown in the FAQs section above the automatic answers')
    documents_required = ArrayField(models.CharField(max_length=120), default=list, blank=True)
    documents_optional = ArrayField(models.CharField(max_length=120), default=list, blank=True)
    admission_steps = ArrayField(models.TextField(), default=list, blank=True)
    # --- imported / scraped profile fields ---
    locality = models.CharField(max_length=200, default='', blank=True)
    district = models.CharField(max_length=150, default='', blank=True)
    pincode = models.CharField(max_length=12, default='', blank=True)
    social = models.JSONField(default=dict, blank=True, help_text='{facebook, instagram, youtube, x, linkedin}')
    affiliation_no = models.CharField(max_length=60, default='', blank=True)
    school_timing = models.CharField(max_length=100, default='', blank=True)
    student_count = models.IntegerField(null=True, blank=True)
    teacher_count = models.IntegerField(null=True, blank=True)
    about = models.TextField(default='', blank=True, help_text='Long "About us" text shown on the profile')
    fees_note = models.TextField(default='', blank=True, help_text='Note under the Fee Structure table. Leave empty to show the standard "approximate fees" message. {session} is replaced by the selected session.')

    mongo_extra = models.JSONField(default=dict, blank=True)

    has_pending_changes = models.BooleanField(default=False, db_index=True)
    pending_changes = models.JSONField(default=dict, blank=True)
    pending_submitted_at = models.DateTimeField(null=True, blank=True)
    pending_review_note = models.TextField(null=True, blank=True)
    manual_rank = models.IntegerField(null=True, blank=True, db_index=True)


    class Meta:
        db_table = 'schools'
        indexes = [
            models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
            models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
            models.Index(fields=['owner', 'status'], name='school_owner_status_idx'),
            models.Index(fields=['status', 'type', 'state', 'city'], name='school_scope_filter_idx'),
            GinIndex(fields=['boards'], name='school_boards_gin_idx'),
            GinIndex(fields=['class_levels'], name='school_levels_gin_idx'),
            GinIndex(fields=['categories'], name='school_cats_gin_idx'),
            GinIndex(fields=['facilities'], name='school_facs_gin_idx'),
        ]

    def __str__(self) -> str:
        return f'{self.name} ({self.city})'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Never access deferred fields inside __init__; doing so triggers
        # refresh_from_db() -> School.__init__() -> RecursionError.
        deferred = self.get_deferred_fields()
        self._orig = (
            None if 'classes' in deferred else self.classes,
            None if 'fee_min' in deferred else self.fee_min,
            None if 'fee_max' in deferred else self.fee_max,
        )
        self._orig_slug = None if 'slug' in deferred else self.slug


    def clean(self):
        from django.core.exceptions import ValidationError
        from .states import is_city_name, normalize_state
        errors = {}
        if self.state and not normalize_state(self.state):
            errors['state'] = f'"{self.state}" is not a recognised Indian state or union territory (a city does not go here).'
        if self.city and not is_city_name(self.city):
            errors['city'] = f'"{self.city}" is a state name. Put the state in the State field.'
        if self.area and not is_city_name(self.area):
            errors['area'] = f'"{self.area}" is a state name. Put the state in the State field.'
        if errors:
            raise ValidationError(errors)

    def fill_derived(self) -> None:
        """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
        from .states import clean_text, normalize_state
        if self.state:  # one spelling per state: "maharashtra " / "Gujarat | 57 km from X" -> canonical name
            self.state = normalize_state(self.state) or clean_text(self.state)
        if self.city:
            self.city = clean_text(self.city) or self.city  # "Mumbai | 32.01 km from Panvel" -> "Mumbai"
        if self.area:
            self.area = clean_text(self.area)
        if not self.slug:
            self.slug = slug_for(self.name, self.area, self.city, self.state)
        if not self.initials:
            self.initials = initials_for(self.name)
        if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
            self.class_levels = class_levels_for(self.classes)
        if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
            self.fee_label = fee_label_for(self.fee_min, self.fee_max)
        if self.fee_max < self.fee_min:
            self.fee_max = self.fee_min

    def save(self, *args, **kwargs):
        if self._state.adding and self.id is None:
            self.id = Counter.next('school')
        old_slug = None if self._state.adding else getattr(self, '_orig_slug', None)
        self.fill_derived()
        super().save(*args, **kwargs)
        self._orig = (self.classes, self.fee_min, self.fee_max)
        if old_slug and self.slug and old_slug != self.slug:  # keep the old public URL alive with a permanent redirect
            SlugRedirect.objects.filter(old_slug=self.slug).delete()  # never redirect away from a live URL (no loops)
            SlugRedirect.objects.update_or_create(old_slug=old_slug, defaults={'school_id': self.pk})
        self._orig_slug = self.slug  # always remember the saved slug (also for objects created in this same process)

class Review(TimestampedModel):
    id = models.IntegerField(primary_key=True)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    author = models.CharField(max_length=120)
    role = models.CharField(max_length=40, default='Parent', blank=True)
    rating = models.FloatField()
    title = models.CharField(max_length=200, null=True, blank=True)
    text = models.TextField(default='', blank=True)
    ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
    verified = models.BooleanField(default=False)
    helpful = models.IntegerField(default=0)
    reviewed_on = models.DateTimeField(default=timezone.now)
    source = models.CharField(max_length=80, null=True, blank=True)
    status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

    class Meta:
        db_table = 'reviews'
        indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

    def save(self, *args, **kwargs):
        if self._state.adding and self.id is None:
            nxt = Counter.next('review')
            if Review.objects.filter(pk=nxt).exists():
                from django.db.models import Max
                mx = Review.objects.aggregate(m=Max('id')).get('m') or 0
                nxt = max(nxt, int(mx)) + 1
                Counter.objects.update_or_create(key='review', defaults={'seq': nxt})
            self.id = nxt
        super().save(*args, **kwargs)


class Facility(TimestampedModel):
    id = models.IntegerField(primary_key=True)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
    name = models.CharField(max_length=120)
    description = models.TextField(default='', blank=True)
    available = models.BooleanField(default=True)  # false = shown as "No Gym"
    icon = models.TextField(null=True, blank=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = 'facilities'
        verbose_name_plural = 'facilities'
        constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

    def save(self, *args, **kwargs):
        if self._state.adding and self.id is None:
            self.id = Counter.next('facility')
        super().save(*args, **kwargs)


class Photo(TimestampedModel):
    id = models.IntegerField(primary_key=True)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    url = models.TextField()
    caption = models.CharField(max_length=200, default='', blank=True)
    category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
    owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
    role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
    status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='pending', db_index=True)
    sha256 = models.CharField(max_length=64, null=True, blank=True, db_index=True)
    reject_reason_code = models.CharField(max_length=50, null=True, blank=True)
    reviewed_by = models.ForeignKey('User', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
    review_note = models.TextField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
    is_cover = models.BooleanField(default=False)
    sort_order = models.IntegerField(default=0)
    original_url = models.TextField(null=True, blank=True)
    original_file_id = models.CharField(max_length=100, null=True, blank=True)
    is_watermarked = models.BooleanField(default=False, db_index=True)
    watermark_settings = models.JSONField(null=True, blank=True)

    class Meta:
        db_table = 'photos'
        constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

    def save(self, *args, **kwargs):
        if self._state.adding and self.id is None:
            self.id = Counter.next('photo')
        super().save(*args, **kwargs)


REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


class Institution(TimestampedModel):
    """The brand / trust an owner manages. One per owner."""
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
    name = models.CharField(max_length=200)
    trust_name = models.CharField(max_length=200, null=True, blank=True)
    website = models.CharField(max_length=200, null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    founded_year = models.IntegerField(null=True, blank=True)

    class Meta:
        db_table = 'institutions'

    def __str__(self) -> str:
        return self.name


class SchoolRegistration(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school_name = models.CharField(max_length=160)
    school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
    school_email = models.CharField(max_length=254)
    school_phone = models.CharField(max_length=40)
    website = models.CharField(max_length=300, null=True, blank=True)
    owner_name = models.CharField(max_length=120)
    owner_email = models.CharField(max_length=254, null=True, blank=True)
    owner_phone = models.CharField(max_length=40, null=True, blank=True)
    email_verified = models.BooleanField(default=False)
    phone_verified = models.BooleanField(default=False)
    consent_at = models.DateTimeField(null=True, blank=True)
    signup_ip = models.CharField(max_length=64, null=True, blank=True)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
    state = models.CharField(max_length=100)
    district = models.CharField(max_length=120, default='', blank=True)
    city = models.CharField(max_length=100)
    locality = models.CharField(max_length=150, default='', blank=True)
    address = models.TextField()
    pincode = models.CharField(max_length=16, default='', blank=True)
    status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
    verified = models.BooleanField(default=False)
    review_note = models.TextField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
    designation = models.CharField(max_length=120, blank=True, default='')
    designation_other = models.CharField(max_length=120, blank=True, default='')
    school_type_other = models.CharField(max_length=100, blank=True, default='')
    institution_name = models.CharField(max_length=200, blank=True, default='')
    affiliation_ref = models.CharField(max_length=100, blank=True, default='')
    verification_documents = models.JSONField(default=list, blank=True)
    verification_notes = models.TextField(blank=True, default='')
    is_claim = models.BooleanField(default=False)
    claimed_school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='claimed_school_id')
    reviewed_at = models.DateTimeField(null=True, blank=True)
    school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

    class Meta:
        db_table = 'school_registrations'

    def __str__(self) -> str:
        return f'{self.school_name} ({self.status})'


class Notification(models.Model):
    """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
    type = models.CharField(max_length=60)
    title = models.TextField()
    body = models.TextField(default='', blank=True)
    link = models.TextField(null=True, blank=True)
    dedup_key = models.CharField(max_length=160, default='', blank=True, db_index=True)
    meta = models.JSONField(default=dict, blank=True)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'notifications'
        indexes = [
            models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx'),
            models.Index(fields=['user', 'dedup_key'], name='notif_user_dedup_idx'),
        ]


class Captcha(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    cid = models.CharField(max_length=64, unique=True)
    answer_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField(db_index=True)
    used_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'captchas'


class SignupVerification(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
    target = models.CharField(max_length=254, db_index=True)
    code_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField()
    attempts = models.IntegerField(default=0)
    verified_at = models.DateTimeField(null=True, blank=True)
    consumed_at = models.DateTimeField(null=True, blank=True)
    ip = models.CharField(max_length=64, null=True, blank=True)

    class Meta:
        db_table = 'signup_verifications'


class AuditLog(models.Model):
    """Who did what to which record."""
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
    action = models.CharField(max_length=80, db_index=True)
    target_type = models.CharField(max_length=60)
    target_id = models.CharField(max_length=60)
    meta = models.JSONField(null=True, blank=True)
    ip = models.CharField(max_length=64, null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'audit_logs'


class Enquiry(TimestampedModel):
    """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
    ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    parent_name = models.CharField(max_length=120)
    email = models.CharField(max_length=254, null=True, blank=True)
    phone = models.CharField(max_length=40)
    class_applying = models.CharField(max_length=40, null=True, blank=True)
    message = models.TextField(default='', blank=True)
    status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='enquiries', db_column='user_id')
    response_note = models.TextField(default='', blank=True)
    follow_up_message = models.TextField(default='', blank=True)
    visit_requested_date = models.DateField(null=True, blank=True)
    visit_status = models.CharField(max_length=20, default='', blank=True)

    class Meta:
        db_table = 'enquiries'
        verbose_name_plural = 'enquiries'

    def __str__(self) -> str:
        return f'{self.parent_name} -> {self.school_id}'


class Admission(TimestampedModel):
    """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
    ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
    student_name = models.CharField(max_length=100)
    dob = models.DateField()
    gender = models.CharField(max_length=10)
    class_applying = models.CharField(max_length=40)
    session = models.CharField(max_length=20, default='', blank=True)
    previous_school = models.CharField(max_length=160, default='', blank=True)
    guardian_name = models.CharField(max_length=100)
    relation = models.CharField(max_length=20)
    phone = models.CharField(max_length=20)
    email = models.CharField(max_length=254)
    address = models.TextField()
    message = models.TextField(default='', blank=True)
    status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
    review_note = models.TextField(default='', blank=True)
    # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
    reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
    slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
    fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
    payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    batch_id = models.CharField(max_length=40, blank=True, default='', db_index=True)
    child = models.ForeignKey('ChildProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='admissions', db_column='child_id')
    offer_status = models.CharField(max_length=30, default='', blank=True, db_index=True)
    offer_note = models.TextField(default='', blank=True)
    offer_fee_info = models.TextField(default='', blank=True)
    offer_accept_by = models.DateTimeField(null=True, blank=True)
    offer_joining_date = models.DateField(null=True, blank=True)
    offer_time_extended = models.BooleanField(default=False)
    test_slot = models.DateTimeField(null=True, blank=True)
    test_status = models.CharField(max_length=30, default='', blank=True)
    test_instructions = models.TextField(default='', blank=True)

    DEFAULT_FEE = 500  # used when the school has not set an application fee

    class Meta:
        db_table = 'admissions'
        indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

    def save(self, *args, **kwargs):
        if not self.reference or not self.slug:
            for _ in range(20):
                token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
                ref = f'GG-{timezone.now().year}-{token}'
                if not Admission.objects.filter(reference=ref).exists():
                    break
            self.reference = self.reference or ref
            if not self.slug:
                base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
                self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


class Payment(TimestampedModel):
    """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
    amount = models.IntegerField()
    method = models.CharField(max_length=20)
    status = models.CharField(max_length=10, default='success')
    transaction_id = models.CharField(max_length=30, unique=True)
    receipt_no = models.CharField(max_length=30, unique=True)
    paid_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'admission_payments'

    def __str__(self) -> str:
        return f'{self.receipt_no} ₹{self.amount} ({self.status})'


class AdmissionFile(TimestampedModel):
    """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
    KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
    kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
    file_name = models.CharField(max_length=120)
    content_type = models.CharField(max_length=60)
    size = models.IntegerField()
    data = models.BinaryField(editable=False)

    class Meta:
        db_table = 'admission_files'

    def __str__(self) -> str:
        return f'{self.kind}: {self.file_name}'


class StoredImage(TimestampedModel):
    """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
    and served at /api/media/<id>."""
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    file_name = models.CharField(max_length=120)
    content_type = models.CharField(max_length=40)
    size = models.IntegerField()
    folder = models.CharField(max_length=200, default='', blank=True)
    data = models.BinaryField(editable=False)

    class Meta:
        db_table = 'stored_images'

    def __str__(self) -> str:
        return self.file_name


# ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
class HomeSection(TimestampedModel):
    """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
    id = models.AutoField(primary_key=True)
    key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
    title = models.CharField(max_length=120)
    is_active = models.BooleanField(default=True)
    start_at = models.DateTimeField(null=True, blank=True)
    end_at = models.DateTimeField(null=True, blank=True)
    sort_order = models.IntegerField(default=0, help_text='Lower number = higher on the home page')

    class Meta:
        db_table = 'home_sections_admin'
        ordering = ['sort_order', 'key']

    def __str__(self) -> str:
        return self.title

    def is_live(self, now=None) -> bool:
        now = now or timezone.now()
        return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


class HomeSectionItem(models.Model):
    id = models.AutoField(primary_key=True)
    section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = 'home_section_items'
        ordering = ['sort_order', 'id']
        constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


class SiteSetting(models.Model):
    """Limits, feature flags and the maintenance banner (key/value)."""
    key = models.CharField(max_length=60, primary_key=True)
    value = models.TextField(blank=True, default='')
    note = models.CharField(max_length=200, blank=True, default='')
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)

    class Meta:
        db_table = 'site_settings'

    def __str__(self) -> str:
        return self.key


from django.db.models.signals import post_delete  # noqa: E402
from django.dispatch import receiver  # noqa: E402


@receiver(post_delete, sender=Photo)
def photo_deleted(sender, instance, **kwargs):
    """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
    school = School.objects.filter(pk=instance.school_id).first()
    if school:
        changed = False
        if school.image == instance.url:
            school.image, changed = None, True
        if school.logo == instance.url:
            school.logo, changed = None, True
        if instance.url in (school.gallery or []):
            school.gallery, changed = [u for u in school.gallery if u != instance.url], True
        if changed:
            school.save()
    if instance.file_id and instance.file_id.startswith('db:'):
        StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


class ClassFee(models.Model):
    """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
    (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
    session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
    class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
    apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
    admissions_open = models.BooleanField(default=True)
    annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
    monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
    min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
    age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
    one_time_fee = models.FloatField(default=0, blank=True, help_text='Admission / one-time charges in rupees. 0 = none.')
    first_year_total = models.FloatField(default=0, blank=True, help_text='Total payable in the first year. 0 = not shown.')
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = 'school_class_fees'
        ordering = ['session', 'sort_order', 'id']

    def __str__(self) -> str:
        return f'{self.class_name} ({self.session})'











class SchoolResource(models.Model):
    """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
    title = models.CharField(max_length=150)
    description = models.CharField(max_length=200, blank=True, default='')
    url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = 'school_resources'
        ordering = ['sort_order', 'id']


class SchoolResult(models.Model):
    """School Results block (board exam performance)."""
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
    year = models.PositiveSmallIntegerField(default=2025)
    board = models.CharField(max_length=40, default='CBSE')
    level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
    pass_percent = models.FloatField(default=0)
    distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
    top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

    class Meta:
        db_table = 'school_results'
        ordering = ['-year', 'level', 'id']


class SchoolVideo(models.Model):
    """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
    title = models.CharField(max_length=150, help_text='e.g. Campus tour')
    youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = 'school_videos'
        ordering = ['sort_order', 'id']

    def save(self, *args, **kwargs):
        import re
        m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
        if m_:
            self.youtube_id = m_.group(1)
        super().save(*args, **kwargs)


class ImportBatch(models.Model):
    """One bulk import (history + undo). `created_ids` are deleted on undo; `updated` holds the old values of filled fields."""
    id = models.AutoField(primary_key=True)
    created_at = models.DateTimeField(default=timezone.now)
    by = models.CharField(max_length=150, blank=True, default='')
    filename = models.CharField(max_length=300, blank=True, default='')
    status_used = models.CharField(max_length=20, default='pending')
    created = models.IntegerField(default=0)
    updated_count = models.IntegerField(default=0)
    skipped = models.IntegerField(default=0)
    created_ids = ArrayField(models.IntegerField(), default=list, blank=True)
    updated = models.JSONField(default=dict, blank=True)       # {"school_id": {"fields": {name: old}, "kinds": ["class_fees", ...]}}
    skipped_rows = models.JSONField(default=list, blank=True)  # [[row, name, reason]]
    undone_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'import_batches'
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'Import #{self.pk} ({self.created_at:%d %b %Y %H:%M})'



# ----------------------------------------------------------------------------- Dynamic SEO metadata
class SeoTemplate(models.Model):
    """Reusable title / meta-description template, e.g. "{school_name} in {city}, {state} | GurukulGateway"."""
    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=120)
    page_type = models.CharField(max_length=30, default='school_profile', choices=[('school_profile', 'School profile page')])
    title_template = models.TextField()
    description_template = models.TextField()
    scope = models.JSONField(default=dict, blank=True, help_text='Which schools it applies to: any of state, city, type, board. Empty = every school.')
    priority = models.IntegerField(default=0, help_text='Higher wins when several scoped templates match')
    is_default = models.BooleanField(default=False, help_text='The template used for every school no other template matches')
    active = models.BooleanField(default=True)
    created_by = models.CharField(max_length=150, blank=True, default='')
    updated_by = models.CharField(max_length=150, blank=True, default='')
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'seo_templates'
        ordering = ['-is_default', '-priority', 'name']

    def __str__(self) -> str:
        return self.name


class SeoSetting(models.Model):
    """Per-school SEO choices. Kept apart from the School row so profile data is never touched."""
    school = models.OneToOneField(School, on_delete=models.CASCADE, related_name='seo', db_column='school_id')
    title_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='title_template_id')
    description_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='description_template_id')
    noindex = models.BooleanField(default=False, help_text='Hide this school page from Google (robots noindex) and from the sitemap')
    canonical_override = models.CharField(max_length=500, blank=True, default='')
    og_image_override = models.CharField(max_length=500, blank=True, default='')
    title_override_enabled = models.BooleanField(default=False)
    title_override = models.CharField(max_length=300, blank=True, default='')
    description_override_enabled = models.BooleanField(default=False)
    description_override = models.TextField(blank=True, default='')
    updated_by = models.CharField(max_length=150, blank=True, default='')
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'seo_settings'

    def __str__(self) -> str:
        return f'SEO for {self.school_id}'


class SeoVersion(models.Model):
    """History: the values before and after every change, who did it and when. One batch_id per bulk operation."""
    id = models.AutoField(primary_key=True)
    kind = models.CharField(max_length=10, choices=[('school', 'school'), ('template', 'template')])
    school = models.ForeignKey(School, null=True, blank=True, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='template_id')
    batch_id = models.CharField(max_length=36, db_index=True)
    action = models.CharField(max_length=40)
    old_values = models.JSONField(default=dict, blank=True)
    new_values = models.JSONField(default=dict, blank=True)
    meta = models.JSONField(default=dict, blank=True)
    actor = models.CharField(max_length=150, blank=True, default='')
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'seo_versions'
        ordering = ['-created_at', '-id']
        indexes = [models.Index(fields=['school', '-created_at'], name='seo_ver_school_idx')]

    def __str__(self) -> str:
        return f'{self.kind} {self.action} #{self.pk}'


class SlugRedirect(models.Model):
    """Old public URL of a school whose slug was changed: /schools/<old_slug> redirects (301) to the school's current URL."""
    old_slug = models.CharField(max_length=250, unique=True)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'slug_redirects'

    def __str__(self) -> str:
        return f'{self.old_slug} -> {self.school_id}'


class ChildProfile(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    parent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='children', db_column='parent_id')
    name = models.CharField(max_length=100)
    dob = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, default='any')
    class_applying = models.CharField(max_length=40)
    board = models.CharField(max_length=40, default='', blank=True)
    type_preference = models.CharField(max_length=40, default='boarding', blank=True)
    budget = models.CharField(max_length=60, default='', blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'child_profiles'

    def __str__(self) -> str:
        return f'{self.name} ({self.class_applying})'


class BasketItem(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='basket_items', db_column='user_id')
    child = models.ForeignKey(ChildProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='basket_items', db_column='child_id')
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')

    class Meta:
        db_table = 'basket_items'
        unique_together = [('user', 'child', 'school')]


class SavedSchool(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='saved_schools', db_column='user_id')
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    shortlist_name = models.CharField(max_length=100, default='Default', blank=True)
    notes = models.TextField(default='', blank=True)
    alert_fee = models.BooleanField(default=True)
    alert_admission = models.BooleanField(default=True)

    class Meta:
        db_table = 'saved_schools'
        unique_together = [('user', 'school')]


class CampusVisit(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='campus_visits', db_column='user_id')
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
    student_name = models.CharField(max_length=100)
    visit_date = models.DateField()
    visit_time = models.CharField(max_length=40, default='10:00 AM')
    status = models.CharField(max_length=20, default='requested', db_index=True)
    notes = models.TextField(default='', blank=True)
    reschedule_reason = models.TextField(default='', blank=True)

    class Meta:
        db_table = 'campus_visits'


class CounsellingRequest(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='counselling_requests', db_column='user_id')
    student_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=40)
    class_applying = models.CharField(max_length=40)
    preferred_location = models.CharField(max_length=100, default='', blank=True)
    budget = models.CharField(max_length=60, default='', blank=True)
    status = models.CharField(max_length=20, default='requested', db_index=True)
    counsellor_name = models.CharField(max_length=100, default='', blank=True)
    session_time = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(default='', blank=True)
    recommended_school_ids = models.JSONField(default=list, blank=True)

    class Meta:
        db_table = 'counselling_requests'


# =============================================================================
# Leads System (Chunks 49–51)
# =============================================================================

LEAD_SOURCES = ['enquiry', 'application', 'visit', 'callback', 'counselling', 'manual']
LEAD_STAGES = ['new', 'contacted', 'visit_planned', 'applied', 'admitted', 'lost']

STAGE_PARENT_LABELS = {
    'new': 'Enquiry sent',
    'contacted': 'School has replied',
    'visit_planned': 'Visit scheduled',
    'applied': 'Application received',
    'admitted': 'Offer received',
    'lost': 'Closed',
}


class Lead(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='leads', db_column='school_id')
    source = models.CharField(max_length=30, default='enquiry', db_index=True)
    parent_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=40, default='', blank=True)
    email = models.CharField(max_length=120, db_index=True)
    child_name = models.CharField(max_length=120, default='', blank=True)
    class_applying = models.CharField(max_length=60, default='', blank=True)
    session = models.CharField(max_length=40, default='2027-28', blank=True)
    message = models.TextField(default='', blank=True)
    stage = models.CharField(max_length=40, default='new', db_index=True)
    lost_reason = models.TextField(default='', blank=True)
    assigned_to = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='assigned_leads', db_column='assigned_to_id')
    follow_up_date = models.DateField(null=True, blank=True, db_index=True)
    first_response_time = models.IntegerField(null=True, blank=True)  # seconds
    first_responded_at = models.DateTimeField(null=True, blank=True)
    last_activity_at = models.DateTimeField(default=timezone.now, db_index=True)
    linked_enquiry = models.ForeignKey('Enquiry', null=True, blank=True, on_delete=models.SET_NULL, related_name='leads')
    linked_admission = models.ForeignKey('Admission', null=True, blank=True, on_delete=models.SET_NULL, related_name='leads')
    linked_user = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='leads')
    merged_into = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, related_name='merged_leads')
    is_merged = models.BooleanField(default=False, db_index=True)
    billing_type = models.CharField(max_length=24, default='subscription', db_index=True)
    priority = models.CharField(max_length=20, default='warm', db_index=True)
    is_profile_counselling = models.BooleanField(default=False, db_index=True)
    lead_price_inr = models.IntegerField(default=0)
    commission_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    commission_amount_inr = models.IntegerField(default=0)
    commission_status = models.CharField(max_length=24, default='none', db_index=True)
    commission_reversal_reason = models.TextField(blank=True, default='')
    admission_proof = models.CharField(max_length=500, blank=True, default='')
    referrer_name = models.CharField(max_length=120, blank=True, default='')
    referral_reward = models.CharField(max_length=120, blank=True, default='')
    deleted_at = models.DateTimeField(null=True, blank=True, db_index=True)
    deleted_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='deleted_leads')

    class Meta:
        db_table = 'leads'
        indexes = [
            models.Index(fields=['school', 'stage']),
            models.Index(fields=['school', 'email']),
            models.Index(fields=['follow_up_date']),
        ]

    @property
    def student_name(self):
        return self.child_name

    @student_name.setter
    def student_name(self, value):
        self.child_name = value



class LeadEvent(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name='events', db_column='lead_id')
    event_type = models.CharField(max_length=40, db_index=True)  # created, stage_change, note, follow_up, assignment, reply, merge
    author_name = models.CharField(max_length=120, default='System')
    author_user = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='lead_events')
    payload = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'lead_events'
        ordering = ['created_at']


class LeadTemplate(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, null=True, blank=True, on_delete=models.CASCADE, related_name='lead_templates', db_column='school_id')
    name = models.CharField(max_length=120)
    body = models.TextField()
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='lead_templates')

    class Meta:
        db_table = 'lead_templates'


class LeadStageConfig(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    stage_key = models.CharField(max_length=40, unique=True)
    display_name = models.CharField(max_length=60)
    parent_label = models.CharField(max_length=60)
    order = models.IntegerField(default=0)

    class Meta:
        db_table = 'lead_stage_configs'
        ordering = ['order']


class SchoolPlan(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    code = models.CharField(max_length=40, unique=True, db_index=True)
    name = models.CharField(max_length=120)
    price = models.IntegerField(default=0)
    currency = models.CharField(max_length=10, default='INR')
    duration_days = models.IntegerField(default=365)
    description = models.TextField(blank=True, default='')
    features = models.JSONField(default=dict, blank=True)
    limits = models.JSONField(default=dict, blank=True)
    visible_fields = models.JSONField(default=list, blank=True)
    active = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = 'school_plans'
        ordering = ['sort_order', 'price']

    def __str__(self) -> str:
        return f'{self.name} ({self.code}) - ₹{self.price}'


class SchoolSubscription(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='subscriptions', db_column='school_id')
    plan = models.ForeignKey(SchoolPlan, on_delete=models.PROTECT, related_name='subscriptions', db_column='plan_id')
    status = models.CharField(max_length=20, default='active', db_index=True)  # active, trial, expiring_soon, expired, cancelled, paused
    start_date = models.DateTimeField(default=timezone.now)
    end_date = models.DateTimeField(null=True, blank=True)
    auto_renew = models.BooleanField(default=False)
    is_trial = models.BooleanField(default=False)
    custom_max_leads = models.IntegerField(null=True, blank=True)
    leads_used = models.IntegerField(default=0)
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='created_by_id')

    class Meta:
        db_table = 'school_subscriptions'
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.school.name} - {self.plan.name} ({self.status})'


class SchoolSubscriptionHistory(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='subscription_histories', db_column='school_id')
    subscription = models.ForeignKey(SchoolSubscription, null=True, blank=True, on_delete=models.SET_NULL, db_column='subscription_id')
    old_plan_name = models.CharField(max_length=120, blank=True, default='')
    new_plan_name = models.CharField(max_length=120)
    old_end = models.DateTimeField(null=True, blank=True)
    new_end = models.DateTimeField(null=True, blank=True)
    reason = models.TextField(blank=True, default='')
    action = models.CharField(max_length=40, default='change_plan')
    changed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='changed_by_id')

    class Meta:
        db_table = 'school_subscription_histories'
        ordering = ['-created_at']


class PlanAlertLog(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='plan_alerts', db_column='school_id')
    subscription = models.ForeignKey(SchoolSubscription, null=True, blank=True, on_delete=models.CASCADE, related_name='plan_alerts', db_column='subscription_id')
    alert_key = models.CharField(max_length=64, db_index=True)

    class Meta:
        db_table = 'plan_alert_logs'
        constraints = [
            models.UniqueConstraint(fields=['school', 'subscription', 'alert_key'], name='uniq_gg_school_sub_alert_key'),
        ]


class BroadcastSettings(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    batch_size = models.PositiveIntegerField(default=15)
    batch_delay_minutes = models.PositiveIntegerField(default=5)
    daily_limit = models.PositiveIntegerField(default=300)
    max_retries = models.PositiveIntegerField(default=3)

    class Meta:
        db_table = 'broadcast_settings'


class BroadcastCampaign(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    title = models.CharField(max_length=180)
    subject = models.CharField(max_length=255)
    body_html = models.TextField()
    body_text = models.TextField(blank=True, default='')
    status = models.CharField(max_length=24, default='draft', db_index=True)
    batch_size = models.PositiveIntegerField(default=15)
    batch_delay_minutes = models.PositiveIntegerField(default=5)
    total_recipients = models.PositiveIntegerField(default=0)
    sent_count = models.PositiveIntegerField(default=0)
    failed_count = models.PositiveIntegerField(default=0)
    next_batch_at = models.DateTimeField(null=True, blank=True, db_index=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+')

    class Meta:
        db_table = 'broadcast_campaigns'
        ordering = ['-created_at']


class BroadcastRecipient(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    campaign = models.ForeignKey(BroadcastCampaign, on_delete=models.CASCADE, related_name='recipients')
    email = models.EmailField(db_index=True)
    name = models.CharField(max_length=150, blank=True, default='')
    status = models.CharField(max_length=24, default='pending', db_index=True)
    attempts = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True, default='')
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'broadcast_recipients'
        constraints = [
            models.UniqueConstraint(fields=['campaign', 'email'], name='uniq_gg_campaign_email'),
        ]


class SchoolPaymentRecord(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, null=True, blank=True, related_name='payment_records', db_column='school_id')
    subscription = models.ForeignKey(SchoolSubscription, null=True, blank=True, on_delete=models.SET_NULL, related_name='payments', db_column='subscription_id')
    plan = models.ForeignKey(SchoolPlan, null=True, blank=True, on_delete=models.SET_NULL, db_column='plan_id')
    amount = models.IntegerField()
    currency = models.CharField(max_length=10, default='INR')
    method = models.CharField(max_length=40, default='bank_transfer')
    gateway_provider = models.CharField(max_length=32, blank=True, default='', db_index=True)
    gateway_order_id = models.CharField(max_length=120, blank=True, default='', db_index=True)
    reference = models.CharField(max_length=100, unique=True, db_index=True)
    utr_number = models.CharField(max_length=64, blank=True, default='')
    purpose = models.CharField(max_length=64, default='subscription', db_index=True)
    payer_name = models.CharField(max_length=160, blank=True, default='')
    payer_email = models.CharField(max_length=160, blank=True, default='')
    payer_phone = models.CharField(max_length=40, blank=True, default='')
    is_sandbox = models.BooleanField(default=True, db_index=True)
    metadata = models.JSONField(default=dict, blank=True)
    proof_file = models.TextField(blank=True, default='')
    status = models.CharField(max_length=20, default='success', db_index=True)
    paid_at = models.DateTimeField(default=timezone.now)
    recorded_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='recorded_by_id')
    notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'school_payment_records'
        ordering = ['-paid_at']

    def __str__(self) -> str:
        label = self.school.name if self.school else (self.payer_name or 'Direct Payer')
        return f'{label} - ₹{self.amount} ({self.reference})'


class SchoolInvoiceRecord(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    invoice_number = models.CharField(max_length=50, unique=True, db_index=True)
    payment = models.ForeignKey(SchoolPaymentRecord, null=True, blank=True, on_delete=models.SET_NULL, related_name='invoices', db_column='payment_id')
    school = models.ForeignKey(School, on_delete=models.CASCADE, null=True, blank=True, related_name='invoices', db_column='school_id')
    billing_name = models.CharField(max_length=200)
    billing_address = models.TextField()
    gstin = models.CharField(max_length=30, blank=True, default='')
    billing_email = models.CharField(max_length=150, blank=True, default='')
    contact_person = models.CharField(max_length=150, blank=True, default='')
    plan_name = models.CharField(max_length=120)
    period = models.CharField(max_length=100, blank=True, default='')
    subtotal = models.IntegerField()
    tax_rate = models.FloatField(default=18.0)
    tax_amount = models.IntegerField(default=0)
    total_amount = models.IntegerField()
    tax_split = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, default='paid')
    issued_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'school_invoice_records'
        ordering = ['-issued_at']

    def __str__(self) -> str:
        return f'{self.invoice_number}: {self.billing_name} (₹{self.total_amount})'


class SchoolRefundRecord(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    payment = models.ForeignKey(SchoolPaymentRecord, on_delete=models.CASCADE, related_name='refunds', db_column='payment_id')
    amount = models.IntegerField()
    reason = models.TextField()
    status = models.CharField(max_length=20, default='processed')
    processed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='processed_by_id')
    processed_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'school_refund_records'
        ordering = ['-processed_at']


class SchoolPlanSetting(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    key = models.CharField(max_length=100, unique=True, db_index=True)
    value = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'school_plan_settings'


class BdmLead(TimestampedModel):
    BDM_STAGES = [
        'fresh_client', 'not_responding', 'proposal_sent',
        'positive_call', 'hot_call', 'converted', 'with_client',
    ]
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school_name = models.CharField(max_length=200)
    school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), default='Boarding School', db_index=True)
    contact_name = models.CharField(max_length=120, blank=True, default='')
    phone = models.CharField(max_length=50, blank=True, default='')
    email = models.EmailField(blank=True, default='')
    city = models.CharField(max_length=100, blank=True, default='')
    state = models.CharField(max_length=100, blank=True, default='')
    stage = models.CharField(max_length=30, choices=choices(BDM_STAGES), default='fresh_client', db_index=True)
    assigned_to = models.CharField(max_length=120, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    next_followup_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = 'bdm_leads'
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'BDM: {self.school_name} ({self.school_type})'


class EmailTemplate(TimestampedModel):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('draft', 'Draft'),
        ('archived', 'Archived'),
    ]
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    key = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=48, default='Custom')
    send_to = models.CharField(max_length=48, default='Anyone')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='active', db_index=True)
    subject = models.CharField(max_length=255)
    body_html = models.TextField(blank=True, default='')
    body_text = models.TextField(blank=True, default='')
    width = models.CharField(max_length=16, default='600px')
    version = models.PositiveIntegerField(default=1)
    versions = models.JSONField(default=list, blank=True)
    locked = models.BooleanField(default=False)
    allowed_roles = models.JSONField(default=list, blank=True)
    updated_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='updated_by_id')

    class Meta:
        db_table = 'email_templates'
        ordering = ['created_at']


class EmailSendLog(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    template_key = models.CharField(max_length=80, blank=True, default='', db_index=True)
    template_name = models.CharField(max_length=120, blank=True, default='')
    to_email = models.CharField(max_length=255, db_index=True)
    subject = models.CharField(max_length=255)
    status = models.CharField(max_length=24, default='sent', db_index=True)
    provider = models.CharField(max_length=32, default='mail')
    error = models.TextField(blank=True, default='')
    is_test = models.BooleanField(default=False)
    context_preview = models.JSONField(default=dict, blank=True)
    sent_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='sent_by_id')

    class Meta:
        db_table = 'email_send_logs'
        ordering = ['-created_at']


class CategoryContact(TimestampedModel):
    CATEGORY_CHOICES = [
        ('boarding', 'Boarding School'),
        ('day', 'Day School'),
        ('play', 'Play School'),
    ]
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    category = models.CharField(max_length=40, choices=CATEGORY_CHOICES, db_index=True)
    state = models.CharField(max_length=120, blank=True, default='', db_index=True)
    city = models.CharField(max_length=120, blank=True, default='', db_index=True)
    label = models.CharField(max_length=80, default='Admissions Helpline')
    phone = models.CharField(max_length=40, blank=True, default='')
    is_active = models.BooleanField(default=True, db_index=True)
    is_visible = models.BooleanField(default=True, db_index=True)
    show_phone = models.BooleanField(default=True)
    show_on_listing = models.BooleanField(default=True)
    show_on_mobile_sticky = models.BooleanField(default=True)
    show_on_detail = models.BooleanField(default=True)
    visible_from = models.DateTimeField(null=True, blank=True)
    visible_until = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'category_contacts'
        ordering = ['category', '-is_active', '-created_at']


class ChangeSnapshot(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    entity_type = models.CharField(max_length=64, db_index=True)
    entity_id = models.CharField(max_length=128, db_index=True)
    entity_label = models.CharField(max_length=255, blank=True, default='')
    action = models.CharField(max_length=32, default='update', db_index=True)
    before_data = models.JSONField(default=dict, blank=True, null=True)
    after_data = models.JSONField(default=dict, blank=True, null=True)
    actor_email = models.CharField(max_length=200, blank=True, default='Super Admin')
    reverted = models.BooleanField(default=False, db_index=True)
    reverted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'change_snapshots'
        ordering = ['-created_at']


class PaymentGatewayConfig(TimestampedModel):
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='payment_gateways', db_column='owner_id')
    gateway = models.CharField(max_length=32, default='razorpay', db_index=True)
    display_name = models.CharField(max_length=120, default='Razorpay Live')
    is_active = models.BooleanField(default=False, db_index=True)
    is_default = models.BooleanField(default=False, db_index=True)
    is_sandbox = models.BooleanField(default=True)
    key_id = models.CharField(max_length=255, blank=True, default='')
    key_secret = models.CharField(max_length=255, blank=True, default='')
    salt = models.CharField(max_length=255, blank=True, default='')
    webhook_secret = models.CharField(max_length=255, blank=True, default='')
    upi_id = models.CharField(max_length=120, blank=True, default='')
    beneficiary_name = models.CharField(max_length=160, blank=True, default='')
    supported_methods = models.JSONField(default=list, blank=True)
    validation_status = models.CharField(max_length=32, default='unverified')
    last_error = models.TextField(blank=True, default='')
    last_validated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'payment_gateway_configs'
        ordering = ['-is_default', '-is_active', '-updated_at']


FIELD_APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'revision_requested']


class SchoolFieldApproval(TimestampedModel):
    """Individual field-level change approval record with permanent audit history."""
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='field_approvals', db_column='school_id')
    owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='submitted_field_approvals', db_column='owner_id')
    batch_id = models.CharField(max_length=32, default='', blank=True, db_index=True)
    field_name = models.CharField(max_length=80, db_index=True)
    field_label = models.CharField(max_length=120)
    previous_value = models.JSONField(null=True, blank=True)
    submitted_value = models.JSONField(null=True, blank=True)
    revision_number = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=24, choices=choices(FIELD_APPROVAL_STATUSES), default='pending', db_index=True)
    reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='reviewed_field_approvals', db_column='reviewed_by_id')
    reviewed_at = models.DateTimeField(null=True, blank=True)
    admin_remarks = models.TextField(default='', blank=True)
    submitted_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'school_field_approvals'
        ordering = ['-submitted_at', '-created_at']
        indexes = [
            models.Index(fields=['school', 'status', '-submitted_at'], name='sfa_school_status_idx'),
            models.Index(fields=['owner', 'status', '-submitted_at'], name='sfa_owner_status_idx'),
            models.Index(fields=['school', 'field_name', 'status'], name='sfa_school_field_idx'),
        ]

    def __str__(self) -> str:
        return f'{self.school_id}:{self.field_name} v{self.revision_number} ({self.status})'


class SchoolLeadAccess(TimestampedModel):
    """Tracks unique student leads unlocked/accessed against a school subscription allowance."""
    id = models.CharField(max_length=24, primary_key=True, default=new_oid)
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='lead_accesses', db_column='school_id')
    subscription = models.ForeignKey('SchoolSubscription', on_delete=models.CASCADE, related_name='lead_accesses', db_column='subscription_id')
    lead = models.ForeignKey('Lead', null=True, blank=True, on_delete=models.SET_NULL, related_name='access_records', db_column='lead_id')
    unique_lead_key = models.CharField(max_length=160, db_index=True)
    accessed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='accessed_by_id')

    class Meta:
        db_table = 'school_lead_accesses'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['subscription', 'unique_lead_key'], name='uniq_school_sub_lead_key'),
        ]
        indexes = [
            models.Index(fields=['school', 'subscription'], name='sla_school_sub_idx'),
        ]


class SchoolDailyView(models.Model):
    """Unique daily view log per school using httpOnly visitor cookie (vid) and HMAC-hashed IP."""
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='daily_views', db_column='school_id')
    vid = models.CharField(max_length=64, db_index=True)
    ip_hash = models.CharField(max_length=64, db_index=True)
    view_date = models.DateField(default=timezone.localdate, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'school_daily_views'
        constraints = [
            models.UniqueConstraint(fields=['school', 'vid', 'view_date'], name='uniq_school_daily_vid'),
        ]
        indexes = [
            models.Index(fields=['school', 'view_date', 'ip_hash'], name='sdv_school_date_ip_idx'),
            models.Index(fields=['view_date'], name='sdv_view_date_idx'),
        ]

    def __str__(self) -> str:
        return f'school={self.school_id} date={self.view_date}'

