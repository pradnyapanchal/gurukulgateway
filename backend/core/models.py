# # # # """
# # # # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # # # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # # # Mongo -> Postgres mapping rules (so nothing is lost):
# # # #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# # # #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# # # #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# # # #   * `schoolId` numbers become real foreign keys (column `school_id`).
# # # #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# # # #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # # # """
# # # # import secrets

# # # # from django.contrib.postgres.fields import ArrayField
# # # # from django.db import models, transaction
# # # # from django.utils import timezone

# # # # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # # # Preserve additional MongoDB fields without losing their original structure.
# # # # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # # # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # # # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # # # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # # # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# # # #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # # # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# # # #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # # # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# # # #                     'Safety', 'Activities', 'Other']
# # # # ROLES = ['parent', 'school_owner', 'admin']
# # # # USER_STATUSES = ['active', 'suspended', 'deleted']


# # # # def new_oid() -> str:
# # # #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# # # #     return secrets.token_hex(12)


# # # # def choices(values):
# # # #     return [(v, v) for v in values]


# # # # class TimestampedModel(models.Model):
# # # #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# # # #     created_at = models.DateTimeField(default=timezone.now)
# # # #     updated_at = models.DateTimeField(default=timezone.now)

# # # #     class Meta:
# # # #         abstract = True

# # # #     def save(self, *args, **kwargs):
# # # #         self.updated_at = timezone.now()
# # # #         if kwargs.get('update_fields') is not None:
# # # #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# # # #         super().save(*args, **kwargs)


# # # # class Counter(models.Model):
# # # #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# # # #     key = models.CharField(max_length=40, primary_key=True)
# # # #     seq = models.BigIntegerField(default=0)

# # # #     class Meta:
# # # #         db_table = 'counters'

# # # #     @classmethod
# # # #     def next(cls, key: str) -> int:
# # # #         with transaction.atomic():
# # # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # # #             obj.seq += 1
# # # #             obj.save(update_fields=['seq'])
# # # #             return obj.seq

# # # #     @classmethod
# # # #     def ensure_at_least(cls, key: str, value: int) -> None:
# # # #         with transaction.atomic():
# # # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # # #             if obj.seq < value:
# # # #                 obj.seq = value
# # # #                 obj.save(update_fields=['seq'])


# # # # class User(TimestampedModel):
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# # # #     first_name = models.CharField(max_length=60)
# # # #     last_name = models.CharField(max_length=60)
# # # #     email = models.EmailField(unique=True)
# # # #     phone = models.CharField(max_length=40, null=True, blank=True)
# # # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # # #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# # # #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# # # #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# # # #     email_verified = models.BooleanField(default=False)
# # # #     phone_verified = models.BooleanField(default=False)
# # # #     last_login_at = models.DateTimeField(null=True, blank=True)

# # # #     class Meta:
# # # #         db_table = 'users'

# # # #     def __str__(self) -> str:
# # # #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # # # class RefreshSession(models.Model):
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # # #     family_id = models.CharField(max_length=64, db_index=True)
# # # #     token_hash = models.CharField(max_length=64, unique=True)
# # # #     expires_at = models.DateTimeField(db_index=True)
# # # #     revoked_at = models.DateTimeField(null=True, blank=True)
# # # #     user_agent = models.TextField(null=True, blank=True)
# # # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # # #     created_at = models.DateTimeField(default=timezone.now)
# # # #     updated_at = models.DateTimeField(default=timezone.now)

# # # #     class Meta:
# # # #         db_table = 'refresh_sessions'


# # # # class School(TimestampedModel):
# # # #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# # # #     slug = models.CharField(max_length=250, unique=True)
# # # #     name = models.CharField(max_length=300, db_index=True)
# # # #     initials = models.CharField(max_length=10, null=True, blank=True)
# # # #     city = models.CharField(max_length=150, db_index=True)
# # # #     state = models.CharField(max_length=150, db_index=True)
# # # #     area = models.CharField(max_length=200, default='', blank=True)
# # # #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# # # #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # # #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# # # #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # # #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# # # #     session = models.CharField(max_length=20, default='2027-28')
# # # #     description = models.TextField(default='', blank=True)
# # # #     hostel = models.BooleanField(default=False)
# # # #     rating = models.FloatField(default=0)
# # # #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# # # #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# # # #     fee_max = models.FloatField(default=0)
# # # #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# # # #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# # # #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# # # #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# # # #     logo = models.TextField(null=True, blank=True)
# # # #     pin_recommended = models.BooleanField(default=False)
# # # #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# # # #     is_main_campus = models.BooleanField(default=True)
# # # #     review_note = models.TextField(null=True, blank=True)
# # # #     submitted_at = models.DateTimeField(null=True, blank=True)
# # # #     verified = models.BooleanField(default=False)
# # # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # # #     admissions_open = models.BooleanField(default=True)
# # # #     international = models.BooleanField(default=False)
# # # #     partner = models.BooleanField(default=False)
# # # #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # # #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# # # #     image = models.TextField(null=True, blank=True)
# # # #     source_url = models.TextField(null=True, blank=True)
# # # #     views = models.IntegerField(null=True, blank=True)
# # # #     parent_rating = models.FloatField(null=True, blank=True)
# # # #     address = models.TextField(null=True, blank=True)
# # # #     lat = models.FloatField(null=True, blank=True)
# # # #     lng = models.FloatField(null=True, blank=True)
# # # #     founded = models.IntegerField(null=True, blank=True)
# # # #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# # # #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# # # #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# # # #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# # # #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# # # #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# # # #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# # # #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# # # #     medium = models.CharField(max_length=100, null=True, blank=True)
# # # #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# # # #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # # #     application_fee = models.FloatField(null=True, blank=True)
# # # #     email = models.CharField(max_length=200, null=True, blank=True)
# # # #     website = models.CharField(max_length=300, null=True, blank=True)
# # # #     phone = models.CharField(max_length=60, null=True, blank=True)
# # # #     awards = ArrayField(models.TextField(), default=list, blank=True)
# # # #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}

# # # #     mongo_extra = models.JSONField(default=dict, blank=True)


# # # #     class Meta:
# # # #         db_table = 'schools'
# # # #         indexes = [
# # # #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# # # #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# # # #         ]

# # # #     def __str__(self) -> str:
# # # #         return f'{self.name} ({self.city})'

# # # #     def __init__(self, *args, **kwargs):
# # # #         super().__init__(*args, **kwargs)
# # # #         self._orig = (self.classes, self.fee_min, self.fee_max)

# # # #     def fill_derived(self) -> None:
# # # #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# # # #         if not self.slug:
# # # #             self.slug = slug_for(self.name, self.area, self.city)
# # # #         if not self.initials:
# # # #             self.initials = initials_for(self.name)
# # # #         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
# # # #             self.class_levels = class_levels_for(self.classes)
# # # #         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
# # # #             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
# # # #         if self.fee_max < self.fee_min:
# # # #             self.fee_max = self.fee_min

# # # #     def save(self, *args, **kwargs):
# # # #         if self._state.adding and self.id is None:
# # # #             self.id = Counter.next('school')
# # # #         self.fill_derived()
# # # #         super().save(*args, **kwargs)
# # # #         self._orig = (self.classes, self.fee_min, self.fee_max)


# # # # class Review(TimestampedModel):
# # # #     id = models.IntegerField(primary_key=True)
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # # #     author = models.CharField(max_length=120)
# # # #     role = models.CharField(max_length=40, default='Parent', blank=True)
# # # #     rating = models.FloatField()
# # # #     title = models.CharField(max_length=200, null=True, blank=True)
# # # #     text = models.TextField(default='', blank=True)
# # # #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# # # #     verified = models.BooleanField(default=False)
# # # #     helpful = models.IntegerField(default=0)
# # # #     reviewed_on = models.DateTimeField(default=timezone.now)
# # # #     source = models.CharField(max_length=80, null=True, blank=True)
# # # #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# # # #     class Meta:
# # # #         db_table = 'reviews'
# # # #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# # # #     def save(self, *args, **kwargs):
# # # #         if self._state.adding and self.id is None:
# # # #             self.id = Counter.next('review')
# # # #         super().save(*args, **kwargs)


# # # # class Facility(TimestampedModel):
# # # #     id = models.IntegerField(primary_key=True)
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # # #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# # # #     name = models.CharField(max_length=120)
# # # #     description = models.TextField(default='', blank=True)
# # # #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# # # #     icon = models.TextField(null=True, blank=True)
# # # #     sort_order = models.IntegerField(default=0)

# # # #     class Meta:
# # # #         db_table = 'facilities'
# # # #         verbose_name_plural = 'facilities'
# # # #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# # # #     def save(self, *args, **kwargs):
# # # #         if self._state.adding and self.id is None:
# # # #             self.id = Counter.next('facility')
# # # #         super().save(*args, **kwargs)


# # # # class Photo(TimestampedModel):
# # # #     id = models.IntegerField(primary_key=True)
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # # #     url = models.TextField()
# # # #     caption = models.CharField(max_length=200, default='', blank=True)
# # # #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# # # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # # #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# # # #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# # # #     review_note = models.TextField(null=True, blank=True)
# # # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # # #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# # # #     is_cover = models.BooleanField(default=False)
# # # #     sort_order = models.IntegerField(default=0)

# # # #     class Meta:
# # # #         db_table = 'photos'
# # # #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# # # #     def save(self, *args, **kwargs):
# # # #         if self._state.adding and self.id is None:
# # # #             self.id = Counter.next('photo')
# # # #         super().save(*args, **kwargs)


# # # # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # # # class Institution(TimestampedModel):
# # # #     """The brand / trust an owner manages. One per owner."""
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # # #     name = models.CharField(max_length=200)
# # # #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# # # #     website = models.CharField(max_length=200, null=True, blank=True)
# # # #     description = models.TextField(null=True, blank=True)
# # # #     founded_year = models.IntegerField(null=True, blank=True)

# # # #     class Meta:
# # # #         db_table = 'institutions'

# # # #     def __str__(self) -> str:
# # # #         return self.name


# # # # class SchoolRegistration(TimestampedModel):
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     school_name = models.CharField(max_length=160)
# # # #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# # # #     school_email = models.CharField(max_length=254)
# # # #     school_phone = models.CharField(max_length=40)
# # # #     website = models.CharField(max_length=300, null=True, blank=True)
# # # #     owner_name = models.CharField(max_length=120)
# # # #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# # # #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# # # #     email_verified = models.BooleanField(default=False)
# # # #     phone_verified = models.BooleanField(default=False)
# # # #     consent_at = models.DateTimeField(null=True, blank=True)
# # # #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# # # #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # # #     state = models.CharField(max_length=100)
# # # #     city = models.CharField(max_length=100)
# # # #     locality = models.CharField(max_length=150, default='', blank=True)
# # # #     address = models.TextField()
# # # #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# # # #     verified = models.BooleanField(default=False)
# # # #     review_note = models.TextField(null=True, blank=True)
# # # #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# # # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # # #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# # # #     class Meta:
# # # #         db_table = 'school_registrations'

# # # #     def __str__(self) -> str:
# # # #         return f'{self.school_name} ({self.status})'


# # # # class Notification(models.Model):
# # # #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # # #     type = models.CharField(max_length=60)
# # # #     title = models.TextField()
# # # #     body = models.TextField(default='', blank=True)
# # # #     link = models.TextField(null=True, blank=True)
# # # #     read_at = models.DateTimeField(null=True, blank=True)
# # # #     created_at = models.DateTimeField(default=timezone.now)

# # # #     class Meta:
# # # #         db_table = 'notifications'
# # # #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # # # class Captcha(TimestampedModel):
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     cid = models.CharField(max_length=64, unique=True)
# # # #     answer_hash = models.CharField(max_length=128)
# # # #     expires_at = models.DateTimeField(db_index=True)
# # # #     used_at = models.DateTimeField(null=True, blank=True)

# # # #     class Meta:
# # # #         db_table = 'captchas'


# # # # class SignupVerification(TimestampedModel):
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# # # #     target = models.CharField(max_length=254, db_index=True)
# # # #     code_hash = models.CharField(max_length=128)
# # # #     expires_at = models.DateTimeField()
# # # #     attempts = models.IntegerField(default=0)
# # # #     verified_at = models.DateTimeField(null=True, blank=True)
# # # #     consumed_at = models.DateTimeField(null=True, blank=True)
# # # #     ip = models.CharField(max_length=64, null=True, blank=True)

# # # #     class Meta:
# # # #         db_table = 'signup_verifications'


# # # # class AuditLog(models.Model):
# # # #     """Who did what to which record."""
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# # # #     action = models.CharField(max_length=80, db_index=True)
# # # #     target_type = models.CharField(max_length=60)
# # # #     target_id = models.CharField(max_length=60)
# # # #     meta = models.JSONField(null=True, blank=True)
# # # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # # #     created_at = models.DateTimeField(default=timezone.now)

# # # #     class Meta:
# # # #         db_table = 'audit_logs'


# # # # class Enquiry(TimestampedModel):
# # # #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# # # #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # # #     parent_name = models.CharField(max_length=120)
# # # #     email = models.CharField(max_length=254, null=True, blank=True)
# # # #     phone = models.CharField(max_length=40)
# # # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # # #     message = models.TextField(default='', blank=True)
# # # #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# # # #     class Meta:
# # # #         db_table = 'enquiries'
# # # #         verbose_name_plural = 'enquiries'

# # # #     def __str__(self) -> str:
# # # #         return f'{self.parent_name} -> {self.school_id}'


# # # # class Admission(TimestampedModel):
# # # #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# # # #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # # #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# # # #     student_name = models.CharField(max_length=100)
# # # #     dob = models.DateField()
# # # #     gender = models.CharField(max_length=10)
# # # #     class_applying = models.CharField(max_length=40)
# # # #     session = models.CharField(max_length=20, default='', blank=True)
# # # #     previous_school = models.CharField(max_length=160, default='', blank=True)
# # # #     guardian_name = models.CharField(max_length=100)
# # # #     relation = models.CharField(max_length=20)
# # # #     phone = models.CharField(max_length=20)
# # # #     email = models.CharField(max_length=254)
# # # #     address = models.TextField()
# # # #     message = models.TextField(default='', blank=True)
# # # #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# # # #     review_note = models.TextField(default='', blank=True)
# # # #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# # # #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# # # #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# # # #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# # # #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# # # #     paid_at = models.DateTimeField(null=True, blank=True)

# # # #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# # # #     class Meta:
# # # #         db_table = 'admissions'
# # # #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# # # #     def save(self, *args, **kwargs):
# # # #         if not self.reference or not self.slug:
# # # #             for _ in range(20):
# # # #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# # # #                 ref = f'GG-{timezone.now().year}-{token}'
# # # #                 if not Admission.objects.filter(reference=ref).exists():
# # # #                     break
# # # #             self.reference = self.reference or ref
# # # #             if not self.slug:
# # # #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# # # #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# # # #         super().save(*args, **kwargs)

# # # #     def __str__(self) -> str:
# # # #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # # # class Payment(TimestampedModel):
# # # #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# # # #     amount = models.IntegerField()
# # # #     method = models.CharField(max_length=20)
# # # #     status = models.CharField(max_length=10, default='success')
# # # #     transaction_id = models.CharField(max_length=30, unique=True)
# # # #     receipt_no = models.CharField(max_length=30, unique=True)
# # # #     paid_at = models.DateTimeField(default=timezone.now)

# # # #     class Meta:
# # # #         db_table = 'admission_payments'

# # # #     def __str__(self) -> str:
# # # #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # # # class AdmissionFile(TimestampedModel):
# # # #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# # # #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# # # #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# # # #     file_name = models.CharField(max_length=120)
# # # #     content_type = models.CharField(max_length=60)
# # # #     size = models.IntegerField()
# # # #     data = models.BinaryField(editable=False)

# # # #     class Meta:
# # # #         db_table = 'admission_files'

# # # #     def __str__(self) -> str:
# # # #         return f'{self.kind}: {self.file_name}'


# # # # class StoredImage(TimestampedModel):
# # # #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# # # #     and served at /api/media/<id>."""
# # # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # # #     file_name = models.CharField(max_length=120)
# # # #     content_type = models.CharField(max_length=40)
# # # #     size = models.IntegerField()
# # # #     folder = models.CharField(max_length=200, default='', blank=True)
# # # #     data = models.BinaryField(editable=False)

# # # #     class Meta:
# # # #         db_table = 'stored_images'

# # # #     def __str__(self) -> str:
# # # #         return self.file_name


# # # # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # # # class HomeSection(TimestampedModel):
# # # #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# # # #     id = models.AutoField(primary_key=True)
# # # #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# # # #     title = models.CharField(max_length=120)
# # # #     is_active = models.BooleanField(default=True)
# # # #     start_at = models.DateTimeField(null=True, blank=True)
# # # #     end_at = models.DateTimeField(null=True, blank=True)

# # # #     class Meta:
# # # #         db_table = 'home_sections_admin'
# # # #         ordering = ['key']

# # # #     def __str__(self) -> str:
# # # #         return self.title

# # # #     def is_live(self, now=None) -> bool:
# # # #         now = now or timezone.now()
# # # #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # # # class HomeSectionItem(models.Model):
# # # #     id = models.AutoField(primary_key=True)
# # # #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # # #     sort_order = models.IntegerField(default=0)

# # # #     class Meta:
# # # #         db_table = 'home_section_items'
# # # #         ordering = ['sort_order', 'id']
# # # #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # # # class SiteSetting(models.Model):
# # # #     """Limits, feature flags and the maintenance banner (key/value)."""
# # # #     key = models.CharField(max_length=60, primary_key=True)
# # # #     value = models.TextField(blank=True, default='')
# # # #     note = models.CharField(max_length=200, blank=True, default='')

# # # #     class Meta:
# # # #         db_table = 'site_settings'

# # # #     def __str__(self) -> str:
# # # #         return self.key


# # # # from django.db.models.signals import post_delete  # noqa: E402
# # # # from django.dispatch import receiver  # noqa: E402


# # # # @receiver(post_delete, sender=Photo)
# # # # def photo_deleted(sender, instance, **kwargs):
# # # #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# # # #     school = School.objects.filter(pk=instance.school_id).first()
# # # #     if school:
# # # #         changed = False
# # # #         if school.image == instance.url:
# # # #             school.image, changed = None, True
# # # #         if school.logo == instance.url:
# # # #             school.logo, changed = None, True
# # # #         if instance.url in (school.gallery or []):
# # # #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# # # #         if changed:
# # # #             school.save()
# # # #     if instance.file_id and instance.file_id.startswith('db:'):
# # # #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # # # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # # # class ClassFee(models.Model):
# # # #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# # # #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# # # #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# # # #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# # # #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# # # #     admissions_open = models.BooleanField(default=True)
# # # #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# # # #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# # # #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# # # #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# # # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # # #     class Meta:
# # # #         db_table = 'school_class_fees'
# # # #         ordering = ['session', 'sort_order', 'id']

# # # #     def __str__(self) -> str:
# # # #         return f'{self.class_name} ({self.session})'


# # # # class SchoolResource(models.Model):
# # # #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# # # #     title = models.CharField(max_length=150)
# # # #     description = models.CharField(max_length=200, blank=True, default='')
# # # #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# # # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # # #     class Meta:
# # # #         db_table = 'school_resources'
# # # #         ordering = ['sort_order', 'id']


# # # # class SchoolResult(models.Model):
# # # #     """School Results block (board exam performance)."""
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# # # #     year = models.PositiveSmallIntegerField(default=2025)
# # # #     board = models.CharField(max_length=40, default='CBSE')
# # # #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# # # #     pass_percent = models.FloatField(default=0)
# # # #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# # # #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# # # #     class Meta:
# # # #         db_table = 'school_results'
# # # #         ordering = ['-year', 'level', 'id']


# # # # class SchoolVideo(models.Model):
# # # #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# # # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# # # #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# # # #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# # # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # # #     class Meta:
# # # #         db_table = 'school_videos'
# # # #         ordering = ['sort_order', 'id']

# # # #     def save(self, *args, **kwargs):
# # # #         import re
# # # #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# # # #         if m_:
# # # #             self.youtube_id = m_.group(1)
# # # #         super().save(*args, **kwargs)






























































# # # """
# # # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # # Mongo -> Postgres mapping rules (so nothing is lost):
# # #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# # #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# # #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# # #   * `schoolId` numbers become real foreign keys (column `school_id`).
# # #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# # #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # # """
# # # import secrets

# # # from django.contrib.postgres.fields import ArrayField
# # # from django.db import models, transaction
# # # from django.utils import timezone

# # # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # # Preserve additional MongoDB fields without losing their original structure.
# # # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# # #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# # #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# # #                     'Safety', 'Activities', 'Other']
# # # ROLES = ['parent', 'school_owner', 'admin']
# # # USER_STATUSES = ['active', 'suspended', 'deleted']


# # # def new_oid() -> str:
# # #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# # #     return secrets.token_hex(12)


# # # def choices(values):
# # #     return [(v, v) for v in values]


# # # class TimestampedModel(models.Model):
# # #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         abstract = True

# # #     def save(self, *args, **kwargs):
# # #         self.updated_at = timezone.now()
# # #         if kwargs.get('update_fields') is not None:
# # #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# # #         super().save(*args, **kwargs)


# # # class Counter(models.Model):
# # #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# # #     key = models.CharField(max_length=40, primary_key=True)
# # #     seq = models.BigIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'counters'

# # #     @classmethod
# # #     def next(cls, key: str) -> int:
# # #         with transaction.atomic():
# # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # #             obj.seq += 1
# # #             obj.save(update_fields=['seq'])
# # #             return obj.seq

# # #     @classmethod
# # #     def ensure_at_least(cls, key: str, value: int) -> None:
# # #         with transaction.atomic():
# # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # #             if obj.seq < value:
# # #                 obj.seq = value
# # #                 obj.save(update_fields=['seq'])


# # # class User(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# # #     first_name = models.CharField(max_length=60)
# # #     last_name = models.CharField(max_length=60)
# # #     email = models.EmailField(unique=True)
# # #     phone = models.CharField(max_length=40, null=True, blank=True)
# # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# # #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# # #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# # #     email_verified = models.BooleanField(default=False)
# # #     phone_verified = models.BooleanField(default=False)
# # #     last_login_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'users'

# # #     def __str__(self) -> str:
# # #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # # class RefreshSession(models.Model):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # #     family_id = models.CharField(max_length=64, db_index=True)
# # #     token_hash = models.CharField(max_length=64, unique=True)
# # #     expires_at = models.DateTimeField(db_index=True)
# # #     revoked_at = models.DateTimeField(null=True, blank=True)
# # #     user_agent = models.TextField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'refresh_sessions'


# # # class SchoolOwner(TimestampedModel):
# # #     """The person / company behind one or more schools (a "vendor"). ADMIN-ONLY data: it is never put in the public API,
# # #     so it can not appear on the listing or profile pages. Not the same as School.owner (that is a website login account)."""
# # #     name = models.CharField('Owner name', max_length=150, db_index=True)
# # #     email = models.EmailField('Email', unique=True)
# # #     phone = models.CharField('Phone number', max_length=40, blank=True, default='')
# # #     designation = models.CharField('Designation', max_length=120, blank=True, default='', help_text='e.g. Director, Chairman, Principal, Trustee')
# # #     vendor_name = models.CharField('Vendor name', max_length=200, blank=True, default='', db_index=True, help_text='Company / trust / society name')
# # #     notes = models.TextField('Private notes', blank=True, default='')

# # #     class Meta:
# # #         db_table = 'school_owners'
# # #         ordering = ['name']
# # #         verbose_name = 'school owner (vendor)'
# # #         verbose_name_plural = 'school owners (vendors)'

# # #     def save(self, *args, **kwargs):
# # #         self.email = (self.email or '').strip().lower()
# # #         super().save(*args, **kwargs)

# # #     def __str__(self) -> str:  # always 3 parts, the admin form's live card splits on " — "
# # #         return f'{self.name} — {self.vendor_name or "no vendor name"} — {self.email}'


# # # class School(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# # #     slug = models.CharField(max_length=250, unique=True)
# # #     name = models.CharField(max_length=300, db_index=True)
# # #     initials = models.CharField(max_length=10, null=True, blank=True)
# # #     city = models.CharField(max_length=150, db_index=True)
# # #     state = models.CharField(max_length=150, db_index=True)
# # #     area = models.CharField(max_length=200, default='', blank=True)
# # #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# # #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# # #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# # #     session = models.CharField(max_length=20, default='2027-28')
# # #     description = models.TextField(default='', blank=True)
# # #     hostel = models.BooleanField(default=False)
# # #     rating = models.FloatField(default=0)
# # #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# # #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# # #     fee_max = models.FloatField(default=0)
# # #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# # #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# # #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# # #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# # #     logo = models.TextField(null=True, blank=True)
# # #     pin_recommended = models.BooleanField(default=False)
# # #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# # #     is_main_campus = models.BooleanField(default=True)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     submitted_at = models.DateTimeField(null=True, blank=True)
# # #     verified = models.BooleanField(default=False)
# # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # #     vendor = models.ForeignKey('SchoolOwner', null=True, blank=True, on_delete=models.SET_NULL, related_name='schools', db_column='vendor_id',
# # #                                verbose_name='School owner (vendor)', help_text='Admin-only. Never shown on the listing or profile pages.')
# # #     admissions_open = models.BooleanField(default=True)
# # #     international = models.BooleanField(default=False)
# # #     partner = models.BooleanField(default=False)
# # #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# # #     image = models.TextField(null=True, blank=True)
# # #     source_url = models.TextField(null=True, blank=True)
# # #     views = models.IntegerField(null=True, blank=True)
# # #     parent_rating = models.FloatField(null=True, blank=True)
# # #     address = models.TextField(null=True, blank=True)
# # #     lat = models.FloatField(null=True, blank=True)
# # #     lng = models.FloatField(null=True, blank=True)
# # #     founded = models.IntegerField(null=True, blank=True)
# # #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# # #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# # #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# # #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# # #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# # #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# # #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# # #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# # #     medium = models.CharField(max_length=100, null=True, blank=True)
# # #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# # #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # #     application_fee = models.FloatField(null=True, blank=True)
# # #     email = models.CharField(max_length=200, null=True, blank=True)
# # #     website = models.CharField(max_length=300, null=True, blank=True)
# # #     phone = models.CharField(max_length=60, null=True, blank=True)
# # #     awards = ArrayField(models.TextField(), default=list, blank=True)
# # #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}
# # #     faqs = models.JSONField(default=list, blank=True, help_text='[{q, a}] shown in the FAQs section above the automatic answers')
# # #     documents_required = ArrayField(models.CharField(max_length=120), default=list, blank=True)
# # #     documents_optional = ArrayField(models.CharField(max_length=120), default=list, blank=True)
# # #     admission_steps = ArrayField(models.TextField(), default=list, blank=True)

# # #     mongo_extra = models.JSONField(default=dict, blank=True)


# # #     class Meta:
# # #         db_table = 'schools'
# # #         indexes = [
# # #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# # #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# # #         ]

# # #     def __str__(self) -> str:
# # #         return f'{self.name} ({self.city})'

# # #     def __init__(self, *args, **kwargs):
# # #         super().__init__(*args, **kwargs)
# # #         self._orig = (self.classes, self.fee_min, self.fee_max)
# # #         self._orig_slug = self.slug


# # #     def fill_derived(self) -> None:
# # #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# # #         if not self.slug:
# # #             self.slug = slug_for(self.name, self.area, self.city)
# # #         if not self.initials:
# # #             self.initials = initials_for(self.name)
# # #         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
# # #             self.class_levels = class_levels_for(self.classes)
# # #         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
# # #             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
# # #         if self.fee_max < self.fee_min:
# # #             self.fee_max = self.fee_min

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('school')
# # #         old_slug = None if self._state.adding else getattr(self, '_orig_slug', None)
# # #         self.fill_derived()
# # #         super().save(*args, **kwargs)
# # #         self._orig = (self.classes, self.fee_min, self.fee_max)
# # #         if old_slug and self.slug and old_slug != self.slug:  # keep the old public URL alive with a permanent redirect
# # #             SlugRedirect.objects.filter(old_slug=self.slug).delete()  # never redirect away from a live URL (no loops)
# # #             SlugRedirect.objects.update_or_create(old_slug=old_slug, defaults={'school_id': self.pk})
# # #         self._orig_slug = self.slug  # always remember the saved slug (also for objects created in this same process)

# # # class Review(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     author = models.CharField(max_length=120)
# # #     role = models.CharField(max_length=40, default='Parent', blank=True)
# # #     rating = models.FloatField()
# # #     title = models.CharField(max_length=200, null=True, blank=True)
# # #     text = models.TextField(default='', blank=True)
# # #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# # #     verified = models.BooleanField(default=False)
# # #     helpful = models.IntegerField(default=0)
# # #     reviewed_on = models.DateTimeField(default=timezone.now)
# # #     source = models.CharField(max_length=80, null=True, blank=True)
# # #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# # #     class Meta:
# # #         db_table = 'reviews'
# # #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('review')
# # #         super().save(*args, **kwargs)


# # # class Facility(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# # #     name = models.CharField(max_length=120)
# # #     description = models.TextField(default='', blank=True)
# # #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# # #     icon = models.TextField(null=True, blank=True)
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'facilities'
# # #         verbose_name_plural = 'facilities'
# # #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('facility')
# # #         super().save(*args, **kwargs)


# # # class Photo(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     url = models.TextField()
# # #     caption = models.CharField(max_length=200, default='', blank=True)
# # #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# # #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# # #     is_cover = models.BooleanField(default=False)
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'photos'
# # #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('photo')
# # #         super().save(*args, **kwargs)


# # # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # # class Institution(TimestampedModel):
# # #     """The brand / trust an owner manages. One per owner."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # #     name = models.CharField(max_length=200)
# # #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# # #     website = models.CharField(max_length=200, null=True, blank=True)
# # #     description = models.TextField(null=True, blank=True)
# # #     founded_year = models.IntegerField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'institutions'

# # #     def __str__(self) -> str:
# # #         return self.name


# # # class SchoolRegistration(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school_name = models.CharField(max_length=160)
# # #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# # #     school_email = models.CharField(max_length=254)
# # #     school_phone = models.CharField(max_length=40)
# # #     website = models.CharField(max_length=300, null=True, blank=True)
# # #     owner_name = models.CharField(max_length=120)
# # #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# # #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# # #     email_verified = models.BooleanField(default=False)
# # #     phone_verified = models.BooleanField(default=False)
# # #     consent_at = models.DateTimeField(null=True, blank=True)
# # #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# # #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # #     state = models.CharField(max_length=100)
# # #     city = models.CharField(max_length=100)
# # #     locality = models.CharField(max_length=150, default='', blank=True)
# # #     address = models.TextField()
# # #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# # #     verified = models.BooleanField(default=False)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# # #     class Meta:
# # #         db_table = 'school_registrations'

# # #     def __str__(self) -> str:
# # #         return f'{self.school_name} ({self.status})'


# # # class Notification(models.Model):
# # #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # #     type = models.CharField(max_length=60)
# # #     title = models.TextField()
# # #     body = models.TextField(default='', blank=True)
# # #     link = models.TextField(null=True, blank=True)
# # #     read_at = models.DateTimeField(null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'notifications'
# # #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # # class Captcha(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     cid = models.CharField(max_length=64, unique=True)
# # #     answer_hash = models.CharField(max_length=128)
# # #     expires_at = models.DateTimeField(db_index=True)
# # #     used_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'captchas'


# # # class SignupVerification(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# # #     target = models.CharField(max_length=254, db_index=True)
# # #     code_hash = models.CharField(max_length=128)
# # #     expires_at = models.DateTimeField()
# # #     attempts = models.IntegerField(default=0)
# # #     verified_at = models.DateTimeField(null=True, blank=True)
# # #     consumed_at = models.DateTimeField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'signup_verifications'


# # # class AuditLog(models.Model):
# # #     """Who did what to which record."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# # #     action = models.CharField(max_length=80, db_index=True)
# # #     target_type = models.CharField(max_length=60)
# # #     target_id = models.CharField(max_length=60)
# # #     meta = models.JSONField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'audit_logs'


# # # class Enquiry(TimestampedModel):
# # #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# # #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     parent_name = models.CharField(max_length=120)
# # #     email = models.CharField(max_length=254, null=True, blank=True)
# # #     phone = models.CharField(max_length=40)
# # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # #     message = models.TextField(default='', blank=True)
# # #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# # #     class Meta:
# # #         db_table = 'enquiries'
# # #         verbose_name_plural = 'enquiries'

# # #     def __str__(self) -> str:
# # #         return f'{self.parent_name} -> {self.school_id}'


# # # class Admission(TimestampedModel):
# # #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# # #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# # #     student_name = models.CharField(max_length=100)
# # #     dob = models.DateField()
# # #     gender = models.CharField(max_length=10)
# # #     class_applying = models.CharField(max_length=40)
# # #     session = models.CharField(max_length=20, default='', blank=True)
# # #     previous_school = models.CharField(max_length=160, default='', blank=True)
# # #     guardian_name = models.CharField(max_length=100)
# # #     relation = models.CharField(max_length=20)
# # #     phone = models.CharField(max_length=20)
# # #     email = models.CharField(max_length=254)
# # #     address = models.TextField()
# # #     message = models.TextField(default='', blank=True)
# # #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# # #     review_note = models.TextField(default='', blank=True)
# # #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# # #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# # #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# # #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# # #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# # #     paid_at = models.DateTimeField(null=True, blank=True)

# # #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# # #     class Meta:
# # #         db_table = 'admissions'
# # #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# # #     def save(self, *args, **kwargs):
# # #         if not self.reference or not self.slug:
# # #             for _ in range(20):
# # #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# # #                 ref = f'GG-{timezone.now().year}-{token}'
# # #                 if not Admission.objects.filter(reference=ref).exists():
# # #                     break
# # #             self.reference = self.reference or ref
# # #             if not self.slug:
# # #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# # #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# # #         super().save(*args, **kwargs)

# # #     def __str__(self) -> str:
# # #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # # class Payment(TimestampedModel):
# # #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# # #     amount = models.IntegerField()
# # #     method = models.CharField(max_length=20)
# # #     status = models.CharField(max_length=10, default='success')
# # #     transaction_id = models.CharField(max_length=30, unique=True)
# # #     receipt_no = models.CharField(max_length=30, unique=True)
# # #     paid_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'admission_payments'

# # #     def __str__(self) -> str:
# # #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # # class AdmissionFile(TimestampedModel):
# # #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# # #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# # #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# # #     file_name = models.CharField(max_length=120)
# # #     content_type = models.CharField(max_length=60)
# # #     size = models.IntegerField()
# # #     data = models.BinaryField(editable=False)

# # #     class Meta:
# # #         db_table = 'admission_files'

# # #     def __str__(self) -> str:
# # #         return f'{self.kind}: {self.file_name}'


# # # class StoredImage(TimestampedModel):
# # #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# # #     and served at /api/media/<id>."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     file_name = models.CharField(max_length=120)
# # #     content_type = models.CharField(max_length=40)
# # #     size = models.IntegerField()
# # #     folder = models.CharField(max_length=200, default='', blank=True)
# # #     data = models.BinaryField(editable=False)

# # #     class Meta:
# # #         db_table = 'stored_images'

# # #     def __str__(self) -> str:
# # #         return self.file_name


# # # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # # class HomeSection(TimestampedModel):
# # #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# # #     id = models.AutoField(primary_key=True)
# # #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# # #     title = models.CharField(max_length=120)
# # #     is_active = models.BooleanField(default=True)
# # #     start_at = models.DateTimeField(null=True, blank=True)
# # #     end_at = models.DateTimeField(null=True, blank=True)
# # #     sort_order = models.IntegerField(default=0, help_text='Lower number = higher on the home page')

# # #     class Meta:
# # #         db_table = 'home_sections_admin'
# # #         ordering = ['sort_order', 'key']

# # #     def __str__(self) -> str:
# # #         return self.title

# # #     def is_live(self, now=None) -> bool:
# # #         now = now or timezone.now()
# # #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # # class HomeSectionItem(models.Model):
# # #     id = models.AutoField(primary_key=True)
# # #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'home_section_items'
# # #         ordering = ['sort_order', 'id']
# # #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # # class SiteSetting(models.Model):
# # #     """Limits, feature flags and the maintenance banner (key/value)."""
# # #     key = models.CharField(max_length=60, primary_key=True)
# # #     value = models.TextField(blank=True, default='')
# # #     note = models.CharField(max_length=200, blank=True, default='')

# # #     class Meta:
# # #         db_table = 'site_settings'

# # #     def __str__(self) -> str:
# # #         return self.key


# # # from django.db.models.signals import post_delete  # noqa: E402
# # # from django.dispatch import receiver  # noqa: E402


# # # @receiver(post_delete, sender=Photo)
# # # def photo_deleted(sender, instance, **kwargs):
# # #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# # #     school = School.objects.filter(pk=instance.school_id).first()
# # #     if school:
# # #         changed = False
# # #         if school.image == instance.url:
# # #             school.image, changed = None, True
# # #         if school.logo == instance.url:
# # #             school.logo, changed = None, True
# # #         if instance.url in (school.gallery or []):
# # #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# # #         if changed:
# # #             school.save()
# # #     if instance.file_id and instance.file_id.startswith('db:'):
# # #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # # class ClassFee(models.Model):
# # #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# # #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# # #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# # #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# # #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# # #     admissions_open = models.BooleanField(default=True)
# # #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# # #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# # #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# # #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_class_fees'
# # #         ordering = ['session', 'sort_order', 'id']

# # #     def __str__(self) -> str:
# # #         return f'{self.class_name} ({self.session})'











# # # class SchoolResource(models.Model):
# # #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# # #     title = models.CharField(max_length=150)
# # #     description = models.CharField(max_length=200, blank=True, default='')
# # #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_resources'
# # #         ordering = ['sort_order', 'id']


# # # class SchoolResult(models.Model):
# # #     """School Results block (board exam performance)."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# # #     year = models.PositiveSmallIntegerField(default=2025)
# # #     board = models.CharField(max_length=40, default='CBSE')
# # #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# # #     pass_percent = models.FloatField(default=0)
# # #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# # #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# # #     class Meta:
# # #         db_table = 'school_results'
# # #         ordering = ['-year', 'level', 'id']


# # # class SchoolVideo(models.Model):
# # #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# # #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# # #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_videos'
# # #         ordering = ['sort_order', 'id']

# # #     def save(self, *args, **kwargs):
# # #         import re
# # #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# # #         if m_:
# # #             self.youtube_id = m_.group(1)
# # #         super().save(*args, **kwargs)


# # # class ImportBatch(models.Model):
# # #     """One bulk import (history + undo). `created_ids` are deleted on undo; `updated` holds the old values of filled fields."""
# # #     id = models.AutoField(primary_key=True)
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     by = models.CharField(max_length=150, blank=True, default='')
# # #     filename = models.CharField(max_length=300, blank=True, default='')
# # #     status_used = models.CharField(max_length=20, default='pending')
# # #     created = models.IntegerField(default=0)
# # #     updated_count = models.IntegerField(default=0)
# # #     skipped = models.IntegerField(default=0)
# # #     created_ids = ArrayField(models.IntegerField(), default=list, blank=True)
# # #     updated = models.JSONField(default=dict, blank=True)       # {"school_id": {"fields": {name: old}, "kinds": ["class_fees", ...]}}
# # #     skipped_rows = models.JSONField(default=list, blank=True)  # [[row, name, reason]]
# # #     undone_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'import_batches'
# # #         ordering = ['-created_at']

# # #     def __str__(self) -> str:
# # #         return f'Import #{self.pk} ({self.created_at:%d %b %Y %H:%M})'



# # # # ----------------------------------------------------------------------------- Dynamic SEO metadata
# # # class SeoTemplate(models.Model):
# # #     """Reusable title / meta-description template, e.g. "{school_name} in {city}, {state} | GurukulGateway"."""
# # #     id = models.AutoField(primary_key=True)
# # #     name = models.CharField(max_length=120)
# # #     page_type = models.CharField(max_length=30, default='school_profile', choices=[('school_profile', 'School profile page')])
# # #     title_template = models.TextField()
# # #     description_template = models.TextField()
# # #     scope = models.JSONField(default=dict, blank=True, help_text='Which schools it applies to: any of state, city, type, board. Empty = every school.')
# # #     priority = models.IntegerField(default=0, help_text='Higher wins when several scoped templates match')
# # #     is_default = models.BooleanField(default=False, help_text='The template used for every school no other template matches')
# # #     active = models.BooleanField(default=True)
# # #     created_by = models.CharField(max_length=150, blank=True, default='')
# # #     updated_by = models.CharField(max_length=150, blank=True, default='')
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'seo_templates'
# # #         ordering = ['-is_default', '-priority', 'name']

# # #     def __str__(self) -> str:
# # #         return self.name


# # # class SeoSetting(models.Model):
# # #     """Per-school SEO choices. Kept apart from the School row so profile data is never touched."""
# # #     school = models.OneToOneField(School, on_delete=models.CASCADE, related_name='seo', db_column='school_id')
# # #     title_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='title_template_id')
# # #     description_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='description_template_id')
# # #     noindex = models.BooleanField(default=False, help_text='Hide this school page from Google (robots noindex) and from the sitemap')
# # #     canonical_override = models.CharField(max_length=500, blank=True, default='')
# # #     og_image_override = models.CharField(max_length=500, blank=True, default='')
# # #     title_override_enabled = models.BooleanField(default=False)
# # #     title_override = models.CharField(max_length=300, blank=True, default='')
# # #     description_override_enabled = models.BooleanField(default=False)
# # #     description_override = models.TextField(blank=True, default='')
# # #     updated_by = models.CharField(max_length=150, blank=True, default='')
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'seo_settings'

# # #     def __str__(self) -> str:
# # #         return f'SEO for {self.school_id}'


# # # class SeoVersion(models.Model):
# # #     """History: the values before and after every change, who did it and when. One batch_id per bulk operation."""
# # #     id = models.AutoField(primary_key=True)
# # #     kind = models.CharField(max_length=10, choices=[('school', 'school'), ('template', 'template')])
# # #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='template_id')
# # #     batch_id = models.CharField(max_length=36, db_index=True)
# # #     action = models.CharField(max_length=40)
# # #     old_values = models.JSONField(default=dict, blank=True)
# # #     new_values = models.JSONField(default=dict, blank=True)
# # #     meta = models.JSONField(default=dict, blank=True)
# # #     actor = models.CharField(max_length=150, blank=True, default='')
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'seo_versions'
# # #         ordering = ['-created_at', '-id']
# # #         indexes = [models.Index(fields=['school', '-created_at'], name='seo_ver_school_idx')]

# # #     def __str__(self) -> str:
# # #         return f'{self.kind} {self.action} #{self.pk}'


# # # class SlugRedirect(models.Model):
# # #     """Old public URL of a school whose slug was changed: /schools/<old_slug> redirects (301) to the school's current URL."""
# # #     old_slug = models.CharField(max_length=250, unique=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'slug_redirects'

# # #     def __str__(self) -> str:
# # #         return f'{self.old_slug} -> {self.school_id}'

















































# # # """
# # # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # # Mongo -> Postgres mapping rules (so nothing is lost):
# # #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# # #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# # #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# # #   * `schoolId` numbers become real foreign keys (column `school_id`).
# # #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# # #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # # """
# # # import secrets

# # # from django.contrib.postgres.fields import ArrayField
# # # from django.db import models, transaction
# # # from django.utils import timezone

# # # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # # Preserve additional MongoDB fields without losing their original structure.
# # # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# # #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# # #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# # #                     'Safety', 'Activities', 'Other']
# # # ROLES = ['parent', 'school_owner', 'admin']
# # # USER_STATUSES = ['active', 'suspended', 'deleted']


# # # def new_oid() -> str:
# # #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# # #     return secrets.token_hex(12)


# # # def choices(values):
# # #     return [(v, v) for v in values]


# # # class TimestampedModel(models.Model):
# # #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         abstract = True

# # #     def save(self, *args, **kwargs):
# # #         self.updated_at = timezone.now()
# # #         if kwargs.get('update_fields') is not None:
# # #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# # #         super().save(*args, **kwargs)


# # # class Counter(models.Model):
# # #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# # #     key = models.CharField(max_length=40, primary_key=True)
# # #     seq = models.BigIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'counters'

# # #     @classmethod
# # #     def next(cls, key: str) -> int:
# # #         with transaction.atomic():
# # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # #             obj.seq += 1
# # #             obj.save(update_fields=['seq'])
# # #             return obj.seq

# # #     @classmethod
# # #     def ensure_at_least(cls, key: str, value: int) -> None:
# # #         with transaction.atomic():
# # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # #             if obj.seq < value:
# # #                 obj.seq = value
# # #                 obj.save(update_fields=['seq'])


# # # class User(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# # #     first_name = models.CharField(max_length=60)
# # #     last_name = models.CharField(max_length=60)
# # #     email = models.EmailField(unique=True)
# # #     phone = models.CharField(max_length=40, null=True, blank=True)
# # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# # #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# # #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# # #     email_verified = models.BooleanField(default=False)
# # #     phone_verified = models.BooleanField(default=False)
# # #     last_login_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'users'

# # #     def __str__(self) -> str:
# # #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # # class RefreshSession(models.Model):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # #     family_id = models.CharField(max_length=64, db_index=True)
# # #     token_hash = models.CharField(max_length=64, unique=True)
# # #     expires_at = models.DateTimeField(db_index=True)
# # #     revoked_at = models.DateTimeField(null=True, blank=True)
# # #     user_agent = models.TextField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'refresh_sessions'


# # # class School(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# # #     slug = models.CharField(max_length=250, unique=True)
# # #     name = models.CharField(max_length=300, db_index=True)
# # #     initials = models.CharField(max_length=10, null=True, blank=True)
# # #     city = models.CharField(max_length=150, db_index=True)
# # #     state = models.CharField(max_length=150, db_index=True)
# # #     area = models.CharField(max_length=200, default='', blank=True)
# # #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# # #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# # #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# # #     session = models.CharField(max_length=20, default='2027-28')
# # #     description = models.TextField(default='', blank=True)
# # #     hostel = models.BooleanField(default=False)
# # #     rating = models.FloatField(default=0)
# # #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# # #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# # #     fee_max = models.FloatField(default=0)
# # #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# # #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# # #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# # #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# # #     logo = models.TextField(null=True, blank=True)
# # #     pin_recommended = models.BooleanField(default=False)
# # #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# # #     is_main_campus = models.BooleanField(default=True)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     submitted_at = models.DateTimeField(null=True, blank=True)
# # #     verified = models.BooleanField(default=False)
# # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # #     admissions_open = models.BooleanField(default=True)
# # #     international = models.BooleanField(default=False)
# # #     partner = models.BooleanField(default=False)
# # #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# # #     image = models.TextField(null=True, blank=True)
# # #     source_url = models.TextField(null=True, blank=True)
# # #     views = models.IntegerField(null=True, blank=True)
# # #     parent_rating = models.FloatField(null=True, blank=True)
# # #     address = models.TextField(null=True, blank=True)
# # #     lat = models.FloatField(null=True, blank=True)
# # #     lng = models.FloatField(null=True, blank=True)
# # #     founded = models.IntegerField(null=True, blank=True)
# # #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# # #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# # #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# # #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# # #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# # #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# # #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# # #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# # #     medium = models.CharField(max_length=100, null=True, blank=True)
# # #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# # #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # #     application_fee = models.FloatField(null=True, blank=True)
# # #     email = models.CharField(max_length=200, null=True, blank=True)
# # #     website = models.CharField(max_length=300, null=True, blank=True)
# # #     phone = models.CharField(max_length=60, null=True, blank=True)
# # #     awards = ArrayField(models.TextField(), default=list, blank=True)
# # #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}

# # #     mongo_extra = models.JSONField(default=dict, blank=True)


# # #     class Meta:
# # #         db_table = 'schools'
# # #         indexes = [
# # #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# # #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# # #         ]

# # #     def __str__(self) -> str:
# # #         return f'{self.name} ({self.city})'

# # #     def __init__(self, *args, **kwargs):
# # #         super().__init__(*args, **kwargs)
# # #         self._orig = (self.classes, self.fee_min, self.fee_max)

# # #     def fill_derived(self) -> None:
# # #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# # #         if not self.slug:
# # #             self.slug = slug_for(self.name, self.area, self.city)
# # #         if not self.initials:
# # #             self.initials = initials_for(self.name)
# # #         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
# # #             self.class_levels = class_levels_for(self.classes)
# # #         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
# # #             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
# # #         if self.fee_max < self.fee_min:
# # #             self.fee_max = self.fee_min

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('school')
# # #         self.fill_derived()
# # #         super().save(*args, **kwargs)
# # #         self._orig = (self.classes, self.fee_min, self.fee_max)


# # # class Review(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     author = models.CharField(max_length=120)
# # #     role = models.CharField(max_length=40, default='Parent', blank=True)
# # #     rating = models.FloatField()
# # #     title = models.CharField(max_length=200, null=True, blank=True)
# # #     text = models.TextField(default='', blank=True)
# # #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# # #     verified = models.BooleanField(default=False)
# # #     helpful = models.IntegerField(default=0)
# # #     reviewed_on = models.DateTimeField(default=timezone.now)
# # #     source = models.CharField(max_length=80, null=True, blank=True)
# # #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# # #     class Meta:
# # #         db_table = 'reviews'
# # #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('review')
# # #         super().save(*args, **kwargs)


# # # class Facility(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# # #     name = models.CharField(max_length=120)
# # #     description = models.TextField(default='', blank=True)
# # #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# # #     icon = models.TextField(null=True, blank=True)
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'facilities'
# # #         verbose_name_plural = 'facilities'
# # #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('facility')
# # #         super().save(*args, **kwargs)


# # # class Photo(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     url = models.TextField()
# # #     caption = models.CharField(max_length=200, default='', blank=True)
# # #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# # #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# # #     is_cover = models.BooleanField(default=False)
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'photos'
# # #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('photo')
# # #         super().save(*args, **kwargs)


# # # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # # class Institution(TimestampedModel):
# # #     """The brand / trust an owner manages. One per owner."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # #     name = models.CharField(max_length=200)
# # #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# # #     website = models.CharField(max_length=200, null=True, blank=True)
# # #     description = models.TextField(null=True, blank=True)
# # #     founded_year = models.IntegerField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'institutions'

# # #     def __str__(self) -> str:
# # #         return self.name


# # # class SchoolRegistration(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school_name = models.CharField(max_length=160)
# # #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# # #     school_email = models.CharField(max_length=254)
# # #     school_phone = models.CharField(max_length=40)
# # #     website = models.CharField(max_length=300, null=True, blank=True)
# # #     owner_name = models.CharField(max_length=120)
# # #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# # #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# # #     email_verified = models.BooleanField(default=False)
# # #     phone_verified = models.BooleanField(default=False)
# # #     consent_at = models.DateTimeField(null=True, blank=True)
# # #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# # #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # #     state = models.CharField(max_length=100)
# # #     city = models.CharField(max_length=100)
# # #     locality = models.CharField(max_length=150, default='', blank=True)
# # #     address = models.TextField()
# # #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# # #     verified = models.BooleanField(default=False)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# # #     class Meta:
# # #         db_table = 'school_registrations'

# # #     def __str__(self) -> str:
# # #         return f'{self.school_name} ({self.status})'


# # # class Notification(models.Model):
# # #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # #     type = models.CharField(max_length=60)
# # #     title = models.TextField()
# # #     body = models.TextField(default='', blank=True)
# # #     link = models.TextField(null=True, blank=True)
# # #     read_at = models.DateTimeField(null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'notifications'
# # #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # # class Captcha(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     cid = models.CharField(max_length=64, unique=True)
# # #     answer_hash = models.CharField(max_length=128)
# # #     expires_at = models.DateTimeField(db_index=True)
# # #     used_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'captchas'


# # # class SignupVerification(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# # #     target = models.CharField(max_length=254, db_index=True)
# # #     code_hash = models.CharField(max_length=128)
# # #     expires_at = models.DateTimeField()
# # #     attempts = models.IntegerField(default=0)
# # #     verified_at = models.DateTimeField(null=True, blank=True)
# # #     consumed_at = models.DateTimeField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'signup_verifications'


# # # class AuditLog(models.Model):
# # #     """Who did what to which record."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# # #     action = models.CharField(max_length=80, db_index=True)
# # #     target_type = models.CharField(max_length=60)
# # #     target_id = models.CharField(max_length=60)
# # #     meta = models.JSONField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'audit_logs'


# # # class Enquiry(TimestampedModel):
# # #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# # #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     parent_name = models.CharField(max_length=120)
# # #     email = models.CharField(max_length=254, null=True, blank=True)
# # #     phone = models.CharField(max_length=40)
# # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # #     message = models.TextField(default='', blank=True)
# # #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# # #     class Meta:
# # #         db_table = 'enquiries'
# # #         verbose_name_plural = 'enquiries'

# # #     def __str__(self) -> str:
# # #         return f'{self.parent_name} -> {self.school_id}'


# # # class Admission(TimestampedModel):
# # #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# # #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# # #     student_name = models.CharField(max_length=100)
# # #     dob = models.DateField()
# # #     gender = models.CharField(max_length=10)
# # #     class_applying = models.CharField(max_length=40)
# # #     session = models.CharField(max_length=20, default='', blank=True)
# # #     previous_school = models.CharField(max_length=160, default='', blank=True)
# # #     guardian_name = models.CharField(max_length=100)
# # #     relation = models.CharField(max_length=20)
# # #     phone = models.CharField(max_length=20)
# # #     email = models.CharField(max_length=254)
# # #     address = models.TextField()
# # #     message = models.TextField(default='', blank=True)
# # #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# # #     review_note = models.TextField(default='', blank=True)
# # #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# # #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# # #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# # #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# # #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# # #     paid_at = models.DateTimeField(null=True, blank=True)

# # #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# # #     class Meta:
# # #         db_table = 'admissions'
# # #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# # #     def save(self, *args, **kwargs):
# # #         if not self.reference or not self.slug:
# # #             for _ in range(20):
# # #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# # #                 ref = f'GG-{timezone.now().year}-{token}'
# # #                 if not Admission.objects.filter(reference=ref).exists():
# # #                     break
# # #             self.reference = self.reference or ref
# # #             if not self.slug:
# # #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# # #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# # #         super().save(*args, **kwargs)

# # #     def __str__(self) -> str:
# # #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # # class Payment(TimestampedModel):
# # #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# # #     amount = models.IntegerField()
# # #     method = models.CharField(max_length=20)
# # #     status = models.CharField(max_length=10, default='success')
# # #     transaction_id = models.CharField(max_length=30, unique=True)
# # #     receipt_no = models.CharField(max_length=30, unique=True)
# # #     paid_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'admission_payments'

# # #     def __str__(self) -> str:
# # #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # # class AdmissionFile(TimestampedModel):
# # #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# # #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# # #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# # #     file_name = models.CharField(max_length=120)
# # #     content_type = models.CharField(max_length=60)
# # #     size = models.IntegerField()
# # #     data = models.BinaryField(editable=False)

# # #     class Meta:
# # #         db_table = 'admission_files'

# # #     def __str__(self) -> str:
# # #         return f'{self.kind}: {self.file_name}'


# # # class StoredImage(TimestampedModel):
# # #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# # #     and served at /api/media/<id>."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     file_name = models.CharField(max_length=120)
# # #     content_type = models.CharField(max_length=40)
# # #     size = models.IntegerField()
# # #     folder = models.CharField(max_length=200, default='', blank=True)
# # #     data = models.BinaryField(editable=False)

# # #     class Meta:
# # #         db_table = 'stored_images'

# # #     def __str__(self) -> str:
# # #         return self.file_name


# # # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # # class HomeSection(TimestampedModel):
# # #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# # #     id = models.AutoField(primary_key=True)
# # #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# # #     title = models.CharField(max_length=120)
# # #     is_active = models.BooleanField(default=True)
# # #     start_at = models.DateTimeField(null=True, blank=True)
# # #     end_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'home_sections_admin'
# # #         ordering = ['key']

# # #     def __str__(self) -> str:
# # #         return self.title

# # #     def is_live(self, now=None) -> bool:
# # #         now = now or timezone.now()
# # #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # # class HomeSectionItem(models.Model):
# # #     id = models.AutoField(primary_key=True)
# # #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'home_section_items'
# # #         ordering = ['sort_order', 'id']
# # #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # # class SiteSetting(models.Model):
# # #     """Limits, feature flags and the maintenance banner (key/value)."""
# # #     key = models.CharField(max_length=60, primary_key=True)
# # #     value = models.TextField(blank=True, default='')
# # #     note = models.CharField(max_length=200, blank=True, default='')

# # #     class Meta:
# # #         db_table = 'site_settings'

# # #     def __str__(self) -> str:
# # #         return self.key


# # # from django.db.models.signals import post_delete  # noqa: E402
# # # from django.dispatch import receiver  # noqa: E402


# # # @receiver(post_delete, sender=Photo)
# # # def photo_deleted(sender, instance, **kwargs):
# # #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# # #     school = School.objects.filter(pk=instance.school_id).first()
# # #     if school:
# # #         changed = False
# # #         if school.image == instance.url:
# # #             school.image, changed = None, True
# # #         if school.logo == instance.url:
# # #             school.logo, changed = None, True
# # #         if instance.url in (school.gallery or []):
# # #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# # #         if changed:
# # #             school.save()
# # #     if instance.file_id and instance.file_id.startswith('db:'):
# # #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # # class ClassFee(models.Model):
# # #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# # #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# # #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# # #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# # #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# # #     admissions_open = models.BooleanField(default=True)
# # #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# # #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# # #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# # #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_class_fees'
# # #         ordering = ['session', 'sort_order', 'id']

# # #     def __str__(self) -> str:
# # #         return f'{self.class_name} ({self.session})'


# # # class SchoolResource(models.Model):
# # #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# # #     title = models.CharField(max_length=150)
# # #     description = models.CharField(max_length=200, blank=True, default='')
# # #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_resources'
# # #         ordering = ['sort_order', 'id']


# # # class SchoolResult(models.Model):
# # #     """School Results block (board exam performance)."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# # #     year = models.PositiveSmallIntegerField(default=2025)
# # #     board = models.CharField(max_length=40, default='CBSE')
# # #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# # #     pass_percent = models.FloatField(default=0)
# # #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# # #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# # #     class Meta:
# # #         db_table = 'school_results'
# # #         ordering = ['-year', 'level', 'id']


# # # class SchoolVideo(models.Model):
# # #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# # #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# # #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_videos'
# # #         ordering = ['sort_order', 'id']

# # #     def save(self, *args, **kwargs):
# # #         import re
# # #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# # #         if m_:
# # #             self.youtube_id = m_.group(1)
# # #         super().save(*args, **kwargs)






























































# # """
# # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # Mongo -> Postgres mapping rules (so nothing is lost):
# #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# #   * `schoolId` numbers become real foreign keys (column `school_id`).
# #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # """
# # import secrets

# # from django.contrib.postgres.fields import ArrayField
# # from django.db import models, transaction
# # from django.utils import timezone

# # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # Preserve additional MongoDB fields without losing their original structure.
# # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# #                     'Safety', 'Activities', 'Other']
# # ROLES = ['parent', 'school_owner', 'admin']
# # USER_STATUSES = ['active', 'suspended', 'deleted']


# # def new_oid() -> str:
# #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# #     return secrets.token_hex(12)


# # def choices(values):
# #     return [(v, v) for v in values]


# # class TimestampedModel(models.Model):
# #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         abstract = True

# #     def save(self, *args, **kwargs):
# #         self.updated_at = timezone.now()
# #         if kwargs.get('update_fields') is not None:
# #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# #         super().save(*args, **kwargs)


# # class Counter(models.Model):
# #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# #     key = models.CharField(max_length=40, primary_key=True)
# #     seq = models.BigIntegerField(default=0)

# #     class Meta:
# #         db_table = 'counters'

# #     @classmethod
# #     def next(cls, key: str) -> int:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             obj.seq += 1
# #             obj.save(update_fields=['seq'])
# #             return obj.seq

# #     @classmethod
# #     def ensure_at_least(cls, key: str, value: int) -> None:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             if obj.seq < value:
# #                 obj.seq = value
# #                 obj.save(update_fields=['seq'])


# # class User(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# #     first_name = models.CharField(max_length=60)
# #     last_name = models.CharField(max_length=60)
# #     email = models.EmailField(unique=True)
# #     phone = models.CharField(max_length=40, null=True, blank=True)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     last_login_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'users'

# #     def __str__(self) -> str:
# #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # class RefreshSession(models.Model):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     family_id = models.CharField(max_length=64, db_index=True)
# #     token_hash = models.CharField(max_length=64, unique=True)
# #     expires_at = models.DateTimeField(db_index=True)
# #     revoked_at = models.DateTimeField(null=True, blank=True)
# #     user_agent = models.TextField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'refresh_sessions'


# # class SchoolOwner(TimestampedModel):
# #     """The person / company behind one or more schools (a "vendor"). ADMIN-ONLY data: it is never put in the public API,
# #     so it can not appear on the listing or profile pages. Not the same as School.owner (that is a website login account)."""
# #     name = models.CharField('Owner name', max_length=150, db_index=True)
# #     email = models.EmailField('Email', unique=True)
# #     phone = models.CharField('Phone number', max_length=40, blank=True, default='')
# #     designation = models.CharField('Designation', max_length=120, blank=True, default='', help_text='e.g. Director, Chairman, Principal, Trustee')
# #     vendor_name = models.CharField('Vendor name', max_length=200, blank=True, default='', db_index=True, help_text='Company / trust / society name')
# #     notes = models.TextField('Private notes', blank=True, default='')

# #     class Meta:
# #         db_table = 'school_owners'
# #         ordering = ['name']
# #         verbose_name = 'school owner (vendor)'
# #         verbose_name_plural = 'school owners (vendors)'

# #     def save(self, *args, **kwargs):
# #         self.email = (self.email or '').strip().lower()
# #         super().save(*args, **kwargs)

# #     def __str__(self) -> str:  # always 3 parts, the admin form's live card splits on " — "
# #         return f'{self.name} — {self.vendor_name or "no vendor name"} — {self.email}'


# # class School(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# #     slug = models.CharField(max_length=250, unique=True)
# #     name = models.CharField(max_length=300, db_index=True)
# #     initials = models.CharField(max_length=10, null=True, blank=True)
# #     city = models.CharField(max_length=150, db_index=True)
# #     state = models.CharField(max_length=150, db_index=True)
# #     area = models.CharField(max_length=200, default='', blank=True)
# #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# #     session = models.CharField(max_length=20, default='2027-28')
# #     description = models.TextField(default='', blank=True)
# #     hostel = models.BooleanField(default=False)
# #     rating = models.FloatField(default=0)
# #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# #     fee_max = models.FloatField(default=0)
# #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# #     logo = models.TextField(null=True, blank=True)
# #     pin_recommended = models.BooleanField(default=False)
# #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# #     is_main_campus = models.BooleanField(default=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     submitted_at = models.DateTimeField(null=True, blank=True)
# #     verified = models.BooleanField(default=False)
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     vendor = models.ForeignKey('SchoolOwner', null=True, blank=True, on_delete=models.SET_NULL, related_name='schools', db_column='vendor_id',
# #                                verbose_name='School owner (vendor)', help_text='Admin-only. Never shown on the listing or profile pages.')
# #     admissions_open = models.BooleanField(default=True)
# #     international = models.BooleanField(default=False)
# #     partner = models.BooleanField(default=False)
# #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# #     image = models.TextField(null=True, blank=True)
# #     source_url = models.TextField(null=True, blank=True)
# #     views = models.IntegerField(null=True, blank=True)
# #     parent_rating = models.FloatField(null=True, blank=True)
# #     address = models.TextField(null=True, blank=True)
# #     lat = models.FloatField(null=True, blank=True)
# #     lng = models.FloatField(null=True, blank=True)
# #     founded = models.IntegerField(null=True, blank=True)
# #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# #     medium = models.CharField(max_length=100, null=True, blank=True)
# #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     application_fee = models.FloatField(null=True, blank=True)
# #     email = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     phone = models.CharField(max_length=60, null=True, blank=True)
# #     awards = ArrayField(models.TextField(), default=list, blank=True)
# #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}
# #     faqs = models.JSONField(default=list, blank=True, help_text='[{q, a}] shown in the FAQs section above the automatic answers')
# #     documents_required = ArrayField(models.CharField(max_length=120), default=list, blank=True)
# #     documents_optional = ArrayField(models.CharField(max_length=120), default=list, blank=True)
# #     admission_steps = ArrayField(models.TextField(), default=list, blank=True)
# #     # --- imported / scraped profile fields ---
# #     locality = models.CharField(max_length=200, default='', blank=True)
# #     pincode = models.CharField(max_length=12, default='', blank=True)
# #     social = models.JSONField(default=dict, blank=True, help_text='{facebook, instagram, youtube, x, linkedin}')
# #     affiliation_no = models.CharField(max_length=60, default='', blank=True)
# #     school_timing = models.CharField(max_length=100, default='', blank=True)
# #     student_count = models.IntegerField(null=True, blank=True)
# #     teacher_count = models.IntegerField(null=True, blank=True)
# #     about = models.TextField(default='', blank=True, help_text='Long "About us" text shown on the profile')
# #     fees_note = models.TextField(default='', blank=True, help_text='Note under the Fee Structure table. Leave empty to show the standard "approximate fees" message. {session} is replaced by the selected session.')

# #     mongo_extra = models.JSONField(default=dict, blank=True)


# #     class Meta:
# #         db_table = 'schools'
# #         indexes = [
# #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# #         ]

# #     def __str__(self) -> str:
# #         return f'{self.name} ({self.city})'

# #     def __init__(self, *args, **kwargs):
# #         super().__init__(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)
# #         self._orig_slug = self.slug



# #     def clean(self):
# #         from django.core.exceptions import ValidationError
# #         from .states import normalize_state
# #         if self.state and not normalize_state(self.state):
# #             raise ValidationError({'state': f'"{self.state}" is not a recognised Indian state or union territory.'})
        
# #     def fill_derived(self) -> None:
# #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# #         from .states import clean_text, normalize_state
# #         if self.state:  # one spelling per state
# #             self.state = normalize_state(self.state) or clean_text(self.state)
# #         if not self.slug:
# #             self.slug = slug_for(self.name, self.area, self.city)
# #         if not self.initials:
# #             self.initials = initials_for(self.name)
# #         # ...rest of the method unchanged

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('school')
# #         old_slug = None if self._state.adding else getattr(self, '_orig_slug', None)
# #         self.fill_derived()
# #         super().save(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)
# #         if old_slug and self.slug and old_slug != self.slug:  # keep the old public URL alive with a permanent redirect
# #             SlugRedirect.objects.filter(old_slug=self.slug).delete()  # never redirect away from a live URL (no loops)
# #             SlugRedirect.objects.update_or_create(old_slug=old_slug, defaults={'school_id': self.pk})
# #         self._orig_slug = self.slug  # always remember the saved slug (also for objects created in this same process)

# # class Review(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     author = models.CharField(max_length=120)
# #     role = models.CharField(max_length=40, default='Parent', blank=True)
# #     rating = models.FloatField()
# #     title = models.CharField(max_length=200, null=True, blank=True)
# #     text = models.TextField(default='', blank=True)
# #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# #     verified = models.BooleanField(default=False)
# #     helpful = models.IntegerField(default=0)
# #     reviewed_on = models.DateTimeField(default=timezone.now)
# #     source = models.CharField(max_length=80, null=True, blank=True)
# #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# #     class Meta:
# #         db_table = 'reviews'
# #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('review')
# #         super().save(*args, **kwargs)


# # class Facility(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# #     name = models.CharField(max_length=120)
# #     description = models.TextField(default='', blank=True)
# #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# #     icon = models.TextField(null=True, blank=True)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'facilities'
# #         verbose_name_plural = 'facilities'
# #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('facility')
# #         super().save(*args, **kwargs)


# # class Photo(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     url = models.TextField()
# #     caption = models.CharField(max_length=200, default='', blank=True)
# #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# #     is_cover = models.BooleanField(default=False)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'photos'
# #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('photo')
# #         super().save(*args, **kwargs)


# # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # class Institution(TimestampedModel):
# #     """The brand / trust an owner manages. One per owner."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     name = models.CharField(max_length=200)
# #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=200, null=True, blank=True)
# #     description = models.TextField(null=True, blank=True)
# #     founded_year = models.IntegerField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'institutions'

# #     def __str__(self) -> str:
# #         return self.name


# # class SchoolRegistration(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school_name = models.CharField(max_length=160)
# #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# #     school_email = models.CharField(max_length=254)
# #     school_phone = models.CharField(max_length=40)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     owner_name = models.CharField(max_length=120)
# #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     consent_at = models.DateTimeField(null=True, blank=True)
# #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     state = models.CharField(max_length=100)
# #     city = models.CharField(max_length=100)
# #     locality = models.CharField(max_length=150, default='', blank=True)
# #     address = models.TextField()
# #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# #     verified = models.BooleanField(default=False)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# #     class Meta:
# #         db_table = 'school_registrations'

# #     def __str__(self) -> str:
# #         return f'{self.school_name} ({self.status})'


# # class Notification(models.Model):
# #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     type = models.CharField(max_length=60)
# #     title = models.TextField()
# #     body = models.TextField(default='', blank=True)
# #     link = models.TextField(null=True, blank=True)
# #     read_at = models.DateTimeField(null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'notifications'
# #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # class Captcha(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     cid = models.CharField(max_length=64, unique=True)
# #     answer_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField(db_index=True)
# #     used_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'captchas'


# # class SignupVerification(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# #     target = models.CharField(max_length=254, db_index=True)
# #     code_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField()
# #     attempts = models.IntegerField(default=0)
# #     verified_at = models.DateTimeField(null=True, blank=True)
# #     consumed_at = models.DateTimeField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)

# #     class Meta:
# #         db_table = 'signup_verifications'


# # class AuditLog(models.Model):
# #     """Who did what to which record."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# #     action = models.CharField(max_length=80, db_index=True)
# #     target_type = models.CharField(max_length=60)
# #     target_id = models.CharField(max_length=60)
# #     meta = models.JSONField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'audit_logs'


# # class Enquiry(TimestampedModel):
# #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     parent_name = models.CharField(max_length=120)
# #     email = models.CharField(max_length=254, null=True, blank=True)
# #     phone = models.CharField(max_length=40)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# #     class Meta:
# #         db_table = 'enquiries'
# #         verbose_name_plural = 'enquiries'

# #     def __str__(self) -> str:
# #         return f'{self.parent_name} -> {self.school_id}'


# # class Admission(TimestampedModel):
# #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# #     student_name = models.CharField(max_length=100)
# #     dob = models.DateField()
# #     gender = models.CharField(max_length=10)
# #     class_applying = models.CharField(max_length=40)
# #     session = models.CharField(max_length=20, default='', blank=True)
# #     previous_school = models.CharField(max_length=160, default='', blank=True)
# #     guardian_name = models.CharField(max_length=100)
# #     relation = models.CharField(max_length=20)
# #     phone = models.CharField(max_length=20)
# #     email = models.CharField(max_length=254)
# #     address = models.TextField()
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# #     review_note = models.TextField(default='', blank=True)
# #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# #     paid_at = models.DateTimeField(null=True, blank=True)

# #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# #     class Meta:
# #         db_table = 'admissions'
# #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# #     def save(self, *args, **kwargs):
# #         if not self.reference or not self.slug:
# #             for _ in range(20):
# #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# #                 ref = f'GG-{timezone.now().year}-{token}'
# #                 if not Admission.objects.filter(reference=ref).exists():
# #                     break
# #             self.reference = self.reference or ref
# #             if not self.slug:
# #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# #         super().save(*args, **kwargs)

# #     def __str__(self) -> str:
# #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # class Payment(TimestampedModel):
# #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# #     amount = models.IntegerField()
# #     method = models.CharField(max_length=20)
# #     status = models.CharField(max_length=10, default='success')
# #     transaction_id = models.CharField(max_length=30, unique=True)
# #     receipt_no = models.CharField(max_length=30, unique=True)
# #     paid_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'admission_payments'

# #     def __str__(self) -> str:
# #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # class AdmissionFile(TimestampedModel):
# #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=60)
# #     size = models.IntegerField()
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'admission_files'

# #     def __str__(self) -> str:
# #         return f'{self.kind}: {self.file_name}'


# # class StoredImage(TimestampedModel):
# #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# #     and served at /api/media/<id>."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=40)
# #     size = models.IntegerField()
# #     folder = models.CharField(max_length=200, default='', blank=True)
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'stored_images'

# #     def __str__(self) -> str:
# #         return self.file_name


# # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # class HomeSection(TimestampedModel):
# #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# #     id = models.AutoField(primary_key=True)
# #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# #     title = models.CharField(max_length=120)
# #     is_active = models.BooleanField(default=True)
# #     start_at = models.DateTimeField(null=True, blank=True)
# #     end_at = models.DateTimeField(null=True, blank=True)
# #     sort_order = models.IntegerField(default=0, help_text='Lower number = higher on the home page')

# #     class Meta:
# #         db_table = 'home_sections_admin'
# #         ordering = ['sort_order', 'key']

# #     def __str__(self) -> str:
# #         return self.title

# #     def is_live(self, now=None) -> bool:
# #         now = now or timezone.now()
# #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # class HomeSectionItem(models.Model):
# #     id = models.AutoField(primary_key=True)
# #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'home_section_items'
# #         ordering = ['sort_order', 'id']
# #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # class SiteSetting(models.Model):
# #     """Limits, feature flags and the maintenance banner (key/value)."""
# #     key = models.CharField(max_length=60, primary_key=True)
# #     value = models.TextField(blank=True, default='')
# #     note = models.CharField(max_length=200, blank=True, default='')

# #     class Meta:
# #         db_table = 'site_settings'

# #     def __str__(self) -> str:
# #         return self.key


# # from django.db.models.signals import post_delete  # noqa: E402
# # from django.dispatch import receiver  # noqa: E402


# # @receiver(post_delete, sender=Photo)
# # def photo_deleted(sender, instance, **kwargs):
# #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# #     school = School.objects.filter(pk=instance.school_id).first()
# #     if school:
# #         changed = False
# #         if school.image == instance.url:
# #             school.image, changed = None, True
# #         if school.logo == instance.url:
# #             school.logo, changed = None, True
# #         if instance.url in (school.gallery or []):
# #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# #         if changed:
# #             school.save()
# #     if instance.file_id and instance.file_id.startswith('db:'):
# #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # class ClassFee(models.Model):
# #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# #     admissions_open = models.BooleanField(default=True)
# #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# #     one_time_fee = models.FloatField(default=0, blank=True, help_text='Admission / one-time charges in rupees. 0 = none.')
# #     first_year_total = models.FloatField(default=0, blank=True, help_text='Total payable in the first year. 0 = not shown.')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_class_fees'
# #         ordering = ['session', 'sort_order', 'id']

# #     def __str__(self) -> str:
# #         return f'{self.class_name} ({self.session})'











# # class SchoolResource(models.Model):
# #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# #     title = models.CharField(max_length=150)
# #     description = models.CharField(max_length=200, blank=True, default='')
# #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_resources'
# #         ordering = ['sort_order', 'id']


# # class SchoolResult(models.Model):
# #     """School Results block (board exam performance)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# #     year = models.PositiveSmallIntegerField(default=2025)
# #     board = models.CharField(max_length=40, default='CBSE')
# #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# #     pass_percent = models.FloatField(default=0)
# #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# #     class Meta:
# #         db_table = 'school_results'
# #         ordering = ['-year', 'level', 'id']


# # class SchoolVideo(models.Model):
# #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_videos'
# #         ordering = ['sort_order', 'id']

# #     def save(self, *args, **kwargs):
# #         import re
# #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# #         if m_:
# #             self.youtube_id = m_.group(1)
# #         super().save(*args, **kwargs)


# # class ImportBatch(models.Model):
# #     """One bulk import (history + undo). `created_ids` are deleted on undo; `updated` holds the old values of filled fields."""
# #     id = models.AutoField(primary_key=True)
# #     created_at = models.DateTimeField(default=timezone.now)
# #     by = models.CharField(max_length=150, blank=True, default='')
# #     filename = models.CharField(max_length=300, blank=True, default='')
# #     status_used = models.CharField(max_length=20, default='pending')
# #     created = models.IntegerField(default=0)
# #     updated_count = models.IntegerField(default=0)
# #     skipped = models.IntegerField(default=0)
# #     created_ids = ArrayField(models.IntegerField(), default=list, blank=True)
# #     updated = models.JSONField(default=dict, blank=True)       # {"school_id": {"fields": {name: old}, "kinds": ["class_fees", ...]}}
# #     skipped_rows = models.JSONField(default=list, blank=True)  # [[row, name, reason]]
# #     undone_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'import_batches'
# #         ordering = ['-created_at']

# #     def __str__(self) -> str:
# #         return f'Import #{self.pk} ({self.created_at:%d %b %Y %H:%M})'



# # # ----------------------------------------------------------------------------- Dynamic SEO metadata
# # class SeoTemplate(models.Model):
# #     """Reusable title / meta-description template, e.g. "{school_name} in {city}, {state} | GurukulGateway"."""
# #     id = models.AutoField(primary_key=True)
# #     name = models.CharField(max_length=120)
# #     page_type = models.CharField(max_length=30, default='school_profile', choices=[('school_profile', 'School profile page')])
# #     title_template = models.TextField()
# #     description_template = models.TextField()
# #     scope = models.JSONField(default=dict, blank=True, help_text='Which schools it applies to: any of state, city, type, board. Empty = every school.')
# #     priority = models.IntegerField(default=0, help_text='Higher wins when several scoped templates match')
# #     is_default = models.BooleanField(default=False, help_text='The template used for every school no other template matches')
# #     active = models.BooleanField(default=True)
# #     created_by = models.CharField(max_length=150, blank=True, default='')
# #     updated_by = models.CharField(max_length=150, blank=True, default='')
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'seo_templates'
# #         ordering = ['-is_default', '-priority', 'name']

# #     def __str__(self) -> str:
# #         return self.name


# # class SeoSetting(models.Model):
# #     """Per-school SEO choices. Kept apart from the School row so profile data is never touched."""
# #     school = models.OneToOneField(School, on_delete=models.CASCADE, related_name='seo', db_column='school_id')
# #     title_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='title_template_id')
# #     description_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='description_template_id')
# #     noindex = models.BooleanField(default=False, help_text='Hide this school page from Google (robots noindex) and from the sitemap')
# #     canonical_override = models.CharField(max_length=500, blank=True, default='')
# #     og_image_override = models.CharField(max_length=500, blank=True, default='')
# #     title_override_enabled = models.BooleanField(default=False)
# #     title_override = models.CharField(max_length=300, blank=True, default='')
# #     description_override_enabled = models.BooleanField(default=False)
# #     description_override = models.TextField(blank=True, default='')
# #     updated_by = models.CharField(max_length=150, blank=True, default='')
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'seo_settings'

# #     def __str__(self) -> str:
# #         return f'SEO for {self.school_id}'


# # class SeoVersion(models.Model):
# #     """History: the values before and after every change, who did it and when. One batch_id per bulk operation."""
# #     id = models.AutoField(primary_key=True)
# #     kind = models.CharField(max_length=10, choices=[('school', 'school'), ('template', 'template')])
# #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='template_id')
# #     batch_id = models.CharField(max_length=36, db_index=True)
# #     action = models.CharField(max_length=40)
# #     old_values = models.JSONField(default=dict, blank=True)
# #     new_values = models.JSONField(default=dict, blank=True)
# #     meta = models.JSONField(default=dict, blank=True)
# #     actor = models.CharField(max_length=150, blank=True, default='')
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'seo_versions'
# #         ordering = ['-created_at', '-id']
# #         indexes = [models.Index(fields=['school', '-created_at'], name='seo_ver_school_idx')]

# #     def __str__(self) -> str:
# #         return f'{self.kind} {self.action} #{self.pk}'


# # class SlugRedirect(models.Model):
# #     """Old public URL of a school whose slug was changed: /schools/<old_slug> redirects (301) to the school's current URL."""
# #     old_slug = models.CharField(max_length=250, unique=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'slug_redirects'

# #     def __str__(self) -> str:
# #         return f'{self.old_slug} -> {self.school_id}'













# # # """
# # # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # # Mongo -> Postgres mapping rules (so nothing is lost):
# # #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# # #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# # #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# # #   * `schoolId` numbers become real foreign keys (column `school_id`).
# # #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# # #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # # """
# # # import secrets

# # # from django.contrib.postgres.fields import ArrayField
# # # from django.db import models, transaction
# # # from django.utils import timezone

# # # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # # Preserve additional MongoDB fields without losing their original structure.
# # # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# # #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# # #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# # #                     'Safety', 'Activities', 'Other']
# # # ROLES = ['parent', 'school_owner', 'admin']
# # # USER_STATUSES = ['active', 'suspended', 'deleted']


# # # def new_oid() -> str:
# # #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# # #     return secrets.token_hex(12)


# # # def choices(values):
# # #     return [(v, v) for v in values]


# # # class TimestampedModel(models.Model):
# # #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         abstract = True

# # #     def save(self, *args, **kwargs):
# # #         self.updated_at = timezone.now()
# # #         if kwargs.get('update_fields') is not None:
# # #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# # #         super().save(*args, **kwargs)


# # # class Counter(models.Model):
# # #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# # #     key = models.CharField(max_length=40, primary_key=True)
# # #     seq = models.BigIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'counters'

# # #     @classmethod
# # #     def next(cls, key: str) -> int:
# # #         with transaction.atomic():
# # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # #             obj.seq += 1
# # #             obj.save(update_fields=['seq'])
# # #             return obj.seq

# # #     @classmethod
# # #     def ensure_at_least(cls, key: str, value: int) -> None:
# # #         with transaction.atomic():
# # #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# # #             if obj.seq < value:
# # #                 obj.seq = value
# # #                 obj.save(update_fields=['seq'])


# # # class User(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# # #     first_name = models.CharField(max_length=60)
# # #     last_name = models.CharField(max_length=60)
# # #     email = models.EmailField(unique=True)
# # #     phone = models.CharField(max_length=40, null=True, blank=True)
# # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# # #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# # #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# # #     email_verified = models.BooleanField(default=False)
# # #     phone_verified = models.BooleanField(default=False)
# # #     last_login_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'users'

# # #     def __str__(self) -> str:
# # #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # # class RefreshSession(models.Model):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # #     family_id = models.CharField(max_length=64, db_index=True)
# # #     token_hash = models.CharField(max_length=64, unique=True)
# # #     expires_at = models.DateTimeField(db_index=True)
# # #     revoked_at = models.DateTimeField(null=True, blank=True)
# # #     user_agent = models.TextField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)
# # #     updated_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'refresh_sessions'


# # # class School(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# # #     slug = models.CharField(max_length=250, unique=True)
# # #     name = models.CharField(max_length=300, db_index=True)
# # #     initials = models.CharField(max_length=10, null=True, blank=True)
# # #     city = models.CharField(max_length=150, db_index=True)
# # #     state = models.CharField(max_length=150, db_index=True)
# # #     area = models.CharField(max_length=200, default='', blank=True)
# # #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# # #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# # #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# # #     session = models.CharField(max_length=20, default='2027-28')
# # #     description = models.TextField(default='', blank=True)
# # #     hostel = models.BooleanField(default=False)
# # #     rating = models.FloatField(default=0)
# # #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# # #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# # #     fee_max = models.FloatField(default=0)
# # #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# # #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# # #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# # #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# # #     logo = models.TextField(null=True, blank=True)
# # #     pin_recommended = models.BooleanField(default=False)
# # #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# # #     is_main_campus = models.BooleanField(default=True)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     submitted_at = models.DateTimeField(null=True, blank=True)
# # #     verified = models.BooleanField(default=False)
# # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # #     admissions_open = models.BooleanField(default=True)
# # #     international = models.BooleanField(default=False)
# # #     partner = models.BooleanField(default=False)
# # #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# # #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# # #     image = models.TextField(null=True, blank=True)
# # #     source_url = models.TextField(null=True, blank=True)
# # #     views = models.IntegerField(null=True, blank=True)
# # #     parent_rating = models.FloatField(null=True, blank=True)
# # #     address = models.TextField(null=True, blank=True)
# # #     lat = models.FloatField(null=True, blank=True)
# # #     lng = models.FloatField(null=True, blank=True)
# # #     founded = models.IntegerField(null=True, blank=True)
# # #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# # #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# # #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# # #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# # #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# # #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# # #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# # #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# # #     medium = models.CharField(max_length=100, null=True, blank=True)
# # #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# # #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# # #     application_fee = models.FloatField(null=True, blank=True)
# # #     email = models.CharField(max_length=200, null=True, blank=True)
# # #     website = models.CharField(max_length=300, null=True, blank=True)
# # #     phone = models.CharField(max_length=60, null=True, blank=True)
# # #     awards = ArrayField(models.TextField(), default=list, blank=True)
# # #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}

# # #     mongo_extra = models.JSONField(default=dict, blank=True)


# # #     class Meta:
# # #         db_table = 'schools'
# # #         indexes = [
# # #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# # #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# # #         ]

# # #     def __str__(self) -> str:
# # #         return f'{self.name} ({self.city})'

# # #     def __init__(self, *args, **kwargs):
# # #         super().__init__(*args, **kwargs)
# # #         self._orig = (self.classes, self.fee_min, self.fee_max)

# # #     def fill_derived(self) -> None:
# # #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# # #         if not self.slug:
# # #             self.slug = slug_for(self.name, self.area, self.city)
# # #         if not self.initials:
# # #             self.initials = initials_for(self.name)
# # #         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
# # #             self.class_levels = class_levels_for(self.classes)
# # #         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
# # #             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
# # #         if self.fee_max < self.fee_min:
# # #             self.fee_max = self.fee_min

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('school')
# # #         self.fill_derived()
# # #         super().save(*args, **kwargs)
# # #         self._orig = (self.classes, self.fee_min, self.fee_max)


# # # class Review(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     author = models.CharField(max_length=120)
# # #     role = models.CharField(max_length=40, default='Parent', blank=True)
# # #     rating = models.FloatField()
# # #     title = models.CharField(max_length=200, null=True, blank=True)
# # #     text = models.TextField(default='', blank=True)
# # #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# # #     verified = models.BooleanField(default=False)
# # #     helpful = models.IntegerField(default=0)
# # #     reviewed_on = models.DateTimeField(default=timezone.now)
# # #     source = models.CharField(max_length=80, null=True, blank=True)
# # #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# # #     class Meta:
# # #         db_table = 'reviews'
# # #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('review')
# # #         super().save(*args, **kwargs)


# # # class Facility(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# # #     name = models.CharField(max_length=120)
# # #     description = models.TextField(default='', blank=True)
# # #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# # #     icon = models.TextField(null=True, blank=True)
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'facilities'
# # #         verbose_name_plural = 'facilities'
# # #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('facility')
# # #         super().save(*args, **kwargs)


# # # class Photo(TimestampedModel):
# # #     id = models.IntegerField(primary_key=True)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     url = models.TextField()
# # #     caption = models.CharField(max_length=200, default='', blank=True)
# # #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# # #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# # #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# # #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# # #     is_cover = models.BooleanField(default=False)
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'photos'
# # #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# # #     def save(self, *args, **kwargs):
# # #         if self._state.adding and self.id is None:
# # #             self.id = Counter.next('photo')
# # #         super().save(*args, **kwargs)


# # # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # # class Institution(TimestampedModel):
# # #     """The brand / trust an owner manages. One per owner."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # #     name = models.CharField(max_length=200)
# # #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# # #     website = models.CharField(max_length=200, null=True, blank=True)
# # #     description = models.TextField(null=True, blank=True)
# # #     founded_year = models.IntegerField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'institutions'

# # #     def __str__(self) -> str:
# # #         return self.name


# # # class SchoolRegistration(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school_name = models.CharField(max_length=160)
# # #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# # #     school_email = models.CharField(max_length=254)
# # #     school_phone = models.CharField(max_length=40)
# # #     website = models.CharField(max_length=300, null=True, blank=True)
# # #     owner_name = models.CharField(max_length=120)
# # #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# # #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# # #     email_verified = models.BooleanField(default=False)
# # #     phone_verified = models.BooleanField(default=False)
# # #     consent_at = models.DateTimeField(null=True, blank=True)
# # #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# # #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# # #     state = models.CharField(max_length=100)
# # #     city = models.CharField(max_length=100)
# # #     locality = models.CharField(max_length=150, default='', blank=True)
# # #     address = models.TextField()
# # #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# # #     verified = models.BooleanField(default=False)
# # #     review_note = models.TextField(null=True, blank=True)
# # #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# # #     reviewed_at = models.DateTimeField(null=True, blank=True)
# # #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# # #     class Meta:
# # #         db_table = 'school_registrations'

# # #     def __str__(self) -> str:
# # #         return f'{self.school_name} ({self.status})'


# # # class Notification(models.Model):
# # #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# # #     type = models.CharField(max_length=60)
# # #     title = models.TextField()
# # #     body = models.TextField(default='', blank=True)
# # #     link = models.TextField(null=True, blank=True)
# # #     read_at = models.DateTimeField(null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'notifications'
# # #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # # class Captcha(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     cid = models.CharField(max_length=64, unique=True)
# # #     answer_hash = models.CharField(max_length=128)
# # #     expires_at = models.DateTimeField(db_index=True)
# # #     used_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'captchas'


# # # class SignupVerification(TimestampedModel):
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# # #     target = models.CharField(max_length=254, db_index=True)
# # #     code_hash = models.CharField(max_length=128)
# # #     expires_at = models.DateTimeField()
# # #     attempts = models.IntegerField(default=0)
# # #     verified_at = models.DateTimeField(null=True, blank=True)
# # #     consumed_at = models.DateTimeField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'signup_verifications'


# # # class AuditLog(models.Model):
# # #     """Who did what to which record."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# # #     action = models.CharField(max_length=80, db_index=True)
# # #     target_type = models.CharField(max_length=60)
# # #     target_id = models.CharField(max_length=60)
# # #     meta = models.JSONField(null=True, blank=True)
# # #     ip = models.CharField(max_length=64, null=True, blank=True)
# # #     created_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'audit_logs'


# # # class Enquiry(TimestampedModel):
# # #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# # #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     parent_name = models.CharField(max_length=120)
# # #     email = models.CharField(max_length=254, null=True, blank=True)
# # #     phone = models.CharField(max_length=40)
# # #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# # #     message = models.TextField(default='', blank=True)
# # #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# # #     class Meta:
# # #         db_table = 'enquiries'
# # #         verbose_name_plural = 'enquiries'

# # #     def __str__(self) -> str:
# # #         return f'{self.parent_name} -> {self.school_id}'


# # # class Admission(TimestampedModel):
# # #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# # #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# # #     student_name = models.CharField(max_length=100)
# # #     dob = models.DateField()
# # #     gender = models.CharField(max_length=10)
# # #     class_applying = models.CharField(max_length=40)
# # #     session = models.CharField(max_length=20, default='', blank=True)
# # #     previous_school = models.CharField(max_length=160, default='', blank=True)
# # #     guardian_name = models.CharField(max_length=100)
# # #     relation = models.CharField(max_length=20)
# # #     phone = models.CharField(max_length=20)
# # #     email = models.CharField(max_length=254)
# # #     address = models.TextField()
# # #     message = models.TextField(default='', blank=True)
# # #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# # #     review_note = models.TextField(default='', blank=True)
# # #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# # #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# # #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# # #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# # #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# # #     paid_at = models.DateTimeField(null=True, blank=True)

# # #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# # #     class Meta:
# # #         db_table = 'admissions'
# # #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# # #     def save(self, *args, **kwargs):
# # #         if not self.reference or not self.slug:
# # #             for _ in range(20):
# # #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# # #                 ref = f'GG-{timezone.now().year}-{token}'
# # #                 if not Admission.objects.filter(reference=ref).exists():
# # #                     break
# # #             self.reference = self.reference or ref
# # #             if not self.slug:
# # #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# # #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# # #         super().save(*args, **kwargs)

# # #     def __str__(self) -> str:
# # #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # # class Payment(TimestampedModel):
# # #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# # #     amount = models.IntegerField()
# # #     method = models.CharField(max_length=20)
# # #     status = models.CharField(max_length=10, default='success')
# # #     transaction_id = models.CharField(max_length=30, unique=True)
# # #     receipt_no = models.CharField(max_length=30, unique=True)
# # #     paid_at = models.DateTimeField(default=timezone.now)

# # #     class Meta:
# # #         db_table = 'admission_payments'

# # #     def __str__(self) -> str:
# # #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # # class AdmissionFile(TimestampedModel):
# # #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# # #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# # #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# # #     file_name = models.CharField(max_length=120)
# # #     content_type = models.CharField(max_length=60)
# # #     size = models.IntegerField()
# # #     data = models.BinaryField(editable=False)

# # #     class Meta:
# # #         db_table = 'admission_files'

# # #     def __str__(self) -> str:
# # #         return f'{self.kind}: {self.file_name}'


# # # class StoredImage(TimestampedModel):
# # #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# # #     and served at /api/media/<id>."""
# # #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# # #     file_name = models.CharField(max_length=120)
# # #     content_type = models.CharField(max_length=40)
# # #     size = models.IntegerField()
# # #     folder = models.CharField(max_length=200, default='', blank=True)
# # #     data = models.BinaryField(editable=False)

# # #     class Meta:
# # #         db_table = 'stored_images'

# # #     def __str__(self) -> str:
# # #         return self.file_name


# # # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # # class HomeSection(TimestampedModel):
# # #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# # #     id = models.AutoField(primary_key=True)
# # #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# # #     title = models.CharField(max_length=120)
# # #     is_active = models.BooleanField(default=True)
# # #     start_at = models.DateTimeField(null=True, blank=True)
# # #     end_at = models.DateTimeField(null=True, blank=True)

# # #     class Meta:
# # #         db_table = 'home_sections_admin'
# # #         ordering = ['key']

# # #     def __str__(self) -> str:
# # #         return self.title

# # #     def is_live(self, now=None) -> bool:
# # #         now = now or timezone.now()
# # #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # # class HomeSectionItem(models.Model):
# # #     id = models.AutoField(primary_key=True)
# # #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# # #     sort_order = models.IntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'home_section_items'
# # #         ordering = ['sort_order', 'id']
# # #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # # class SiteSetting(models.Model):
# # #     """Limits, feature flags and the maintenance banner (key/value)."""
# # #     key = models.CharField(max_length=60, primary_key=True)
# # #     value = models.TextField(blank=True, default='')
# # #     note = models.CharField(max_length=200, blank=True, default='')

# # #     class Meta:
# # #         db_table = 'site_settings'

# # #     def __str__(self) -> str:
# # #         return self.key


# # # from django.db.models.signals import post_delete  # noqa: E402
# # # from django.dispatch import receiver  # noqa: E402


# # # @receiver(post_delete, sender=Photo)
# # # def photo_deleted(sender, instance, **kwargs):
# # #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# # #     school = School.objects.filter(pk=instance.school_id).first()
# # #     if school:
# # #         changed = False
# # #         if school.image == instance.url:
# # #             school.image, changed = None, True
# # #         if school.logo == instance.url:
# # #             school.logo, changed = None, True
# # #         if instance.url in (school.gallery or []):
# # #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# # #         if changed:
# # #             school.save()
# # #     if instance.file_id and instance.file_id.startswith('db:'):
# # #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # # class ClassFee(models.Model):
# # #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# # #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# # #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# # #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# # #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# # #     admissions_open = models.BooleanField(default=True)
# # #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# # #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# # #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# # #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_class_fees'
# # #         ordering = ['session', 'sort_order', 'id']

# # #     def __str__(self) -> str:
# # #         return f'{self.class_name} ({self.session})'


# # # class SchoolResource(models.Model):
# # #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# # #     title = models.CharField(max_length=150)
# # #     description = models.CharField(max_length=200, blank=True, default='')
# # #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_resources'
# # #         ordering = ['sort_order', 'id']


# # # class SchoolResult(models.Model):
# # #     """School Results block (board exam performance)."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# # #     year = models.PositiveSmallIntegerField(default=2025)
# # #     board = models.CharField(max_length=40, default='CBSE')
# # #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# # #     pass_percent = models.FloatField(default=0)
# # #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# # #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# # #     class Meta:
# # #         db_table = 'school_results'
# # #         ordering = ['-year', 'level', 'id']


# # # class SchoolVideo(models.Model):
# # #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# # #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# # #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# # #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# # #     sort_order = models.PositiveSmallIntegerField(default=0)

# # #     class Meta:
# # #         db_table = 'school_videos'
# # #         ordering = ['sort_order', 'id']

# # #     def save(self, *args, **kwargs):
# # #         import re
# # #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# # #         if m_:
# # #             self.youtube_id = m_.group(1)
# # #         super().save(*args, **kwargs)






























































# # """
# # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # Mongo -> Postgres mapping rules (so nothing is lost):
# #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# #   * `schoolId` numbers become real foreign keys (column `school_id`).
# #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # """
# # import secrets

# # from django.contrib.postgres.fields import ArrayField
# # from django.db import models, transaction
# # from django.utils import timezone

# # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # Preserve additional MongoDB fields without losing their original structure.
# # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# #                     'Safety', 'Activities', 'Other']
# # ROLES = ['parent', 'school_owner', 'admin']
# # USER_STATUSES = ['active', 'suspended', 'deleted']


# # def new_oid() -> str:
# #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# #     return secrets.token_hex(12)


# # def choices(values):
# #     return [(v, v) for v in values]


# # class TimestampedModel(models.Model):
# #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         abstract = True

# #     def save(self, *args, **kwargs):
# #         self.updated_at = timezone.now()
# #         if kwargs.get('update_fields') is not None:
# #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# #         super().save(*args, **kwargs)


# # class Counter(models.Model):
# #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# #     key = models.CharField(max_length=40, primary_key=True)
# #     seq = models.BigIntegerField(default=0)

# #     class Meta:
# #         db_table = 'counters'

# #     @classmethod
# #     def next(cls, key: str) -> int:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             obj.seq += 1
# #             obj.save(update_fields=['seq'])
# #             return obj.seq

# #     @classmethod
# #     def ensure_at_least(cls, key: str, value: int) -> None:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             if obj.seq < value:
# #                 obj.seq = value
# #                 obj.save(update_fields=['seq'])


# # class User(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# #     first_name = models.CharField(max_length=60)
# #     last_name = models.CharField(max_length=60)
# #     email = models.EmailField(unique=True)
# #     phone = models.CharField(max_length=40, null=True, blank=True)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     last_login_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'users'

# #     def __str__(self) -> str:
# #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # class RefreshSession(models.Model):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     family_id = models.CharField(max_length=64, db_index=True)
# #     token_hash = models.CharField(max_length=64, unique=True)
# #     expires_at = models.DateTimeField(db_index=True)
# #     revoked_at = models.DateTimeField(null=True, blank=True)
# #     user_agent = models.TextField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'refresh_sessions'


# # class SchoolOwner(TimestampedModel):
# #     """The person / company behind one or more schools (a "vendor"). ADMIN-ONLY data: it is never put in the public API,
# #     so it can not appear on the listing or profile pages. Not the same as School.owner (that is a website login account)."""
# #     name = models.CharField('Owner name', max_length=150, db_index=True)
# #     email = models.EmailField('Email', unique=True)
# #     phone = models.CharField('Phone number', max_length=40, blank=True, default='')
# #     designation = models.CharField('Designation', max_length=120, blank=True, default='', help_text='e.g. Director, Chairman, Principal, Trustee')
# #     vendor_name = models.CharField('Vendor name', max_length=200, blank=True, default='', db_index=True, help_text='Company / trust / society name')
# #     notes = models.TextField('Private notes', blank=True, default='')

# #     class Meta:
# #         db_table = 'school_owners'
# #         ordering = ['name']
# #         verbose_name = 'school owner (vendor)'
# #         verbose_name_plural = 'school owners (vendors)'

# #     def save(self, *args, **kwargs):
# #         self.email = (self.email or '').strip().lower()
# #         super().save(*args, **kwargs)

# #     def __str__(self) -> str:  # always 3 parts, the admin form's live card splits on " — "
# #         return f'{self.name} — {self.vendor_name or "no vendor name"} — {self.email}'


# # class School(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# #     slug = models.CharField(max_length=250, unique=True)
# #     name = models.CharField(max_length=300, db_index=True)
# #     initials = models.CharField(max_length=10, null=True, blank=True)
# #     city = models.CharField(max_length=150, db_index=True)
# #     state = models.CharField(max_length=150, db_index=True)
# #     area = models.CharField(max_length=200, default='', blank=True)
# #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# #     session = models.CharField(max_length=20, default='2027-28')
# #     description = models.TextField(default='', blank=True)
# #     hostel = models.BooleanField(default=False)
# #     rating = models.FloatField(default=0)
# #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# #     fee_max = models.FloatField(default=0)
# #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# #     logo = models.TextField(null=True, blank=True)
# #     pin_recommended = models.BooleanField(default=False)
# #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# #     is_main_campus = models.BooleanField(default=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     submitted_at = models.DateTimeField(null=True, blank=True)
# #     verified = models.BooleanField(default=False)
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     vendor = models.ForeignKey('SchoolOwner', null=True, blank=True, on_delete=models.SET_NULL, related_name='schools', db_column='vendor_id',
# #                                verbose_name='School owner (vendor)', help_text='Admin-only. Never shown on the listing or profile pages.')
# #     admissions_open = models.BooleanField(default=True)
# #     international = models.BooleanField(default=False)
# #     partner = models.BooleanField(default=False)
# #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# #     image = models.TextField(null=True, blank=True)
# #     source_url = models.TextField(null=True, blank=True)
# #     views = models.IntegerField(null=True, blank=True)
# #     parent_rating = models.FloatField(null=True, blank=True)
# #     address = models.TextField(null=True, blank=True)
# #     lat = models.FloatField(null=True, blank=True)
# #     lng = models.FloatField(null=True, blank=True)
# #     founded = models.IntegerField(null=True, blank=True)
# #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# #     medium = models.CharField(max_length=100, null=True, blank=True)
# #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     application_fee = models.FloatField(null=True, blank=True)
# #     email = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     phone = models.CharField(max_length=60, null=True, blank=True)
# #     awards = ArrayField(models.TextField(), default=list, blank=True)
# #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}
# #     faqs = models.JSONField(default=list, blank=True, help_text='[{q, a}] shown in the FAQs section above the automatic answers')
# #     documents_required = ArrayField(models.CharField(max_length=120), default=list, blank=True)
# #     documents_optional = ArrayField(models.CharField(max_length=120), default=list, blank=True)
# #     admission_steps = ArrayField(models.TextField(), default=list, blank=True)

# #     mongo_extra = models.JSONField(default=dict, blank=True)


# #     class Meta:
# #         db_table = 'schools'
# #         indexes = [
# #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# #         ]

# #     def __str__(self) -> str:
# #         return f'{self.name} ({self.city})'

# #     def __init__(self, *args, **kwargs):
# #         super().__init__(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)
# #         self._orig_slug = self.slug


# #     def fill_derived(self) -> None:
# #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# #         if not self.slug:
# #             self.slug = slug_for(self.name, self.area, self.city)
# #         if not self.initials:
# #             self.initials = initials_for(self.name)
# #         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
# #             self.class_levels = class_levels_for(self.classes)
# #         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
# #             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
# #         if self.fee_max < self.fee_min:
# #             self.fee_max = self.fee_min

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('school')
# #         old_slug = None if self._state.adding else getattr(self, '_orig_slug', None)
# #         self.fill_derived()
# #         super().save(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)
# #         if old_slug and self.slug and old_slug != self.slug:  # keep the old public URL alive with a permanent redirect
# #             SlugRedirect.objects.filter(old_slug=self.slug).delete()  # never redirect away from a live URL (no loops)
# #             SlugRedirect.objects.update_or_create(old_slug=old_slug, defaults={'school_id': self.pk})
# #         self._orig_slug = self.slug  # always remember the saved slug (also for objects created in this same process)

# # class Review(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     author = models.CharField(max_length=120)
# #     role = models.CharField(max_length=40, default='Parent', blank=True)
# #     rating = models.FloatField()
# #     title = models.CharField(max_length=200, null=True, blank=True)
# #     text = models.TextField(default='', blank=True)
# #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# #     verified = models.BooleanField(default=False)
# #     helpful = models.IntegerField(default=0)
# #     reviewed_on = models.DateTimeField(default=timezone.now)
# #     source = models.CharField(max_length=80, null=True, blank=True)
# #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# #     class Meta:
# #         db_table = 'reviews'
# #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('review')
# #         super().save(*args, **kwargs)


# # class Facility(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# #     name = models.CharField(max_length=120)
# #     description = models.TextField(default='', blank=True)
# #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# #     icon = models.TextField(null=True, blank=True)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'facilities'
# #         verbose_name_plural = 'facilities'
# #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('facility')
# #         super().save(*args, **kwargs)


# # class Photo(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     url = models.TextField()
# #     caption = models.CharField(max_length=200, default='', blank=True)
# #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# #     is_cover = models.BooleanField(default=False)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'photos'
# #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('photo')
# #         super().save(*args, **kwargs)


# # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # class Institution(TimestampedModel):
# #     """The brand / trust an owner manages. One per owner."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     name = models.CharField(max_length=200)
# #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=200, null=True, blank=True)
# #     description = models.TextField(null=True, blank=True)
# #     founded_year = models.IntegerField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'institutions'

# #     def __str__(self) -> str:
# #         return self.name


# # class SchoolRegistration(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school_name = models.CharField(max_length=160)
# #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# #     school_email = models.CharField(max_length=254)
# #     school_phone = models.CharField(max_length=40)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     owner_name = models.CharField(max_length=120)
# #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     consent_at = models.DateTimeField(null=True, blank=True)
# #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     state = models.CharField(max_length=100)
# #     city = models.CharField(max_length=100)
# #     locality = models.CharField(max_length=150, default='', blank=True)
# #     address = models.TextField()
# #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# #     verified = models.BooleanField(default=False)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# #     class Meta:
# #         db_table = 'school_registrations'

# #     def __str__(self) -> str:
# #         return f'{self.school_name} ({self.status})'


# # class Notification(models.Model):
# #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     type = models.CharField(max_length=60)
# #     title = models.TextField()
# #     body = models.TextField(default='', blank=True)
# #     link = models.TextField(null=True, blank=True)
# #     read_at = models.DateTimeField(null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'notifications'
# #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # class Captcha(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     cid = models.CharField(max_length=64, unique=True)
# #     answer_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField(db_index=True)
# #     used_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'captchas'


# # class SignupVerification(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# #     target = models.CharField(max_length=254, db_index=True)
# #     code_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField()
# #     attempts = models.IntegerField(default=0)
# #     verified_at = models.DateTimeField(null=True, blank=True)
# #     consumed_at = models.DateTimeField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)

# #     class Meta:
# #         db_table = 'signup_verifications'


# # class AuditLog(models.Model):
# #     """Who did what to which record."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# #     action = models.CharField(max_length=80, db_index=True)
# #     target_type = models.CharField(max_length=60)
# #     target_id = models.CharField(max_length=60)
# #     meta = models.JSONField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'audit_logs'


# # class Enquiry(TimestampedModel):
# #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     parent_name = models.CharField(max_length=120)
# #     email = models.CharField(max_length=254, null=True, blank=True)
# #     phone = models.CharField(max_length=40)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# #     class Meta:
# #         db_table = 'enquiries'
# #         verbose_name_plural = 'enquiries'

# #     def __str__(self) -> str:
# #         return f'{self.parent_name} -> {self.school_id}'


# # class Admission(TimestampedModel):
# #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# #     student_name = models.CharField(max_length=100)
# #     dob = models.DateField()
# #     gender = models.CharField(max_length=10)
# #     class_applying = models.CharField(max_length=40)
# #     session = models.CharField(max_length=20, default='', blank=True)
# #     previous_school = models.CharField(max_length=160, default='', blank=True)
# #     guardian_name = models.CharField(max_length=100)
# #     relation = models.CharField(max_length=20)
# #     phone = models.CharField(max_length=20)
# #     email = models.CharField(max_length=254)
# #     address = models.TextField()
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# #     review_note = models.TextField(default='', blank=True)
# #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# #     paid_at = models.DateTimeField(null=True, blank=True)

# #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# #     class Meta:
# #         db_table = 'admissions'
# #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# #     def save(self, *args, **kwargs):
# #         if not self.reference or not self.slug:
# #             for _ in range(20):
# #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# #                 ref = f'GG-{timezone.now().year}-{token}'
# #                 if not Admission.objects.filter(reference=ref).exists():
# #                     break
# #             self.reference = self.reference or ref
# #             if not self.slug:
# #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# #         super().save(*args, **kwargs)

# #     def __str__(self) -> str:
# #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # class Payment(TimestampedModel):
# #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# #     amount = models.IntegerField()
# #     method = models.CharField(max_length=20)
# #     status = models.CharField(max_length=10, default='success')
# #     transaction_id = models.CharField(max_length=30, unique=True)
# #     receipt_no = models.CharField(max_length=30, unique=True)
# #     paid_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'admission_payments'

# #     def __str__(self) -> str:
# #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # class AdmissionFile(TimestampedModel):
# #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=60)
# #     size = models.IntegerField()
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'admission_files'

# #     def __str__(self) -> str:
# #         return f'{self.kind}: {self.file_name}'


# # class StoredImage(TimestampedModel):
# #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# #     and served at /api/media/<id>."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=40)
# #     size = models.IntegerField()
# #     folder = models.CharField(max_length=200, default='', blank=True)
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'stored_images'

# #     def __str__(self) -> str:
# #         return self.file_name


# # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # class HomeSection(TimestampedModel):
# #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# #     id = models.AutoField(primary_key=True)
# #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# #     title = models.CharField(max_length=120)
# #     is_active = models.BooleanField(default=True)
# #     start_at = models.DateTimeField(null=True, blank=True)
# #     end_at = models.DateTimeField(null=True, blank=True)
# #     sort_order = models.IntegerField(default=0, help_text='Lower number = higher on the home page')

# #     class Meta:
# #         db_table = 'home_sections_admin'
# #         ordering = ['sort_order', 'key']

# #     def __str__(self) -> str:
# #         return self.title

# #     def is_live(self, now=None) -> bool:
# #         now = now or timezone.now()
# #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # class HomeSectionItem(models.Model):
# #     id = models.AutoField(primary_key=True)
# #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'home_section_items'
# #         ordering = ['sort_order', 'id']
# #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # class SiteSetting(models.Model):
# #     """Limits, feature flags and the maintenance banner (key/value)."""
# #     key = models.CharField(max_length=60, primary_key=True)
# #     value = models.TextField(blank=True, default='')
# #     note = models.CharField(max_length=200, blank=True, default='')

# #     class Meta:
# #         db_table = 'site_settings'

# #     def __str__(self) -> str:
# #         return self.key


# # from django.db.models.signals import post_delete  # noqa: E402
# # from django.dispatch import receiver  # noqa: E402


# # @receiver(post_delete, sender=Photo)
# # def photo_deleted(sender, instance, **kwargs):
# #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# #     school = School.objects.filter(pk=instance.school_id).first()
# #     if school:
# #         changed = False
# #         if school.image == instance.url:
# #             school.image, changed = None, True
# #         if school.logo == instance.url:
# #             school.logo, changed = None, True
# #         if instance.url in (school.gallery or []):
# #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# #         if changed:
# #             school.save()
# #     if instance.file_id and instance.file_id.startswith('db:'):
# #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # class ClassFee(models.Model):
# #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# #     admissions_open = models.BooleanField(default=True)
# #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_class_fees'
# #         ordering = ['session', 'sort_order', 'id']

# #     def __str__(self) -> str:
# #         return f'{self.class_name} ({self.session})'











# # class SchoolResource(models.Model):
# #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# #     title = models.CharField(max_length=150)
# #     description = models.CharField(max_length=200, blank=True, default='')
# #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_resources'
# #         ordering = ['sort_order', 'id']


# # class SchoolResult(models.Model):
# #     """School Results block (board exam performance)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# #     year = models.PositiveSmallIntegerField(default=2025)
# #     board = models.CharField(max_length=40, default='CBSE')
# #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# #     pass_percent = models.FloatField(default=0)
# #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# #     class Meta:
# #         db_table = 'school_results'
# #         ordering = ['-year', 'level', 'id']


# # class SchoolVideo(models.Model):
# #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_videos'
# #         ordering = ['sort_order', 'id']

# #     def save(self, *args, **kwargs):
# #         import re
# #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# #         if m_:
# #             self.youtube_id = m_.group(1)
# #         super().save(*args, **kwargs)


# # class ImportBatch(models.Model):
# #     """One bulk import (history + undo). `created_ids` are deleted on undo; `updated` holds the old values of filled fields."""
# #     id = models.AutoField(primary_key=True)
# #     created_at = models.DateTimeField(default=timezone.now)
# #     by = models.CharField(max_length=150, blank=True, default='')
# #     filename = models.CharField(max_length=300, blank=True, default='')
# #     status_used = models.CharField(max_length=20, default='pending')
# #     created = models.IntegerField(default=0)
# #     updated_count = models.IntegerField(default=0)
# #     skipped = models.IntegerField(default=0)
# #     created_ids = ArrayField(models.IntegerField(), default=list, blank=True)
# #     updated = models.JSONField(default=dict, blank=True)       # {"school_id": {"fields": {name: old}, "kinds": ["class_fees", ...]}}
# #     skipped_rows = models.JSONField(default=list, blank=True)  # [[row, name, reason]]
# #     undone_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'import_batches'
# #         ordering = ['-created_at']

# #     def __str__(self) -> str:
# #         return f'Import #{self.pk} ({self.created_at:%d %b %Y %H:%M})'



# # # ----------------------------------------------------------------------------- Dynamic SEO metadata
# # class SeoTemplate(models.Model):
# #     """Reusable title / meta-description template, e.g. "{school_name} in {city}, {state} | GurukulGateway"."""
# #     id = models.AutoField(primary_key=True)
# #     name = models.CharField(max_length=120)
# #     page_type = models.CharField(max_length=30, default='school_profile', choices=[('school_profile', 'School profile page')])
# #     title_template = models.TextField()
# #     description_template = models.TextField()
# #     scope = models.JSONField(default=dict, blank=True, help_text='Which schools it applies to: any of state, city, type, board. Empty = every school.')
# #     priority = models.IntegerField(default=0, help_text='Higher wins when several scoped templates match')
# #     is_default = models.BooleanField(default=False, help_text='The template used for every school no other template matches')
# #     active = models.BooleanField(default=True)
# #     created_by = models.CharField(max_length=150, blank=True, default='')
# #     updated_by = models.CharField(max_length=150, blank=True, default='')
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'seo_templates'
# #         ordering = ['-is_default', '-priority', 'name']

# #     def __str__(self) -> str:
# #         return self.name


# # class SeoSetting(models.Model):
# #     """Per-school SEO choices. Kept apart from the School row so profile data is never touched."""
# #     school = models.OneToOneField(School, on_delete=models.CASCADE, related_name='seo', db_column='school_id')
# #     title_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='title_template_id')
# #     description_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='description_template_id')
# #     noindex = models.BooleanField(default=False, help_text='Hide this school page from Google (robots noindex) and from the sitemap')
# #     canonical_override = models.CharField(max_length=500, blank=True, default='')
# #     og_image_override = models.CharField(max_length=500, blank=True, default='')
# #     title_override_enabled = models.BooleanField(default=False)
# #     title_override = models.CharField(max_length=300, blank=True, default='')
# #     description_override_enabled = models.BooleanField(default=False)
# #     description_override = models.TextField(blank=True, default='')
# #     updated_by = models.CharField(max_length=150, blank=True, default='')
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'seo_settings'

# #     def __str__(self) -> str:
# #         return f'SEO for {self.school_id}'


# # class SeoVersion(models.Model):
# #     """History: the values before and after every change, who did it and when. One batch_id per bulk operation."""
# #     id = models.AutoField(primary_key=True)
# #     kind = models.CharField(max_length=10, choices=[('school', 'school'), ('template', 'template')])
# #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='template_id')
# #     batch_id = models.CharField(max_length=36, db_index=True)
# #     action = models.CharField(max_length=40)
# #     old_values = models.JSONField(default=dict, blank=True)
# #     new_values = models.JSONField(default=dict, blank=True)
# #     meta = models.JSONField(default=dict, blank=True)
# #     actor = models.CharField(max_length=150, blank=True, default='')
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'seo_versions'
# #         ordering = ['-created_at', '-id']
# #         indexes = [models.Index(fields=['school', '-created_at'], name='seo_ver_school_idx')]

# #     def __str__(self) -> str:
# #         return f'{self.kind} {self.action} #{self.pk}'


# # class SlugRedirect(models.Model):
# #     """Old public URL of a school whose slug was changed: /schools/<old_slug> redirects (301) to the school's current URL."""
# #     old_slug = models.CharField(max_length=250, unique=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'slug_redirects'

# #     def __str__(self) -> str:
# #         return f'{self.old_slug} -> {self.school_id}'

















































# # """
# # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # Mongo -> Postgres mapping rules (so nothing is lost):
# #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# #   * `schoolId` numbers become real foreign keys (column `school_id`).
# #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # """
# # import secrets

# # from django.contrib.postgres.fields import ArrayField
# # from django.db import models, transaction
# # from django.utils import timezone

# # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # Preserve additional MongoDB fields without losing their original structure.
# # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# #                     'Safety', 'Activities', 'Other']
# # ROLES = ['parent', 'school_owner', 'admin']
# # USER_STATUSES = ['active', 'suspended', 'deleted']


# # def new_oid() -> str:
# #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# #     return secrets.token_hex(12)


# # def choices(values):
# #     return [(v, v) for v in values]


# # class TimestampedModel(models.Model):
# #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         abstract = True

# #     def save(self, *args, **kwargs):
# #         self.updated_at = timezone.now()
# #         if kwargs.get('update_fields') is not None:
# #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# #         super().save(*args, **kwargs)


# # class Counter(models.Model):
# #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# #     key = models.CharField(max_length=40, primary_key=True)
# #     seq = models.BigIntegerField(default=0)

# #     class Meta:
# #         db_table = 'counters'

# #     @classmethod
# #     def next(cls, key: str) -> int:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             obj.seq += 1
# #             obj.save(update_fields=['seq'])
# #             return obj.seq

# #     @classmethod
# #     def ensure_at_least(cls, key: str, value: int) -> None:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             if obj.seq < value:
# #                 obj.seq = value
# #                 obj.save(update_fields=['seq'])


# # class User(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# #     first_name = models.CharField(max_length=60)
# #     last_name = models.CharField(max_length=60)
# #     email = models.EmailField(unique=True)
# #     phone = models.CharField(max_length=40, null=True, blank=True)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     last_login_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'users'

# #     def __str__(self) -> str:
# #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # class RefreshSession(models.Model):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     family_id = models.CharField(max_length=64, db_index=True)
# #     token_hash = models.CharField(max_length=64, unique=True)
# #     expires_at = models.DateTimeField(db_index=True)
# #     revoked_at = models.DateTimeField(null=True, blank=True)
# #     user_agent = models.TextField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'refresh_sessions'


# # class School(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# #     slug = models.CharField(max_length=250, unique=True)
# #     name = models.CharField(max_length=300, db_index=True)
# #     initials = models.CharField(max_length=10, null=True, blank=True)
# #     city = models.CharField(max_length=150, db_index=True)
# #     state = models.CharField(max_length=150, db_index=True)
# #     area = models.CharField(max_length=200, default='', blank=True)
# #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# #     session = models.CharField(max_length=20, default='2027-28')
# #     description = models.TextField(default='', blank=True)
# #     hostel = models.BooleanField(default=False)
# #     rating = models.FloatField(default=0)
# #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# #     fee_max = models.FloatField(default=0)
# #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# #     logo = models.TextField(null=True, blank=True)
# #     pin_recommended = models.BooleanField(default=False)
# #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# #     is_main_campus = models.BooleanField(default=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     submitted_at = models.DateTimeField(null=True, blank=True)
# #     verified = models.BooleanField(default=False)
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     admissions_open = models.BooleanField(default=True)
# #     international = models.BooleanField(default=False)
# #     partner = models.BooleanField(default=False)
# #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# #     image = models.TextField(null=True, blank=True)
# #     source_url = models.TextField(null=True, blank=True)
# #     views = models.IntegerField(null=True, blank=True)
# #     parent_rating = models.FloatField(null=True, blank=True)
# #     address = models.TextField(null=True, blank=True)
# #     lat = models.FloatField(null=True, blank=True)
# #     lng = models.FloatField(null=True, blank=True)
# #     founded = models.IntegerField(null=True, blank=True)
# #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# #     medium = models.CharField(max_length=100, null=True, blank=True)
# #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     application_fee = models.FloatField(null=True, blank=True)
# #     email = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     phone = models.CharField(max_length=60, null=True, blank=True)
# #     awards = ArrayField(models.TextField(), default=list, blank=True)
# #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}

# #     mongo_extra = models.JSONField(default=dict, blank=True)


# #     class Meta:
# #         db_table = 'schools'
# #         indexes = [
# #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# #         ]

# #     def __str__(self) -> str:
# #         return f'{self.name} ({self.city})'

# #     def __init__(self, *args, **kwargs):
# #         super().__init__(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)

# #     def fill_derived(self) -> None:
# #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# #         if not self.slug:
# #             self.slug = slug_for(self.name, self.area, self.city)
# #         if not self.initials:
# #             self.initials = initials_for(self.name)
# #         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
# #             self.class_levels = class_levels_for(self.classes)
# #         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
# #             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
# #         if self.fee_max < self.fee_min:
# #             self.fee_max = self.fee_min

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('school')
# #         self.fill_derived()
# #         super().save(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)


# # class Review(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     author = models.CharField(max_length=120)
# #     role = models.CharField(max_length=40, default='Parent', blank=True)
# #     rating = models.FloatField()
# #     title = models.CharField(max_length=200, null=True, blank=True)
# #     text = models.TextField(default='', blank=True)
# #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# #     verified = models.BooleanField(default=False)
# #     helpful = models.IntegerField(default=0)
# #     reviewed_on = models.DateTimeField(default=timezone.now)
# #     source = models.CharField(max_length=80, null=True, blank=True)
# #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# #     class Meta:
# #         db_table = 'reviews'
# #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('review')
# #         super().save(*args, **kwargs)


# # class Facility(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# #     name = models.CharField(max_length=120)
# #     description = models.TextField(default='', blank=True)
# #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# #     icon = models.TextField(null=True, blank=True)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'facilities'
# #         verbose_name_plural = 'facilities'
# #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('facility')
# #         super().save(*args, **kwargs)


# # class Photo(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     url = models.TextField()
# #     caption = models.CharField(max_length=200, default='', blank=True)
# #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# #     is_cover = models.BooleanField(default=False)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'photos'
# #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('photo')
# #         super().save(*args, **kwargs)


# # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # class Institution(TimestampedModel):
# #     """The brand / trust an owner manages. One per owner."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     name = models.CharField(max_length=200)
# #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=200, null=True, blank=True)
# #     description = models.TextField(null=True, blank=True)
# #     founded_year = models.IntegerField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'institutions'

# #     def __str__(self) -> str:
# #         return self.name


# # class SchoolRegistration(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school_name = models.CharField(max_length=160)
# #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# #     school_email = models.CharField(max_length=254)
# #     school_phone = models.CharField(max_length=40)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     owner_name = models.CharField(max_length=120)
# #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     consent_at = models.DateTimeField(null=True, blank=True)
# #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     state = models.CharField(max_length=100)
# #     city = models.CharField(max_length=100)
# #     locality = models.CharField(max_length=150, default='', blank=True)
# #     address = models.TextField()
# #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# #     verified = models.BooleanField(default=False)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# #     class Meta:
# #         db_table = 'school_registrations'

# #     def __str__(self) -> str:
# #         return f'{self.school_name} ({self.status})'


# # class Notification(models.Model):
# #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     type = models.CharField(max_length=60)
# #     title = models.TextField()
# #     body = models.TextField(default='', blank=True)
# #     link = models.TextField(null=True, blank=True)
# #     read_at = models.DateTimeField(null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'notifications'
# #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # class Captcha(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     cid = models.CharField(max_length=64, unique=True)
# #     answer_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField(db_index=True)
# #     used_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'captchas'


# # class SignupVerification(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# #     target = models.CharField(max_length=254, db_index=True)
# #     code_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField()
# #     attempts = models.IntegerField(default=0)
# #     verified_at = models.DateTimeField(null=True, blank=True)
# #     consumed_at = models.DateTimeField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)

# #     class Meta:
# #         db_table = 'signup_verifications'


# # class AuditLog(models.Model):
# #     """Who did what to which record."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# #     action = models.CharField(max_length=80, db_index=True)
# #     target_type = models.CharField(max_length=60)
# #     target_id = models.CharField(max_length=60)
# #     meta = models.JSONField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'audit_logs'


# # class Enquiry(TimestampedModel):
# #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     parent_name = models.CharField(max_length=120)
# #     email = models.CharField(max_length=254, null=True, blank=True)
# #     phone = models.CharField(max_length=40)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# #     class Meta:
# #         db_table = 'enquiries'
# #         verbose_name_plural = 'enquiries'

# #     def __str__(self) -> str:
# #         return f'{self.parent_name} -> {self.school_id}'


# # class Admission(TimestampedModel):
# #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# #     student_name = models.CharField(max_length=100)
# #     dob = models.DateField()
# #     gender = models.CharField(max_length=10)
# #     class_applying = models.CharField(max_length=40)
# #     session = models.CharField(max_length=20, default='', blank=True)
# #     previous_school = models.CharField(max_length=160, default='', blank=True)
# #     guardian_name = models.CharField(max_length=100)
# #     relation = models.CharField(max_length=20)
# #     phone = models.CharField(max_length=20)
# #     email = models.CharField(max_length=254)
# #     address = models.TextField()
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# #     review_note = models.TextField(default='', blank=True)
# #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# #     paid_at = models.DateTimeField(null=True, blank=True)

# #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# #     class Meta:
# #         db_table = 'admissions'
# #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# #     def save(self, *args, **kwargs):
# #         if not self.reference or not self.slug:
# #             for _ in range(20):
# #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# #                 ref = f'GG-{timezone.now().year}-{token}'
# #                 if not Admission.objects.filter(reference=ref).exists():
# #                     break
# #             self.reference = self.reference or ref
# #             if not self.slug:
# #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# #         super().save(*args, **kwargs)

# #     def __str__(self) -> str:
# #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # class Payment(TimestampedModel):
# #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# #     amount = models.IntegerField()
# #     method = models.CharField(max_length=20)
# #     status = models.CharField(max_length=10, default='success')
# #     transaction_id = models.CharField(max_length=30, unique=True)
# #     receipt_no = models.CharField(max_length=30, unique=True)
# #     paid_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'admission_payments'

# #     def __str__(self) -> str:
# #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # class AdmissionFile(TimestampedModel):
# #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=60)
# #     size = models.IntegerField()
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'admission_files'

# #     def __str__(self) -> str:
# #         return f'{self.kind}: {self.file_name}'


# # class StoredImage(TimestampedModel):
# #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# #     and served at /api/media/<id>."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=40)
# #     size = models.IntegerField()
# #     folder = models.CharField(max_length=200, default='', blank=True)
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'stored_images'

# #     def __str__(self) -> str:
# #         return self.file_name


# # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # class HomeSection(TimestampedModel):
# #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# #     id = models.AutoField(primary_key=True)
# #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# #     title = models.CharField(max_length=120)
# #     is_active = models.BooleanField(default=True)
# #     start_at = models.DateTimeField(null=True, blank=True)
# #     end_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'home_sections_admin'
# #         ordering = ['key']

# #     def __str__(self) -> str:
# #         return self.title

# #     def is_live(self, now=None) -> bool:
# #         now = now or timezone.now()
# #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # class HomeSectionItem(models.Model):
# #     id = models.AutoField(primary_key=True)
# #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'home_section_items'
# #         ordering = ['sort_order', 'id']
# #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # class SiteSetting(models.Model):
# #     """Limits, feature flags and the maintenance banner (key/value)."""
# #     key = models.CharField(max_length=60, primary_key=True)
# #     value = models.TextField(blank=True, default='')
# #     note = models.CharField(max_length=200, blank=True, default='')

# #     class Meta:
# #         db_table = 'site_settings'

# #     def __str__(self) -> str:
# #         return self.key


# # from django.db.models.signals import post_delete  # noqa: E402
# # from django.dispatch import receiver  # noqa: E402


# # @receiver(post_delete, sender=Photo)
# # def photo_deleted(sender, instance, **kwargs):
# #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# #     school = School.objects.filter(pk=instance.school_id).first()
# #     if school:
# #         changed = False
# #         if school.image == instance.url:
# #             school.image, changed = None, True
# #         if school.logo == instance.url:
# #             school.logo, changed = None, True
# #         if instance.url in (school.gallery or []):
# #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# #         if changed:
# #             school.save()
# #     if instance.file_id and instance.file_id.startswith('db:'):
# #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # class ClassFee(models.Model):
# #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# #     admissions_open = models.BooleanField(default=True)
# #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_class_fees'
# #         ordering = ['session', 'sort_order', 'id']

# #     def __str__(self) -> str:
# #         return f'{self.class_name} ({self.session})'


# # class SchoolResource(models.Model):
# #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# #     title = models.CharField(max_length=150)
# #     description = models.CharField(max_length=200, blank=True, default='')
# #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_resources'
# #         ordering = ['sort_order', 'id']


# # class SchoolResult(models.Model):
# #     """School Results block (board exam performance)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# #     year = models.PositiveSmallIntegerField(default=2025)
# #     board = models.CharField(max_length=40, default='CBSE')
# #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# #     pass_percent = models.FloatField(default=0)
# #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# #     class Meta:
# #         db_table = 'school_results'
# #         ordering = ['-year', 'level', 'id']


# # class SchoolVideo(models.Model):
# #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_videos'
# #         ordering = ['sort_order', 'id']

# #     def save(self, *args, **kwargs):
# #         import re
# #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# #         if m_:
# #             self.youtube_id = m_.group(1)
# #         super().save(*args, **kwargs)






























































# """
# PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# Mongo -> Postgres mapping rules (so nothing is lost):
#   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
#   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
#     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
#   * `schoolId` numbers become real foreign keys (column `school_id`).
#   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
#   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# """
# import secrets

# from django.contrib.postgres.fields import ArrayField
# from django.db import models, transaction
# from django.utils import timezone

# from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # Preserve additional MongoDB fields without losing their original structure.
# SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# GENDERS = ['Co-ed', 'Boys', 'Girls']
# SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
#                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
#                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
#                     'Safety', 'Activities', 'Other']
# ROLES = ['parent', 'school_owner', 'admin']
# USER_STATUSES = ['active', 'suspended', 'deleted']


# def new_oid() -> str:
#     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
#     return secrets.token_hex(12)


# def choices(values):
#     return [(v, v) for v in values]


# class TimestampedModel(models.Model):
#     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         abstract = True

#     def save(self, *args, **kwargs):
#         self.updated_at = timezone.now()
#         if kwargs.get('update_fields') is not None:
#             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
#         super().save(*args, **kwargs)


# class Counter(models.Model):
#     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
#     key = models.CharField(max_length=40, primary_key=True)
#     seq = models.BigIntegerField(default=0)

#     class Meta:
#         db_table = 'counters'

#     @classmethod
#     def next(cls, key: str) -> int:
#         with transaction.atomic():
#             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
#             obj.seq += 1
#             obj.save(update_fields=['seq'])
#             return obj.seq

#     @classmethod
#     def ensure_at_least(cls, key: str, value: int) -> None:
#         with transaction.atomic():
#             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
#             if obj.seq < value:
#                 obj.seq = value
#                 obj.save(update_fields=['seq'])


# class User(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
#     first_name = models.CharField(max_length=60)
#     last_name = models.CharField(max_length=60)
#     email = models.EmailField(unique=True)
#     phone = models.CharField(max_length=40, null=True, blank=True)
#     class_applying = models.CharField(max_length=40, null=True, blank=True)
#     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
#     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
#     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
#     email_verified = models.BooleanField(default=False)
#     phone_verified = models.BooleanField(default=False)
#     last_login_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'users'

#     def __str__(self) -> str:
#         return f'{self.first_name} {self.last_name} <{self.email}>'


# class RefreshSession(models.Model):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
#     family_id = models.CharField(max_length=64, db_index=True)
#     token_hash = models.CharField(max_length=64, unique=True)
#     expires_at = models.DateTimeField(db_index=True)
#     revoked_at = models.DateTimeField(null=True, blank=True)
#     user_agent = models.TextField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'refresh_sessions'


# class SchoolOwner(TimestampedModel):
#     """The person / company behind one or more schools (a "vendor"). ADMIN-ONLY data: it is never put in the public API,
#     so it can not appear on the listing or profile pages. Not the same as School.owner (that is a website login account)."""
#     name = models.CharField('Owner name', max_length=150, db_index=True)
#     email = models.EmailField('Email', unique=True)
#     phone = models.CharField('Phone number', max_length=40, blank=True, default='')
#     designation = models.CharField('Designation', max_length=120, blank=True, default='', help_text='e.g. Director, Chairman, Principal, Trustee')
#     vendor_name = models.CharField('Vendor name', max_length=200, blank=True, default='', db_index=True, help_text='Company / trust / society name')
#     notes = models.TextField('Private notes', blank=True, default='')

#     class Meta:
#         db_table = 'school_owners'
#         ordering = ['name']
#         verbose_name = 'school owner (vendor)'
#         verbose_name_plural = 'school owners (vendors)'

#     def save(self, *args, **kwargs):
#         self.email = (self.email or '').strip().lower()
#         super().save(*args, **kwargs)

#     def __str__(self) -> str:  # always 3 parts, the admin form's live card splits on " — "
#         return f'{self.name} — {self.vendor_name or "no vendor name"} — {self.email}'


# class School(TimestampedModel):
#     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
#     slug = models.CharField(max_length=250, unique=True)
#     name = models.CharField(max_length=300, db_index=True)
#     initials = models.CharField(max_length=10, null=True, blank=True)
#     city = models.CharField(max_length=150, db_index=True)
#     state = models.CharField(max_length=150, db_index=True)
#     area = models.CharField(max_length=200, default='', blank=True)
#     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
#     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
#     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
#     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
#     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
#     session = models.CharField(max_length=20, default='2027-28')
#     description = models.TextField(default='', blank=True)
#     hostel = models.BooleanField(default=False)
#     rating = models.FloatField(default=0)
#     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
#     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
#     fee_max = models.FloatField(default=0)
#     fee_label = models.CharField(max_length=60, null=True, blank=True)
#     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
#     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
#     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
#     logo = models.TextField(null=True, blank=True)
#     pin_recommended = models.BooleanField(default=False)
#     branch_name = models.CharField(max_length=200, null=True, blank=True)
#     is_main_campus = models.BooleanField(default=True)
#     review_note = models.TextField(null=True, blank=True)
#     submitted_at = models.DateTimeField(null=True, blank=True)
#     verified = models.BooleanField(default=False)
#     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
#     vendor = models.ForeignKey('SchoolOwner', null=True, blank=True, on_delete=models.SET_NULL, related_name='schools', db_column='vendor_id',
#                                verbose_name='School owner (vendor)', help_text='Admin-only. Never shown on the listing or profile pages.')
#     admissions_open = models.BooleanField(default=True)
#     international = models.BooleanField(default=False)
#     partner = models.BooleanField(default=False)
#     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
#     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
#     image = models.TextField(null=True, blank=True)
#     source_url = models.TextField(null=True, blank=True)
#     views = models.IntegerField(null=True, blank=True)
#     parent_rating = models.FloatField(null=True, blank=True)
#     address = models.TextField(null=True, blank=True)
#     lat = models.FloatField(null=True, blank=True)
#     lng = models.FloatField(null=True, blank=True)
#     founded = models.IntegerField(null=True, blank=True)
#     highlights = ArrayField(models.TextField(), default=list, blank=True)
#     gallery = ArrayField(models.TextField(), default=list, blank=True)
#     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
#     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
#     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
#     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
#     campus_size = models.CharField(max_length=60, null=True, blank=True)
#     boarding_type = models.CharField(max_length=60, null=True, blank=True)
#     medium = models.CharField(max_length=100, null=True, blank=True)
#     academic_session = models.CharField(max_length=60, null=True, blank=True)
#     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
#     application_fee = models.FloatField(null=True, blank=True)
#     email = models.CharField(max_length=200, null=True, blank=True)
#     website = models.CharField(max_length=300, null=True, blank=True)
#     phone = models.CharField(max_length=60, null=True, blank=True)
#     awards = ArrayField(models.TextField(), default=list, blank=True)
#     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}
#     faqs = models.JSONField(default=list, blank=True, help_text='[{q, a}] shown in the FAQs section above the automatic answers')
#     documents_required = ArrayField(models.CharField(max_length=120), default=list, blank=True)
#     documents_optional = ArrayField(models.CharField(max_length=120), default=list, blank=True)
#     admission_steps = ArrayField(models.TextField(), default=list, blank=True)
#     # --- imported / scraped profile fields ---
#     locality = models.CharField(max_length=200, default='', blank=True)
#     pincode = models.CharField(max_length=12, default='', blank=True)
#     social = models.JSONField(default=dict, blank=True, help_text='{facebook, instagram, youtube, x, linkedin}')
#     affiliation_no = models.CharField(max_length=60, default='', blank=True)
#     school_timing = models.CharField(max_length=100, default='', blank=True)
#     student_count = models.IntegerField(null=True, blank=True)
#     teacher_count = models.IntegerField(null=True, blank=True)
#     about = models.TextField(default='', blank=True, help_text='Long "About us" text shown on the profile')

#     mongo_extra = models.JSONField(default=dict, blank=True)


#     class Meta:
#         db_table = 'schools'
#         indexes = [
#             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
#             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
#         ]

#     def __str__(self) -> str:
#         return f'{self.name} ({self.city})'

#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         self._orig = (self.classes, self.fee_min, self.fee_max)
#         self._orig_slug = self.slug


#     def clean(self):
#         from django.core.exceptions import ValidationError
#         from .states import normalize_state
#         if self.state and not normalize_state(self.state):
#             raise ValidationError({'state': f'"{self.state}" is not a recognised Indian state or union territory.'})

#     def fill_derived(self) -> None:
#         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
#         from .states import clean_text, normalize_state
#         if self.state:  # one spelling per state: "maharashtra " / "Gujarat | 57 km from X" -> canonical name
#             self.state = normalize_state(self.state) or clean_text(self.state)
#         if self.city:
#             self.city = clean_text(self.city) or self.city  # "Mumbai | 32.01 km from Panvel" -> "Mumbai"
#         if self.area:
#             self.area = clean_text(self.area)
#         if not self.slug:
#             self.slug = slug_for(self.name, self.area, self.city)
#         if not self.initials:
#             self.initials = initials_for(self.name)
#         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
#             self.class_levels = class_levels_for(self.classes)
#         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
#             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
#         if self.fee_max < self.fee_min:
#             self.fee_max = self.fee_min

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('school')
#         old_slug = None if self._state.adding else getattr(self, '_orig_slug', None)
#         self.fill_derived()
#         super().save(*args, **kwargs)
#         self._orig = (self.classes, self.fee_min, self.fee_max)
#         if old_slug and self.slug and old_slug != self.slug:  # keep the old public URL alive with a permanent redirect
#             SlugRedirect.objects.filter(old_slug=self.slug).delete()  # never redirect away from a live URL (no loops)
#             SlugRedirect.objects.update_or_create(old_slug=old_slug, defaults={'school_id': self.pk})
#         self._orig_slug = self.slug  # always remember the saved slug (also for objects created in this same process)

# class Review(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     author = models.CharField(max_length=120)
#     role = models.CharField(max_length=40, default='Parent', blank=True)
#     rating = models.FloatField()
#     title = models.CharField(max_length=200, null=True, blank=True)
#     text = models.TextField(default='', blank=True)
#     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
#     verified = models.BooleanField(default=False)
#     helpful = models.IntegerField(default=0)
#     reviewed_on = models.DateTimeField(default=timezone.now)
#     source = models.CharField(max_length=80, null=True, blank=True)
#     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

#     class Meta:
#         db_table = 'reviews'
#         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('review')
#         super().save(*args, **kwargs)


# class Facility(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
#     name = models.CharField(max_length=120)
#     description = models.TextField(default='', blank=True)
#     available = models.BooleanField(default=True)  # false = shown as "No Gym"
#     icon = models.TextField(null=True, blank=True)
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'facilities'
#         verbose_name_plural = 'facilities'
#         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('facility')
#         super().save(*args, **kwargs)


# class Photo(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     url = models.TextField()
#     caption = models.CharField(max_length=200, default='', blank=True)
#     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
#     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
#     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
#     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
#     review_note = models.TextField(null=True, blank=True)
#     reviewed_at = models.DateTimeField(null=True, blank=True)
#     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
#     is_cover = models.BooleanField(default=False)
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'photos'
#         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('photo')
#         super().save(*args, **kwargs)


# REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# class Institution(TimestampedModel):
#     """The brand / trust an owner manages. One per owner."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
#     name = models.CharField(max_length=200)
#     trust_name = models.CharField(max_length=200, null=True, blank=True)
#     website = models.CharField(max_length=200, null=True, blank=True)
#     description = models.TextField(null=True, blank=True)
#     founded_year = models.IntegerField(null=True, blank=True)

#     class Meta:
#         db_table = 'institutions'

#     def __str__(self) -> str:
#         return self.name


# class SchoolRegistration(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school_name = models.CharField(max_length=160)
#     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
#     school_email = models.CharField(max_length=254)
#     school_phone = models.CharField(max_length=40)
#     website = models.CharField(max_length=300, null=True, blank=True)
#     owner_name = models.CharField(max_length=120)
#     owner_email = models.CharField(max_length=254, null=True, blank=True)
#     owner_phone = models.CharField(max_length=40, null=True, blank=True)
#     email_verified = models.BooleanField(default=False)
#     phone_verified = models.BooleanField(default=False)
#     consent_at = models.DateTimeField(null=True, blank=True)
#     signup_ip = models.CharField(max_length=64, null=True, blank=True)
#     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
#     state = models.CharField(max_length=100)
#     city = models.CharField(max_length=100)
#     locality = models.CharField(max_length=150, default='', blank=True)
#     address = models.TextField()
#     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
#     verified = models.BooleanField(default=False)
#     review_note = models.TextField(null=True, blank=True)
#     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
#     reviewed_at = models.DateTimeField(null=True, blank=True)
#     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

#     class Meta:
#         db_table = 'school_registrations'

#     def __str__(self) -> str:
#         return f'{self.school_name} ({self.status})'


# class Notification(models.Model):
#     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
#     type = models.CharField(max_length=60)
#     title = models.TextField()
#     body = models.TextField(default='', blank=True)
#     link = models.TextField(null=True, blank=True)
#     read_at = models.DateTimeField(null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'notifications'
#         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# class Captcha(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     cid = models.CharField(max_length=64, unique=True)
#     answer_hash = models.CharField(max_length=128)
#     expires_at = models.DateTimeField(db_index=True)
#     used_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'captchas'


# class SignupVerification(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
#     target = models.CharField(max_length=254, db_index=True)
#     code_hash = models.CharField(max_length=128)
#     expires_at = models.DateTimeField()
#     attempts = models.IntegerField(default=0)
#     verified_at = models.DateTimeField(null=True, blank=True)
#     consumed_at = models.DateTimeField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)

#     class Meta:
#         db_table = 'signup_verifications'


# class AuditLog(models.Model):
#     """Who did what to which record."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
#     action = models.CharField(max_length=80, db_index=True)
#     target_type = models.CharField(max_length=60)
#     target_id = models.CharField(max_length=60)
#     meta = models.JSONField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'audit_logs'


# class Enquiry(TimestampedModel):
#     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
#     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     parent_name = models.CharField(max_length=120)
#     email = models.CharField(max_length=254, null=True, blank=True)
#     phone = models.CharField(max_length=40)
#     class_applying = models.CharField(max_length=40, null=True, blank=True)
#     message = models.TextField(default='', blank=True)
#     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

#     class Meta:
#         db_table = 'enquiries'
#         verbose_name_plural = 'enquiries'

#     def __str__(self) -> str:
#         return f'{self.parent_name} -> {self.school_id}'


# class Admission(TimestampedModel):
#     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
#     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
#     student_name = models.CharField(max_length=100)
#     dob = models.DateField()
#     gender = models.CharField(max_length=10)
#     class_applying = models.CharField(max_length=40)
#     session = models.CharField(max_length=20, default='', blank=True)
#     previous_school = models.CharField(max_length=160, default='', blank=True)
#     guardian_name = models.CharField(max_length=100)
#     relation = models.CharField(max_length=20)
#     phone = models.CharField(max_length=20)
#     email = models.CharField(max_length=254)
#     address = models.TextField()
#     message = models.TextField(default='', blank=True)
#     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
#     review_note = models.TextField(default='', blank=True)
#     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
#     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
#     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
#     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
#     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
#     paid_at = models.DateTimeField(null=True, blank=True)

#     DEFAULT_FEE = 500  # used when the school has not set an application fee

#     class Meta:
#         db_table = 'admissions'
#         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

#     def save(self, *args, **kwargs):
#         if not self.reference or not self.slug:
#             for _ in range(20):
#                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
#                 ref = f'GG-{timezone.now().year}-{token}'
#                 if not Admission.objects.filter(reference=ref).exists():
#                     break
#             self.reference = self.reference or ref
#             if not self.slug:
#                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
#                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
#         super().save(*args, **kwargs)

#     def __str__(self) -> str:
#         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# class Payment(TimestampedModel):
#     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
#     amount = models.IntegerField()
#     method = models.CharField(max_length=20)
#     status = models.CharField(max_length=10, default='success')
#     transaction_id = models.CharField(max_length=30, unique=True)
#     receipt_no = models.CharField(max_length=30, unique=True)
#     paid_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'admission_payments'

#     def __str__(self) -> str:
#         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# class AdmissionFile(TimestampedModel):
#     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
#     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
#     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
#     file_name = models.CharField(max_length=120)
#     content_type = models.CharField(max_length=60)
#     size = models.IntegerField()
#     data = models.BinaryField(editable=False)

#     class Meta:
#         db_table = 'admission_files'

#     def __str__(self) -> str:
#         return f'{self.kind}: {self.file_name}'


# class StoredImage(TimestampedModel):
#     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
#     and served at /api/media/<id>."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     file_name = models.CharField(max_length=120)
#     content_type = models.CharField(max_length=40)
#     size = models.IntegerField()
#     folder = models.CharField(max_length=200, default='', blank=True)
#     data = models.BinaryField(editable=False)

#     class Meta:
#         db_table = 'stored_images'

#     def __str__(self) -> str:
#         return self.file_name


# # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# class HomeSection(TimestampedModel):
#     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
#     id = models.AutoField(primary_key=True)
#     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
#     title = models.CharField(max_length=120)
#     is_active = models.BooleanField(default=True)
#     start_at = models.DateTimeField(null=True, blank=True)
#     end_at = models.DateTimeField(null=True, blank=True)
#     sort_order = models.IntegerField(default=0, help_text='Lower number = higher on the home page')

#     class Meta:
#         db_table = 'home_sections_admin'
#         ordering = ['sort_order', 'key']

#     def __str__(self) -> str:
#         return self.title

#     def is_live(self, now=None) -> bool:
#         now = now or timezone.now()
#         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# class HomeSectionItem(models.Model):
#     id = models.AutoField(primary_key=True)
#     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'home_section_items'
#         ordering = ['sort_order', 'id']
#         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# class SiteSetting(models.Model):
#     """Limits, feature flags and the maintenance banner (key/value)."""
#     key = models.CharField(max_length=60, primary_key=True)
#     value = models.TextField(blank=True, default='')
#     note = models.CharField(max_length=200, blank=True, default='')

#     class Meta:
#         db_table = 'site_settings'

#     def __str__(self) -> str:
#         return self.key


# from django.db.models.signals import post_delete  # noqa: E402
# from django.dispatch import receiver  # noqa: E402


# @receiver(post_delete, sender=Photo)
# def photo_deleted(sender, instance, **kwargs):
#     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
#     school = School.objects.filter(pk=instance.school_id).first()
#     if school:
#         changed = False
#         if school.image == instance.url:
#             school.image, changed = None, True
#         if school.logo == instance.url:
#             school.logo, changed = None, True
#         if instance.url in (school.gallery or []):
#             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
#         if changed:
#             school.save()
#     if instance.file_id and instance.file_id.startswith('db:'):
#         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# class ClassFee(models.Model):
#     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
#     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
#     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
#     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
#     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
#     admissions_open = models.BooleanField(default=True)
#     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
#     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
#     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
#     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
#     one_time_fee = models.FloatField(default=0, blank=True, help_text='Admission / one-time charges in rupees. 0 = none.')
#     first_year_total = models.FloatField(default=0, blank=True, help_text='Total payable in the first year. 0 = not shown.')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_class_fees'
#         ordering = ['session', 'sort_order', 'id']

#     def __str__(self) -> str:
#         return f'{self.class_name} ({self.session})'











# class SchoolResource(models.Model):
#     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
#     title = models.CharField(max_length=150)
#     description = models.CharField(max_length=200, blank=True, default='')
#     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_resources'
#         ordering = ['sort_order', 'id']


# class SchoolResult(models.Model):
#     """School Results block (board exam performance)."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
#     year = models.PositiveSmallIntegerField(default=2025)
#     board = models.CharField(max_length=40, default='CBSE')
#     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
#     pass_percent = models.FloatField(default=0)
#     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
#     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

#     class Meta:
#         db_table = 'school_results'
#         ordering = ['-year', 'level', 'id']


# class SchoolVideo(models.Model):
#     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
#     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
#     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_videos'
#         ordering = ['sort_order', 'id']

#     def save(self, *args, **kwargs):
#         import re
#         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
#         if m_:
#             self.youtube_id = m_.group(1)
#         super().save(*args, **kwargs)


# class ImportBatch(models.Model):
#     """One bulk import (history + undo). `created_ids` are deleted on undo; `updated` holds the old values of filled fields."""
#     id = models.AutoField(primary_key=True)
#     created_at = models.DateTimeField(default=timezone.now)
#     by = models.CharField(max_length=150, blank=True, default='')
#     filename = models.CharField(max_length=300, blank=True, default='')
#     status_used = models.CharField(max_length=20, default='pending')
#     created = models.IntegerField(default=0)
#     updated_count = models.IntegerField(default=0)
#     skipped = models.IntegerField(default=0)
#     created_ids = ArrayField(models.IntegerField(), default=list, blank=True)
#     updated = models.JSONField(default=dict, blank=True)       # {"school_id": {"fields": {name: old}, "kinds": ["class_fees", ...]}}
#     skipped_rows = models.JSONField(default=list, blank=True)  # [[row, name, reason]]
#     undone_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'import_batches'
#         ordering = ['-created_at']

#     def __str__(self) -> str:
#         return f'Import #{self.pk} ({self.created_at:%d %b %Y %H:%M})'



# # ----------------------------------------------------------------------------- Dynamic SEO metadata
# class SeoTemplate(models.Model):
#     """Reusable title / meta-description template, e.g. "{school_name} in {city}, {state} | GurukulGateway"."""
#     id = models.AutoField(primary_key=True)
#     name = models.CharField(max_length=120)
#     page_type = models.CharField(max_length=30, default='school_profile', choices=[('school_profile', 'School profile page')])
#     title_template = models.TextField()
#     description_template = models.TextField()
#     scope = models.JSONField(default=dict, blank=True, help_text='Which schools it applies to: any of state, city, type, board. Empty = every school.')
#     priority = models.IntegerField(default=0, help_text='Higher wins when several scoped templates match')
#     is_default = models.BooleanField(default=False, help_text='The template used for every school no other template matches')
#     active = models.BooleanField(default=True)
#     created_by = models.CharField(max_length=150, blank=True, default='')
#     updated_by = models.CharField(max_length=150, blank=True, default='')
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'seo_templates'
#         ordering = ['-is_default', '-priority', 'name']

#     def __str__(self) -> str:
#         return self.name


# class SeoSetting(models.Model):
#     """Per-school SEO choices. Kept apart from the School row so profile data is never touched."""
#     school = models.OneToOneField(School, on_delete=models.CASCADE, related_name='seo', db_column='school_id')
#     title_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='title_template_id')
#     description_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='description_template_id')
#     noindex = models.BooleanField(default=False, help_text='Hide this school page from Google (robots noindex) and from the sitemap')
#     canonical_override = models.CharField(max_length=500, blank=True, default='')
#     og_image_override = models.CharField(max_length=500, blank=True, default='')
#     title_override_enabled = models.BooleanField(default=False)
#     title_override = models.CharField(max_length=300, blank=True, default='')
#     description_override_enabled = models.BooleanField(default=False)
#     description_override = models.TextField(blank=True, default='')
#     updated_by = models.CharField(max_length=150, blank=True, default='')
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'seo_settings'

#     def __str__(self) -> str:
#         return f'SEO for {self.school_id}'


# class SeoVersion(models.Model):
#     """History: the values before and after every change, who did it and when. One batch_id per bulk operation."""
#     id = models.AutoField(primary_key=True)
#     kind = models.CharField(max_length=10, choices=[('school', 'school'), ('template', 'template')])
#     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='template_id')
#     batch_id = models.CharField(max_length=36, db_index=True)
#     action = models.CharField(max_length=40)
#     old_values = models.JSONField(default=dict, blank=True)
#     new_values = models.JSONField(default=dict, blank=True)
#     meta = models.JSONField(default=dict, blank=True)
#     actor = models.CharField(max_length=150, blank=True, default='')
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'seo_versions'
#         ordering = ['-created_at', '-id']
#         indexes = [models.Index(fields=['school', '-created_at'], name='seo_ver_school_idx')]

#     def __str__(self) -> str:
#         return f'{self.kind} {self.action} #{self.pk}'


# class SlugRedirect(models.Model):
#     """Old public URL of a school whose slug was changed: /schools/<old_slug> redirects (301) to the school's current URL."""
#     old_slug = models.CharField(max_length=250, unique=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'slug_redirects'

#     def __str__(self) -> str:
#         return f'{self.old_slug} -> {self.school_id}'





















# # """
# # PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# # institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# # Mongo -> Postgres mapping rules (so nothing is lost):
# #   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
# #   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
# #     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
# #   * `schoolId` numbers become real foreign keys (column `school_id`).
# #   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
# #   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# # """
# # import secrets

# # from django.contrib.postgres.fields import ArrayField
# # from django.db import models, transaction
# # from django.utils import timezone

# # from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # # Preserve additional MongoDB fields without losing their original structure.
# # SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# # GENDERS = ['Co-ed', 'Boys', 'Girls']
# # SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# # HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# # RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
# #                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# # FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
# #                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# # PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
# #                     'Safety', 'Activities', 'Other']
# # ROLES = ['parent', 'school_owner', 'admin']
# # USER_STATUSES = ['active', 'suspended', 'deleted']


# # def new_oid() -> str:
# #     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
# #     return secrets.token_hex(12)


# # def choices(values):
# #     return [(v, v) for v in values]


# # class TimestampedModel(models.Model):
# #     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         abstract = True

# #     def save(self, *args, **kwargs):
# #         self.updated_at = timezone.now()
# #         if kwargs.get('update_fields') is not None:
# #             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
# #         super().save(*args, **kwargs)


# # class Counter(models.Model):
# #     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
# #     key = models.CharField(max_length=40, primary_key=True)
# #     seq = models.BigIntegerField(default=0)

# #     class Meta:
# #         db_table = 'counters'

# #     @classmethod
# #     def next(cls, key: str) -> int:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             obj.seq += 1
# #             obj.save(update_fields=['seq'])
# #             return obj.seq

# #     @classmethod
# #     def ensure_at_least(cls, key: str, value: int) -> None:
# #         with transaction.atomic():
# #             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
# #             if obj.seq < value:
# #                 obj.seq = value
# #                 obj.save(update_fields=['seq'])


# # class User(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
# #     first_name = models.CharField(max_length=60)
# #     last_name = models.CharField(max_length=60)
# #     email = models.EmailField(unique=True)
# #     phone = models.CharField(max_length=40, null=True, blank=True)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
# #     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
# #     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     last_login_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'users'

# #     def __str__(self) -> str:
# #         return f'{self.first_name} {self.last_name} <{self.email}>'


# # class RefreshSession(models.Model):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     family_id = models.CharField(max_length=64, db_index=True)
# #     token_hash = models.CharField(max_length=64, unique=True)
# #     expires_at = models.DateTimeField(db_index=True)
# #     revoked_at = models.DateTimeField(null=True, blank=True)
# #     user_agent = models.TextField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)
# #     updated_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'refresh_sessions'


# # class School(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
# #     slug = models.CharField(max_length=250, unique=True)
# #     name = models.CharField(max_length=300, db_index=True)
# #     initials = models.CharField(max_length=10, null=True, blank=True)
# #     city = models.CharField(max_length=150, db_index=True)
# #     state = models.CharField(max_length=150, db_index=True)
# #     area = models.CharField(max_length=200, default='', blank=True)
# #     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
# #     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
# #     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
# #     session = models.CharField(max_length=20, default='2027-28')
# #     description = models.TextField(default='', blank=True)
# #     hostel = models.BooleanField(default=False)
# #     rating = models.FloatField(default=0)
# #     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
# #     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
# #     fee_max = models.FloatField(default=0)
# #     fee_label = models.CharField(max_length=60, null=True, blank=True)
# #     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
# #     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
# #     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
# #     logo = models.TextField(null=True, blank=True)
# #     pin_recommended = models.BooleanField(default=False)
# #     branch_name = models.CharField(max_length=200, null=True, blank=True)
# #     is_main_campus = models.BooleanField(default=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     submitted_at = models.DateTimeField(null=True, blank=True)
# #     verified = models.BooleanField(default=False)
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     admissions_open = models.BooleanField(default=True)
# #     international = models.BooleanField(default=False)
# #     partner = models.BooleanField(default=False)
# #     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
# #     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
# #     image = models.TextField(null=True, blank=True)
# #     source_url = models.TextField(null=True, blank=True)
# #     views = models.IntegerField(null=True, blank=True)
# #     parent_rating = models.FloatField(null=True, blank=True)
# #     address = models.TextField(null=True, blank=True)
# #     lat = models.FloatField(null=True, blank=True)
# #     lng = models.FloatField(null=True, blank=True)
# #     founded = models.IntegerField(null=True, blank=True)
# #     highlights = ArrayField(models.TextField(), default=list, blank=True)
# #     gallery = ArrayField(models.TextField(), default=list, blank=True)
# #     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
# #     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
# #     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
# #     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
# #     campus_size = models.CharField(max_length=60, null=True, blank=True)
# #     boarding_type = models.CharField(max_length=60, null=True, blank=True)
# #     medium = models.CharField(max_length=100, null=True, blank=True)
# #     academic_session = models.CharField(max_length=60, null=True, blank=True)
# #     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
# #     application_fee = models.FloatField(null=True, blank=True)
# #     email = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     phone = models.CharField(max_length=60, null=True, blank=True)
# #     awards = ArrayField(models.TextField(), default=list, blank=True)
# #     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}

# #     mongo_extra = models.JSONField(default=dict, blank=True)


# #     class Meta:
# #         db_table = 'schools'
# #         indexes = [
# #             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
# #             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
# #         ]

# #     def __str__(self) -> str:
# #         return f'{self.name} ({self.city})'

# #     def __init__(self, *args, **kwargs):
# #         super().__init__(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)

# #     def fill_derived(self) -> None:
# #         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
# #         if not self.slug:
# #             self.slug = slug_for(self.name, self.area, self.city)
# #         if not self.initials:
# #             self.initials = initials_for(self.name)
# #         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
# #             self.class_levels = class_levels_for(self.classes)
# #         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
# #             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
# #         if self.fee_max < self.fee_min:
# #             self.fee_max = self.fee_min

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('school')
# #         self.fill_derived()
# #         super().save(*args, **kwargs)
# #         self._orig = (self.classes, self.fee_min, self.fee_max)


# # class Review(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     author = models.CharField(max_length=120)
# #     role = models.CharField(max_length=40, default='Parent', blank=True)
# #     rating = models.FloatField()
# #     title = models.CharField(max_length=200, null=True, blank=True)
# #     text = models.TextField(default='', blank=True)
# #     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
# #     verified = models.BooleanField(default=False)
# #     helpful = models.IntegerField(default=0)
# #     reviewed_on = models.DateTimeField(default=timezone.now)
# #     source = models.CharField(max_length=80, null=True, blank=True)
# #     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

# #     class Meta:
# #         db_table = 'reviews'
# #         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('review')
# #         super().save(*args, **kwargs)


# # class Facility(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
# #     name = models.CharField(max_length=120)
# #     description = models.TextField(default='', blank=True)
# #     available = models.BooleanField(default=True)  # false = shown as "No Gym"
# #     icon = models.TextField(null=True, blank=True)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'facilities'
# #         verbose_name_plural = 'facilities'
# #         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('facility')
# #         super().save(*args, **kwargs)


# # class Photo(TimestampedModel):
# #     id = models.IntegerField(primary_key=True)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     url = models.TextField()
# #     caption = models.CharField(max_length=200, default='', blank=True)
# #     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
# #     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
# #     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
# #     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
# #     is_cover = models.BooleanField(default=False)
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'photos'
# #         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

# #     def save(self, *args, **kwargs):
# #         if self._state.adding and self.id is None:
# #             self.id = Counter.next('photo')
# #         super().save(*args, **kwargs)


# # REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# # class Institution(TimestampedModel):
# #     """The brand / trust an owner manages. One per owner."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     name = models.CharField(max_length=200)
# #     trust_name = models.CharField(max_length=200, null=True, blank=True)
# #     website = models.CharField(max_length=200, null=True, blank=True)
# #     description = models.TextField(null=True, blank=True)
# #     founded_year = models.IntegerField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'institutions'

# #     def __str__(self) -> str:
# #         return self.name


# # class SchoolRegistration(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school_name = models.CharField(max_length=160)
# #     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
# #     school_email = models.CharField(max_length=254)
# #     school_phone = models.CharField(max_length=40)
# #     website = models.CharField(max_length=300, null=True, blank=True)
# #     owner_name = models.CharField(max_length=120)
# #     owner_email = models.CharField(max_length=254, null=True, blank=True)
# #     owner_phone = models.CharField(max_length=40, null=True, blank=True)
# #     email_verified = models.BooleanField(default=False)
# #     phone_verified = models.BooleanField(default=False)
# #     consent_at = models.DateTimeField(null=True, blank=True)
# #     signup_ip = models.CharField(max_length=64, null=True, blank=True)
# #     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
# #     state = models.CharField(max_length=100)
# #     city = models.CharField(max_length=100)
# #     locality = models.CharField(max_length=150, default='', blank=True)
# #     address = models.TextField()
# #     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
# #     verified = models.BooleanField(default=False)
# #     review_note = models.TextField(null=True, blank=True)
# #     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
# #     reviewed_at = models.DateTimeField(null=True, blank=True)
# #     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

# #     class Meta:
# #         db_table = 'school_registrations'

# #     def __str__(self) -> str:
# #         return f'{self.school_name} ({self.status})'


# # class Notification(models.Model):
# #     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
# #     type = models.CharField(max_length=60)
# #     title = models.TextField()
# #     body = models.TextField(default='', blank=True)
# #     link = models.TextField(null=True, blank=True)
# #     read_at = models.DateTimeField(null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'notifications'
# #         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# # class Captcha(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     cid = models.CharField(max_length=64, unique=True)
# #     answer_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField(db_index=True)
# #     used_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'captchas'


# # class SignupVerification(TimestampedModel):
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
# #     target = models.CharField(max_length=254, db_index=True)
# #     code_hash = models.CharField(max_length=128)
# #     expires_at = models.DateTimeField()
# #     attempts = models.IntegerField(default=0)
# #     verified_at = models.DateTimeField(null=True, blank=True)
# #     consumed_at = models.DateTimeField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)

# #     class Meta:
# #         db_table = 'signup_verifications'


# # class AuditLog(models.Model):
# #     """Who did what to which record."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
# #     action = models.CharField(max_length=80, db_index=True)
# #     target_type = models.CharField(max_length=60)
# #     target_id = models.CharField(max_length=60)
# #     meta = models.JSONField(null=True, blank=True)
# #     ip = models.CharField(max_length=64, null=True, blank=True)
# #     created_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'audit_logs'


# # class Enquiry(TimestampedModel):
# #     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
# #     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     parent_name = models.CharField(max_length=120)
# #     email = models.CharField(max_length=254, null=True, blank=True)
# #     phone = models.CharField(max_length=40)
# #     class_applying = models.CharField(max_length=40, null=True, blank=True)
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

# #     class Meta:
# #         db_table = 'enquiries'
# #         verbose_name_plural = 'enquiries'

# #     def __str__(self) -> str:
# #         return f'{self.parent_name} -> {self.school_id}'


# # class Admission(TimestampedModel):
# #     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
# #     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
# #     student_name = models.CharField(max_length=100)
# #     dob = models.DateField()
# #     gender = models.CharField(max_length=10)
# #     class_applying = models.CharField(max_length=40)
# #     session = models.CharField(max_length=20, default='', blank=True)
# #     previous_school = models.CharField(max_length=160, default='', blank=True)
# #     guardian_name = models.CharField(max_length=100)
# #     relation = models.CharField(max_length=20)
# #     phone = models.CharField(max_length=20)
# #     email = models.CharField(max_length=254)
# #     address = models.TextField()
# #     message = models.TextField(default='', blank=True)
# #     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
# #     review_note = models.TextField(default='', blank=True)
# #     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
# #     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
# #     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
# #     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
# #     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
# #     paid_at = models.DateTimeField(null=True, blank=True)

# #     DEFAULT_FEE = 500  # used when the school has not set an application fee

# #     class Meta:
# #         db_table = 'admissions'
# #         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

# #     def save(self, *args, **kwargs):
# #         if not self.reference or not self.slug:
# #             for _ in range(20):
# #                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
# #                 ref = f'GG-{timezone.now().year}-{token}'
# #                 if not Admission.objects.filter(reference=ref).exists():
# #                     break
# #             self.reference = self.reference or ref
# #             if not self.slug:
# #                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
# #                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
# #         super().save(*args, **kwargs)

# #     def __str__(self) -> str:
# #         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# # class Payment(TimestampedModel):
# #     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
# #     amount = models.IntegerField()
# #     method = models.CharField(max_length=20)
# #     status = models.CharField(max_length=10, default='success')
# #     transaction_id = models.CharField(max_length=30, unique=True)
# #     receipt_no = models.CharField(max_length=30, unique=True)
# #     paid_at = models.DateTimeField(default=timezone.now)

# #     class Meta:
# #         db_table = 'admission_payments'

# #     def __str__(self) -> str:
# #         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# # class AdmissionFile(TimestampedModel):
# #     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
# #     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
# #     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=60)
# #     size = models.IntegerField()
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'admission_files'

# #     def __str__(self) -> str:
# #         return f'{self.kind}: {self.file_name}'


# # class StoredImage(TimestampedModel):
# #     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
# #     and served at /api/media/<id>."""
# #     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
# #     file_name = models.CharField(max_length=120)
# #     content_type = models.CharField(max_length=40)
# #     size = models.IntegerField()
# #     folder = models.CharField(max_length=200, default='', blank=True)
# #     data = models.BinaryField(editable=False)

# #     class Meta:
# #         db_table = 'stored_images'

# #     def __str__(self) -> str:
# #         return self.file_name


# # # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# # class HomeSection(TimestampedModel):
# #     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
# #     id = models.AutoField(primary_key=True)
# #     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
# #     title = models.CharField(max_length=120)
# #     is_active = models.BooleanField(default=True)
# #     start_at = models.DateTimeField(null=True, blank=True)
# #     end_at = models.DateTimeField(null=True, blank=True)

# #     class Meta:
# #         db_table = 'home_sections_admin'
# #         ordering = ['key']

# #     def __str__(self) -> str:
# #         return self.title

# #     def is_live(self, now=None) -> bool:
# #         now = now or timezone.now()
# #         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# # class HomeSectionItem(models.Model):
# #     id = models.AutoField(primary_key=True)
# #     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
# #     sort_order = models.IntegerField(default=0)

# #     class Meta:
# #         db_table = 'home_section_items'
# #         ordering = ['sort_order', 'id']
# #         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# # class SiteSetting(models.Model):
# #     """Limits, feature flags and the maintenance banner (key/value)."""
# #     key = models.CharField(max_length=60, primary_key=True)
# #     value = models.TextField(blank=True, default='')
# #     note = models.CharField(max_length=200, blank=True, default='')

# #     class Meta:
# #         db_table = 'site_settings'

# #     def __str__(self) -> str:
# #         return self.key


# # from django.db.models.signals import post_delete  # noqa: E402
# # from django.dispatch import receiver  # noqa: E402


# # @receiver(post_delete, sender=Photo)
# # def photo_deleted(sender, instance, **kwargs):
# #     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
# #     school = School.objects.filter(pk=instance.school_id).first()
# #     if school:
# #         changed = False
# #         if school.image == instance.url:
# #             school.image, changed = None, True
# #         if school.logo == instance.url:
# #             school.logo, changed = None, True
# #         if instance.url in (school.gallery or []):
# #             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
# #         if changed:
# #             school.save()
# #     if instance.file_id and instance.file_id.startswith('db:'):
# #         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# # SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# # class ClassFee(models.Model):
# #     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
# #     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
# #     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
# #     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
# #     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
# #     admissions_open = models.BooleanField(default=True)
# #     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
# #     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
# #     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
# #     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_class_fees'
# #         ordering = ['session', 'sort_order', 'id']

# #     def __str__(self) -> str:
# #         return f'{self.class_name} ({self.session})'


# # class SchoolResource(models.Model):
# #     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
# #     title = models.CharField(max_length=150)
# #     description = models.CharField(max_length=200, blank=True, default='')
# #     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_resources'
# #         ordering = ['sort_order', 'id']


# # class SchoolResult(models.Model):
# #     """School Results block (board exam performance)."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
# #     year = models.PositiveSmallIntegerField(default=2025)
# #     board = models.CharField(max_length=40, default='CBSE')
# #     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
# #     pass_percent = models.FloatField(default=0)
# #     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
# #     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

# #     class Meta:
# #         db_table = 'school_results'
# #         ordering = ['-year', 'level', 'id']


# # class SchoolVideo(models.Model):
# #     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
# #     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
# #     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
# #     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
# #     sort_order = models.PositiveSmallIntegerField(default=0)

# #     class Meta:
# #         db_table = 'school_videos'
# #         ordering = ['sort_order', 'id']

# #     def save(self, *args, **kwargs):
# #         import re
# #         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
# #         if m_:
# #             self.youtube_id = m_.group(1)
# #         super().save(*args, **kwargs)






























































# """
# PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# Mongo -> Postgres mapping rules (so nothing is lost):
#   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
#   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
#     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
#   * `schoolId` numbers become real foreign keys (column `school_id`).
#   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
#   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# """
# import secrets

# from django.contrib.postgres.fields import ArrayField
# from django.db import models, transaction
# from django.utils import timezone

# from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # Preserve additional MongoDB fields without losing their original structure.
# SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# GENDERS = ['Co-ed', 'Boys', 'Girls']
# SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
#                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
#                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
#                     'Safety', 'Activities', 'Other']
# ROLES = ['parent', 'school_owner', 'admin']
# USER_STATUSES = ['active', 'suspended', 'deleted']


# def new_oid() -> str:
#     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
#     return secrets.token_hex(12)


# def choices(values):
#     return [(v, v) for v in values]


# class TimestampedModel(models.Model):
#     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         abstract = True

#     def save(self, *args, **kwargs):
#         self.updated_at = timezone.now()
#         if kwargs.get('update_fields') is not None:
#             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
#         super().save(*args, **kwargs)


# class Counter(models.Model):
#     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
#     key = models.CharField(max_length=40, primary_key=True)
#     seq = models.BigIntegerField(default=0)

#     class Meta:
#         db_table = 'counters'

#     @classmethod
#     def next(cls, key: str) -> int:
#         with transaction.atomic():
#             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
#             obj.seq += 1
#             obj.save(update_fields=['seq'])
#             return obj.seq

#     @classmethod
#     def ensure_at_least(cls, key: str, value: int) -> None:
#         with transaction.atomic():
#             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
#             if obj.seq < value:
#                 obj.seq = value
#                 obj.save(update_fields=['seq'])


# class User(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
#     first_name = models.CharField(max_length=60)
#     last_name = models.CharField(max_length=60)
#     email = models.EmailField(unique=True)
#     phone = models.CharField(max_length=40, null=True, blank=True)
#     class_applying = models.CharField(max_length=40, null=True, blank=True)
#     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
#     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
#     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
#     email_verified = models.BooleanField(default=False)
#     phone_verified = models.BooleanField(default=False)
#     last_login_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'users'

#     def __str__(self) -> str:
#         return f'{self.first_name} {self.last_name} <{self.email}>'


# class RefreshSession(models.Model):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
#     family_id = models.CharField(max_length=64, db_index=True)
#     token_hash = models.CharField(max_length=64, unique=True)
#     expires_at = models.DateTimeField(db_index=True)
#     revoked_at = models.DateTimeField(null=True, blank=True)
#     user_agent = models.TextField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'refresh_sessions'


# class SchoolOwner(TimestampedModel):
#     """The person / company behind one or more schools (a "vendor"). ADMIN-ONLY data: it is never put in the public API,
#     so it can not appear on the listing or profile pages. Not the same as School.owner (that is a website login account)."""
#     name = models.CharField('Owner name', max_length=150, db_index=True)
#     email = models.EmailField('Email', unique=True)
#     phone = models.CharField('Phone number', max_length=40, blank=True, default='')
#     designation = models.CharField('Designation', max_length=120, blank=True, default='', help_text='e.g. Director, Chairman, Principal, Trustee')
#     vendor_name = models.CharField('Vendor name', max_length=200, blank=True, default='', db_index=True, help_text='Company / trust / society name')
#     notes = models.TextField('Private notes', blank=True, default='')

#     class Meta:
#         db_table = 'school_owners'
#         ordering = ['name']
#         verbose_name = 'school owner (vendor)'
#         verbose_name_plural = 'school owners (vendors)'

#     def save(self, *args, **kwargs):
#         self.email = (self.email or '').strip().lower()
#         super().save(*args, **kwargs)

#     def __str__(self) -> str:  # always 3 parts, the admin form's live card splits on " — "
#         return f'{self.name} — {self.vendor_name or "no vendor name"} — {self.email}'


# class School(TimestampedModel):
#     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
#     slug = models.CharField(max_length=250, unique=True)
#     name = models.CharField(max_length=300, db_index=True)
#     initials = models.CharField(max_length=10, null=True, blank=True)
#     city = models.CharField(max_length=150, db_index=True)
#     state = models.CharField(max_length=150, db_index=True)
#     area = models.CharField(max_length=200, default='', blank=True)
#     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
#     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
#     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
#     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
#     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
#     session = models.CharField(max_length=20, default='2027-28')
#     description = models.TextField(default='', blank=True)
#     hostel = models.BooleanField(default=False)
#     rating = models.FloatField(default=0)
#     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
#     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
#     fee_max = models.FloatField(default=0)
#     fee_label = models.CharField(max_length=60, null=True, blank=True)
#     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
#     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
#     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
#     logo = models.TextField(null=True, blank=True)
#     pin_recommended = models.BooleanField(default=False)
#     branch_name = models.CharField(max_length=200, null=True, blank=True)
#     is_main_campus = models.BooleanField(default=True)
#     review_note = models.TextField(null=True, blank=True)
#     submitted_at = models.DateTimeField(null=True, blank=True)
#     verified = models.BooleanField(default=False)
#     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
#     vendor = models.ForeignKey('SchoolOwner', null=True, blank=True, on_delete=models.SET_NULL, related_name='schools', db_column='vendor_id',
#                                verbose_name='School owner (vendor)', help_text='Admin-only. Never shown on the listing or profile pages.')
#     admissions_open = models.BooleanField(default=True)
#     international = models.BooleanField(default=False)
#     partner = models.BooleanField(default=False)
#     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
#     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
#     image = models.TextField(null=True, blank=True)
#     source_url = models.TextField(null=True, blank=True)
#     views = models.IntegerField(null=True, blank=True)
#     parent_rating = models.FloatField(null=True, blank=True)
#     address = models.TextField(null=True, blank=True)
#     lat = models.FloatField(null=True, blank=True)
#     lng = models.FloatField(null=True, blank=True)
#     founded = models.IntegerField(null=True, blank=True)
#     highlights = ArrayField(models.TextField(), default=list, blank=True)
#     gallery = ArrayField(models.TextField(), default=list, blank=True)
#     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
#     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
#     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
#     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
#     campus_size = models.CharField(max_length=60, null=True, blank=True)
#     boarding_type = models.CharField(max_length=60, null=True, blank=True)
#     medium = models.CharField(max_length=100, null=True, blank=True)
#     academic_session = models.CharField(max_length=60, null=True, blank=True)
#     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
#     application_fee = models.FloatField(null=True, blank=True)
#     email = models.CharField(max_length=200, null=True, blank=True)
#     website = models.CharField(max_length=300, null=True, blank=True)
#     phone = models.CharField(max_length=60, null=True, blank=True)
#     awards = ArrayField(models.TextField(), default=list, blank=True)
#     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}
#     faqs = models.JSONField(default=list, blank=True, help_text='[{q, a}] shown in the FAQs section above the automatic answers')
#     documents_required = ArrayField(models.CharField(max_length=120), default=list, blank=True)
#     documents_optional = ArrayField(models.CharField(max_length=120), default=list, blank=True)
#     admission_steps = ArrayField(models.TextField(), default=list, blank=True)

#     mongo_extra = models.JSONField(default=dict, blank=True)


#     class Meta:
#         db_table = 'schools'
#         indexes = [
#             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
#             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
#         ]

#     def __str__(self) -> str:
#         return f'{self.name} ({self.city})'

#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         self._orig = (self.classes, self.fee_min, self.fee_max)
#         self._orig_slug = self.slug


#     def fill_derived(self) -> None:
#         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
#         if not self.slug:
#             self.slug = slug_for(self.name, self.area, self.city)
#         if not self.initials:
#             self.initials = initials_for(self.name)
#         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
#             self.class_levels = class_levels_for(self.classes)
#         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
#             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
#         if self.fee_max < self.fee_min:
#             self.fee_max = self.fee_min

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('school')
#         old_slug = None if self._state.adding else getattr(self, '_orig_slug', None)
#         self.fill_derived()
#         super().save(*args, **kwargs)
#         self._orig = (self.classes, self.fee_min, self.fee_max)
#         if old_slug and self.slug and old_slug != self.slug:  # keep the old public URL alive with a permanent redirect
#             SlugRedirect.objects.filter(old_slug=self.slug).delete()  # never redirect away from a live URL (no loops)
#             SlugRedirect.objects.update_or_create(old_slug=old_slug, defaults={'school_id': self.pk})
#         self._orig_slug = self.slug  # always remember the saved slug (also for objects created in this same process)

# class Review(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     author = models.CharField(max_length=120)
#     role = models.CharField(max_length=40, default='Parent', blank=True)
#     rating = models.FloatField()
#     title = models.CharField(max_length=200, null=True, blank=True)
#     text = models.TextField(default='', blank=True)
#     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
#     verified = models.BooleanField(default=False)
#     helpful = models.IntegerField(default=0)
#     reviewed_on = models.DateTimeField(default=timezone.now)
#     source = models.CharField(max_length=80, null=True, blank=True)
#     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

#     class Meta:
#         db_table = 'reviews'
#         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('review')
#         super().save(*args, **kwargs)


# class Facility(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
#     name = models.CharField(max_length=120)
#     description = models.TextField(default='', blank=True)
#     available = models.BooleanField(default=True)  # false = shown as "No Gym"
#     icon = models.TextField(null=True, blank=True)
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'facilities'
#         verbose_name_plural = 'facilities'
#         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('facility')
#         super().save(*args, **kwargs)


# class Photo(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     url = models.TextField()
#     caption = models.CharField(max_length=200, default='', blank=True)
#     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
#     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
#     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
#     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
#     review_note = models.TextField(null=True, blank=True)
#     reviewed_at = models.DateTimeField(null=True, blank=True)
#     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
#     is_cover = models.BooleanField(default=False)
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'photos'
#         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('photo')
#         super().save(*args, **kwargs)


# REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# class Institution(TimestampedModel):
#     """The brand / trust an owner manages. One per owner."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
#     name = models.CharField(max_length=200)
#     trust_name = models.CharField(max_length=200, null=True, blank=True)
#     website = models.CharField(max_length=200, null=True, blank=True)
#     description = models.TextField(null=True, blank=True)
#     founded_year = models.IntegerField(null=True, blank=True)

#     class Meta:
#         db_table = 'institutions'

#     def __str__(self) -> str:
#         return self.name


# class SchoolRegistration(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school_name = models.CharField(max_length=160)
#     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
#     school_email = models.CharField(max_length=254)
#     school_phone = models.CharField(max_length=40)
#     website = models.CharField(max_length=300, null=True, blank=True)
#     owner_name = models.CharField(max_length=120)
#     owner_email = models.CharField(max_length=254, null=True, blank=True)
#     owner_phone = models.CharField(max_length=40, null=True, blank=True)
#     email_verified = models.BooleanField(default=False)
#     phone_verified = models.BooleanField(default=False)
#     consent_at = models.DateTimeField(null=True, blank=True)
#     signup_ip = models.CharField(max_length=64, null=True, blank=True)
#     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
#     state = models.CharField(max_length=100)
#     city = models.CharField(max_length=100)
#     locality = models.CharField(max_length=150, default='', blank=True)
#     address = models.TextField()
#     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
#     verified = models.BooleanField(default=False)
#     review_note = models.TextField(null=True, blank=True)
#     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
#     reviewed_at = models.DateTimeField(null=True, blank=True)
#     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

#     class Meta:
#         db_table = 'school_registrations'

#     def __str__(self) -> str:
#         return f'{self.school_name} ({self.status})'


# class Notification(models.Model):
#     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
#     type = models.CharField(max_length=60)
#     title = models.TextField()
#     body = models.TextField(default='', blank=True)
#     link = models.TextField(null=True, blank=True)
#     read_at = models.DateTimeField(null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'notifications'
#         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# class Captcha(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     cid = models.CharField(max_length=64, unique=True)
#     answer_hash = models.CharField(max_length=128)
#     expires_at = models.DateTimeField(db_index=True)
#     used_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'captchas'


# class SignupVerification(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
#     target = models.CharField(max_length=254, db_index=True)
#     code_hash = models.CharField(max_length=128)
#     expires_at = models.DateTimeField()
#     attempts = models.IntegerField(default=0)
#     verified_at = models.DateTimeField(null=True, blank=True)
#     consumed_at = models.DateTimeField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)

#     class Meta:
#         db_table = 'signup_verifications'


# class AuditLog(models.Model):
#     """Who did what to which record."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
#     action = models.CharField(max_length=80, db_index=True)
#     target_type = models.CharField(max_length=60)
#     target_id = models.CharField(max_length=60)
#     meta = models.JSONField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'audit_logs'


# class Enquiry(TimestampedModel):
#     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
#     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     parent_name = models.CharField(max_length=120)
#     email = models.CharField(max_length=254, null=True, blank=True)
#     phone = models.CharField(max_length=40)
#     class_applying = models.CharField(max_length=40, null=True, blank=True)
#     message = models.TextField(default='', blank=True)
#     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

#     class Meta:
#         db_table = 'enquiries'
#         verbose_name_plural = 'enquiries'

#     def __str__(self) -> str:
#         return f'{self.parent_name} -> {self.school_id}'


# class Admission(TimestampedModel):
#     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
#     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
#     student_name = models.CharField(max_length=100)
#     dob = models.DateField()
#     gender = models.CharField(max_length=10)
#     class_applying = models.CharField(max_length=40)
#     session = models.CharField(max_length=20, default='', blank=True)
#     previous_school = models.CharField(max_length=160, default='', blank=True)
#     guardian_name = models.CharField(max_length=100)
#     relation = models.CharField(max_length=20)
#     phone = models.CharField(max_length=20)
#     email = models.CharField(max_length=254)
#     address = models.TextField()
#     message = models.TextField(default='', blank=True)
#     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
#     review_note = models.TextField(default='', blank=True)
#     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
#     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
#     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
#     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
#     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
#     paid_at = models.DateTimeField(null=True, blank=True)

#     DEFAULT_FEE = 500  # used when the school has not set an application fee

#     class Meta:
#         db_table = 'admissions'
#         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

#     def save(self, *args, **kwargs):
#         if not self.reference or not self.slug:
#             for _ in range(20):
#                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
#                 ref = f'GG-{timezone.now().year}-{token}'
#                 if not Admission.objects.filter(reference=ref).exists():
#                     break
#             self.reference = self.reference or ref
#             if not self.slug:
#                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
#                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
#         super().save(*args, **kwargs)

#     def __str__(self) -> str:
#         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# class Payment(TimestampedModel):
#     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
#     amount = models.IntegerField()
#     method = models.CharField(max_length=20)
#     status = models.CharField(max_length=10, default='success')
#     transaction_id = models.CharField(max_length=30, unique=True)
#     receipt_no = models.CharField(max_length=30, unique=True)
#     paid_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'admission_payments'

#     def __str__(self) -> str:
#         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# class AdmissionFile(TimestampedModel):
#     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
#     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
#     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
#     file_name = models.CharField(max_length=120)
#     content_type = models.CharField(max_length=60)
#     size = models.IntegerField()
#     data = models.BinaryField(editable=False)

#     class Meta:
#         db_table = 'admission_files'

#     def __str__(self) -> str:
#         return f'{self.kind}: {self.file_name}'


# class StoredImage(TimestampedModel):
#     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
#     and served at /api/media/<id>."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     file_name = models.CharField(max_length=120)
#     content_type = models.CharField(max_length=40)
#     size = models.IntegerField()
#     folder = models.CharField(max_length=200, default='', blank=True)
#     data = models.BinaryField(editable=False)

#     class Meta:
#         db_table = 'stored_images'

#     def __str__(self) -> str:
#         return self.file_name


# # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# class HomeSection(TimestampedModel):
#     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
#     id = models.AutoField(primary_key=True)
#     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
#     title = models.CharField(max_length=120)
#     is_active = models.BooleanField(default=True)
#     start_at = models.DateTimeField(null=True, blank=True)
#     end_at = models.DateTimeField(null=True, blank=True)
#     sort_order = models.IntegerField(default=0, help_text='Lower number = higher on the home page')

#     class Meta:
#         db_table = 'home_sections_admin'
#         ordering = ['sort_order', 'key']

#     def __str__(self) -> str:
#         return self.title

#     def is_live(self, now=None) -> bool:
#         now = now or timezone.now()
#         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# class HomeSectionItem(models.Model):
#     id = models.AutoField(primary_key=True)
#     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'home_section_items'
#         ordering = ['sort_order', 'id']
#         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# class SiteSetting(models.Model):
#     """Limits, feature flags and the maintenance banner (key/value)."""
#     key = models.CharField(max_length=60, primary_key=True)
#     value = models.TextField(blank=True, default='')
#     note = models.CharField(max_length=200, blank=True, default='')

#     class Meta:
#         db_table = 'site_settings'

#     def __str__(self) -> str:
#         return self.key


# from django.db.models.signals import post_delete  # noqa: E402
# from django.dispatch import receiver  # noqa: E402


# @receiver(post_delete, sender=Photo)
# def photo_deleted(sender, instance, **kwargs):
#     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
#     school = School.objects.filter(pk=instance.school_id).first()
#     if school:
#         changed = False
#         if school.image == instance.url:
#             school.image, changed = None, True
#         if school.logo == instance.url:
#             school.logo, changed = None, True
#         if instance.url in (school.gallery or []):
#             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
#         if changed:
#             school.save()
#     if instance.file_id and instance.file_id.startswith('db:'):
#         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# class ClassFee(models.Model):
#     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
#     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
#     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
#     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
#     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
#     admissions_open = models.BooleanField(default=True)
#     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
#     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
#     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
#     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_class_fees'
#         ordering = ['session', 'sort_order', 'id']

#     def __str__(self) -> str:
#         return f'{self.class_name} ({self.session})'











# class SchoolResource(models.Model):
#     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
#     title = models.CharField(max_length=150)
#     description = models.CharField(max_length=200, blank=True, default='')
#     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_resources'
#         ordering = ['sort_order', 'id']


# class SchoolResult(models.Model):
#     """School Results block (board exam performance)."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
#     year = models.PositiveSmallIntegerField(default=2025)
#     board = models.CharField(max_length=40, default='CBSE')
#     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
#     pass_percent = models.FloatField(default=0)
#     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
#     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

#     class Meta:
#         db_table = 'school_results'
#         ordering = ['-year', 'level', 'id']


# class SchoolVideo(models.Model):
#     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
#     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
#     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_videos'
#         ordering = ['sort_order', 'id']

#     def save(self, *args, **kwargs):
#         import re
#         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
#         if m_:
#             self.youtube_id = m_.group(1)
#         super().save(*args, **kwargs)


# class ImportBatch(models.Model):
#     """One bulk import (history + undo). `created_ids` are deleted on undo; `updated` holds the old values of filled fields."""
#     id = models.AutoField(primary_key=True)
#     created_at = models.DateTimeField(default=timezone.now)
#     by = models.CharField(max_length=150, blank=True, default='')
#     filename = models.CharField(max_length=300, blank=True, default='')
#     status_used = models.CharField(max_length=20, default='pending')
#     created = models.IntegerField(default=0)
#     updated_count = models.IntegerField(default=0)
#     skipped = models.IntegerField(default=0)
#     created_ids = ArrayField(models.IntegerField(), default=list, blank=True)
#     updated = models.JSONField(default=dict, blank=True)       # {"school_id": {"fields": {name: old}, "kinds": ["class_fees", ...]}}
#     skipped_rows = models.JSONField(default=list, blank=True)  # [[row, name, reason]]
#     undone_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'import_batches'
#         ordering = ['-created_at']

#     def __str__(self) -> str:
#         return f'Import #{self.pk} ({self.created_at:%d %b %Y %H:%M})'



# # ----------------------------------------------------------------------------- Dynamic SEO metadata
# class SeoTemplate(models.Model):
#     """Reusable title / meta-description template, e.g. "{school_name} in {city}, {state} | GurukulGateway"."""
#     id = models.AutoField(primary_key=True)
#     name = models.CharField(max_length=120)
#     page_type = models.CharField(max_length=30, default='school_profile', choices=[('school_profile', 'School profile page')])
#     title_template = models.TextField()
#     description_template = models.TextField()
#     scope = models.JSONField(default=dict, blank=True, help_text='Which schools it applies to: any of state, city, type, board. Empty = every school.')
#     priority = models.IntegerField(default=0, help_text='Higher wins when several scoped templates match')
#     is_default = models.BooleanField(default=False, help_text='The template used for every school no other template matches')
#     active = models.BooleanField(default=True)
#     created_by = models.CharField(max_length=150, blank=True, default='')
#     updated_by = models.CharField(max_length=150, blank=True, default='')
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'seo_templates'
#         ordering = ['-is_default', '-priority', 'name']

#     def __str__(self) -> str:
#         return self.name


# class SeoSetting(models.Model):
#     """Per-school SEO choices. Kept apart from the School row so profile data is never touched."""
#     school = models.OneToOneField(School, on_delete=models.CASCADE, related_name='seo', db_column='school_id')
#     title_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='title_template_id')
#     description_template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='description_template_id')
#     noindex = models.BooleanField(default=False, help_text='Hide this school page from Google (robots noindex) and from the sitemap')
#     canonical_override = models.CharField(max_length=500, blank=True, default='')
#     og_image_override = models.CharField(max_length=500, blank=True, default='')
#     title_override_enabled = models.BooleanField(default=False)
#     title_override = models.CharField(max_length=300, blank=True, default='')
#     description_override_enabled = models.BooleanField(default=False)
#     description_override = models.TextField(blank=True, default='')
#     updated_by = models.CharField(max_length=150, blank=True, default='')
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'seo_settings'

#     def __str__(self) -> str:
#         return f'SEO for {self.school_id}'


# class SeoVersion(models.Model):
#     """History: the values before and after every change, who did it and when. One batch_id per bulk operation."""
#     id = models.AutoField(primary_key=True)
#     kind = models.CharField(max_length=10, choices=[('school', 'school'), ('template', 'template')])
#     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     template = models.ForeignKey(SeoTemplate, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='template_id')
#     batch_id = models.CharField(max_length=36, db_index=True)
#     action = models.CharField(max_length=40)
#     old_values = models.JSONField(default=dict, blank=True)
#     new_values = models.JSONField(default=dict, blank=True)
#     meta = models.JSONField(default=dict, blank=True)
#     actor = models.CharField(max_length=150, blank=True, default='')
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'seo_versions'
#         ordering = ['-created_at', '-id']
#         indexes = [models.Index(fields=['school', '-created_at'], name='seo_ver_school_idx')]

#     def __str__(self) -> str:
#         return f'{self.kind} {self.action} #{self.pk}'


# class SlugRedirect(models.Model):
#     """Old public URL of a school whose slug was changed: /schools/<old_slug> redirects (301) to the school's current URL."""
#     old_slug = models.CharField(max_length=250, unique=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'slug_redirects'

#     def __str__(self) -> str:
#         return f'{self.old_slug} -> {self.school_id}'

















































# """
# PostgreSQL models for every MongoDB collection (users, schools, reviews, facilities, photos, counters, refreshsessions,
# institutions, schoolregistrations, notifications, captchas, signupverifications, auditlogs).

# Mongo -> Postgres mapping rules (so nothing is lost):
#   * Numeric ids (School/Review/Facility/Photo `id`) are kept as the primary key, unchanged.
#   * Mongo ObjectIds (User, RefreshSession) are kept as 24-char string primary keys, unchanged,
#     so JWT cookies (`sub` = ObjectId) stay valid after the switch.
#   * `schoolId` numbers become real foreign keys (column `school_id`).
#   * Arrays of strings -> Postgres ARRAY; nested objects/arrays of objects -> JSONB.
#   * createdAt / updatedAt are copied verbatim (not auto_now), see TimestampedModel.
# """
# import secrets

# from django.contrib.postgres.fields import ArrayField
# from django.db import models, transaction
# from django.utils import timezone

# from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# # Preserve additional MongoDB fields without losing their original structure.
# SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
# GENDERS = ['Co-ed', 'Boys', 'Girls']
# SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
# HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
# RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
#                'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
# FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
#                    'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
# PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
#                     'Safety', 'Activities', 'Other']
# ROLES = ['parent', 'school_owner', 'admin']
# USER_STATUSES = ['active', 'suspended', 'deleted']


# def new_oid() -> str:
#     """24-hex id, same shape as a Mongo ObjectId, for rows created after the migration."""
#     return secrets.token_hex(12)


# def choices(values):
#     return [(v, v) for v in values]


# class TimestampedModel(models.Model):
#     """Mongoose `timestamps: true`. Plain fields (not auto_now) so migrated values are preserved exactly."""
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         abstract = True

#     def save(self, *args, **kwargs):
#         self.updated_at = timezone.now()
#         if kwargs.get('update_fields') is not None:
#             kwargs['update_fields'] = list(set(kwargs['update_fields']) | {'updated_at'})
#         super().save(*args, **kwargs)


# class Counter(models.Model):
#     """Port of the Mongo `counters` collection: atomic auto-increment for the numeric ids."""
#     key = models.CharField(max_length=40, primary_key=True)
#     seq = models.BigIntegerField(default=0)

#     class Meta:
#         db_table = 'counters'

#     @classmethod
#     def next(cls, key: str) -> int:
#         with transaction.atomic():
#             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
#             obj.seq += 1
#             obj.save(update_fields=['seq'])
#             return obj.seq

#     @classmethod
#     def ensure_at_least(cls, key: str, value: int) -> None:
#         with transaction.atomic():
#             obj, _ = cls.objects.select_for_update().get_or_create(key=key)
#             if obj.seq < value:
#                 obj.seq = value
#                 obj.save(update_fields=['seq'])


# class User(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)  # Mongo ObjectId, unchanged
#     first_name = models.CharField(max_length=60)
#     last_name = models.CharField(max_length=60)
#     email = models.EmailField(unique=True)
#     phone = models.CharField(max_length=40, null=True, blank=True)
#     class_applying = models.CharField(max_length=40, null=True, blank=True)
#     password_hash = models.TextField(null=True, blank=True)  # argon2id PHC string, copied as-is; never serialized
#     role = models.CharField(max_length=20, choices=choices(ROLES), default='parent', db_index=True)
#     status = models.CharField(max_length=20, choices=choices(USER_STATUSES), default='active', db_index=True)
#     email_verified = models.BooleanField(default=False)
#     phone_verified = models.BooleanField(default=False)
#     last_login_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'users'

#     def __str__(self) -> str:
#         return f'{self.first_name} {self.last_name} <{self.email}>'


# class RefreshSession(models.Model):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
#     family_id = models.CharField(max_length=64, db_index=True)
#     token_hash = models.CharField(max_length=64, unique=True)
#     expires_at = models.DateTimeField(db_index=True)
#     revoked_at = models.DateTimeField(null=True, blank=True)
#     user_agent = models.TextField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)
#     updated_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'refresh_sessions'


# class School(TimestampedModel):
#     id = models.IntegerField(primary_key=True)  # numeric id used by the frontend, preserved
#     slug = models.CharField(max_length=250, unique=True)
#     name = models.CharField(max_length=300, db_index=True)
#     initials = models.CharField(max_length=10, null=True, blank=True)
#     city = models.CharField(max_length=150, db_index=True)
#     state = models.CharField(max_length=150, db_index=True)
#     area = models.CharField(max_length=200, default='', blank=True)
#     type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES), db_index=True)
#     boards = ArrayField(models.CharField(max_length=100), default=list, blank=True)
#     classes = models.CharField(max_length=60)  # e.g. "Nursery - 12"
#     class_levels = ArrayField(models.CharField(max_length=60), default=list, blank=True)
#     gender = models.CharField(max_length=10, choices=choices(GENDERS), default='Co-ed')
#     session = models.CharField(max_length=20, default='2027-28')
#     description = models.TextField(default='', blank=True)
#     hostel = models.BooleanField(default=False)
#     rating = models.FloatField(default=0)
#     reviews = models.IntegerField(default=0)  # review COUNT shown on cards (kept as the original field name)
#     fee_min = models.FloatField(default=0)    # yearly, rupees (0 = not disclosed)
#     fee_max = models.FloatField(default=0)
#     fee_label = models.CharField(max_length=60, null=True, blank=True)
#     status = models.CharField(max_length=20, choices=choices(SCHOOL_STATUSES), default='approved', db_index=True)
#     institution = models.ForeignKey('Institution', null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='institution_id')
#     verification = models.JSONField(default=dict, blank=True)  # nested {level, udiseCode, emailVerifiedAt, phoneVerifiedAt}
#     logo = models.TextField(null=True, blank=True)
#     pin_recommended = models.BooleanField(default=False)
#     branch_name = models.CharField(max_length=200, null=True, blank=True)
#     is_main_campus = models.BooleanField(default=True)
#     review_note = models.TextField(null=True, blank=True)
#     submitted_at = models.DateTimeField(null=True, blank=True)
#     verified = models.BooleanField(default=False)
#     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
#     admissions_open = models.BooleanField(default=True)
#     international = models.BooleanField(default=False)
#     partner = models.BooleanField(default=False)
#     categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
#     facilities = ArrayField(models.CharField(max_length=150), default=list, blank=True)  # short labels; full records live in Facility
#     image = models.TextField(null=True, blank=True)
#     source_url = models.TextField(null=True, blank=True)
#     views = models.IntegerField(null=True, blank=True)
#     parent_rating = models.FloatField(null=True, blank=True)
#     address = models.TextField(null=True, blank=True)
#     lat = models.FloatField(null=True, blank=True)
#     lng = models.FloatField(null=True, blank=True)
#     founded = models.IntegerField(null=True, blank=True)
#     highlights = ArrayField(models.TextField(), default=list, blank=True)
#     gallery = ArrayField(models.TextField(), default=list, blank=True)
#     videos = models.JSONField(default=list, blank=True)    # [{title, youtubeId}]
#     alumni = models.JSONField(default=list, blank=True)    # [{name, batch, rank, wentTo, photo}]
#     results = models.JSONField(default=list, blank=True)   # [{year, board, level, passPercent, distinction, topScore}]
#     student_teacher_ratio = models.CharField(max_length=40, null=True, blank=True)
#     campus_size = models.CharField(max_length=60, null=True, blank=True)
#     boarding_type = models.CharField(max_length=60, null=True, blank=True)
#     medium = models.CharField(max_length=100, null=True, blank=True)
#     academic_session = models.CharField(max_length=60, null=True, blank=True)
#     languages = ArrayField(models.CharField(max_length=60), default=list, blank=True)
#     application_fee = models.FloatField(null=True, blank=True)
#     email = models.CharField(max_length=200, null=True, blank=True)
#     website = models.CharField(max_length=300, null=True, blank=True)
#     phone = models.CharField(max_length=60, null=True, blank=True)
#     awards = ArrayField(models.TextField(), default=list, blank=True)
#     rating_parameters = models.JSONField(null=True, blank=True)  # {sports: 5, valueForMoney: 4.2}

#     mongo_extra = models.JSONField(default=dict, blank=True)


#     class Meta:
#         db_table = 'schools'
#         indexes = [
#             models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
#             models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
#         ]

#     def __str__(self) -> str:
#         return f'{self.name} ({self.city})'

#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         self._orig = (self.classes, self.fee_min, self.fee_max)

#     def fill_derived(self) -> None:
#         """Port of the Mongoose pre('validate') hook: slug / initials / classLevels / feeLabel."""
#         if not self.slug:
#             self.slug = slug_for(self.name, self.area, self.city)
#         if not self.initials:
#             self.initials = initials_for(self.name)
#         if self._state.adding or self.classes != self._orig[0] or not self.class_levels:
#             self.class_levels = class_levels_for(self.classes)
#         if self._state.adding or (self.fee_min, self.fee_max) != self._orig[1:] or not self.fee_label:
#             self.fee_label = fee_label_for(self.fee_min, self.fee_max)
#         if self.fee_max < self.fee_min:
#             self.fee_max = self.fee_min

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('school')
#         self.fill_derived()
#         super().save(*args, **kwargs)
#         self._orig = (self.classes, self.fee_min, self.fee_max)


# class Review(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     author = models.CharField(max_length=120)
#     role = models.CharField(max_length=40, default='Parent', blank=True)
#     rating = models.FloatField()
#     title = models.CharField(max_length=200, null=True, blank=True)
#     text = models.TextField(default='', blank=True)
#     ratings = models.JSONField(null=True, blank=True)  # per-parameter 1-5 scores keyed like RATING_KEYS
#     verified = models.BooleanField(default=False)
#     helpful = models.IntegerField(default=0)
#     reviewed_on = models.DateTimeField(default=timezone.now)
#     source = models.CharField(max_length=80, null=True, blank=True)
#     status = models.CharField(max_length=12, choices=choices(['published', 'pending', 'hidden']), default='published', db_index=True)

#     class Meta:
#         db_table = 'reviews'
#         indexes = [models.Index(fields=['school', '-reviewed_on'], name='review_school_date_idx')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('review')
#         super().save(*args, **kwargs)


# class Facility(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     group = models.CharField(max_length=30, choices=choices(FACILITY_GROUPS), default='Other', db_index=True)
#     name = models.CharField(max_length=120)
#     description = models.TextField(default='', blank=True)
#     available = models.BooleanField(default=True)  # false = shown as "No Gym"
#     icon = models.TextField(null=True, blank=True)
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'facilities'
#         verbose_name_plural = 'facilities'
#         constraints = [models.UniqueConstraint(fields=['school', 'group', 'name'], name='facility_unique_per_school')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('facility')
#         super().save(*args, **kwargs)


# class Photo(TimestampedModel):
#     id = models.IntegerField(primary_key=True)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     url = models.TextField()
#     caption = models.CharField(max_length=200, default='', blank=True)
#     category = models.CharField(max_length=20, choices=choices(PHOTO_CATEGORIES), default='Other')
#     owner = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='owner_id')
#     role = models.CharField(max_length=10, choices=choices(['logo', 'cover', 'gallery']), default='gallery')
#     status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
#     review_note = models.TextField(null=True, blank=True)
#     reviewed_at = models.DateTimeField(null=True, blank=True)
#     file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
#     is_cover = models.BooleanField(default=False)
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'photos'
#         constraints = [models.UniqueConstraint(fields=['school', 'url'], name='photo_unique_url_per_school')]

#     def save(self, *args, **kwargs):
#         if self._state.adding and self.id is None:
#             self.id = Counter.next('photo')
#         super().save(*args, **kwargs)


# REGISTRATION_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended']


# class Institution(TimestampedModel):
#     """The brand / trust an owner manages. One per owner."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     owner = models.OneToOneField(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
#     name = models.CharField(max_length=200)
#     trust_name = models.CharField(max_length=200, null=True, blank=True)
#     website = models.CharField(max_length=200, null=True, blank=True)
#     description = models.TextField(null=True, blank=True)
#     founded_year = models.IntegerField(null=True, blank=True)

#     class Meta:
#         db_table = 'institutions'

#     def __str__(self) -> str:
#         return self.name


# class SchoolRegistration(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school_name = models.CharField(max_length=160)
#     school_type = models.CharField(max_length=30, choices=choices(SCHOOL_TYPES))
#     school_email = models.CharField(max_length=254)
#     school_phone = models.CharField(max_length=40)
#     website = models.CharField(max_length=300, null=True, blank=True)
#     owner_name = models.CharField(max_length=120)
#     owner_email = models.CharField(max_length=254, null=True, blank=True)
#     owner_phone = models.CharField(max_length=40, null=True, blank=True)
#     email_verified = models.BooleanField(default=False)
#     phone_verified = models.BooleanField(default=False)
#     consent_at = models.DateTimeField(null=True, blank=True)
#     signup_ip = models.CharField(max_length=64, null=True, blank=True)
#     owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='owner_id')
#     state = models.CharField(max_length=100)
#     city = models.CharField(max_length=100)
#     locality = models.CharField(max_length=150, default='', blank=True)
#     address = models.TextField()
#     status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
#     verified = models.BooleanField(default=False)
#     review_note = models.TextField(null=True, blank=True)
#     reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
#     reviewed_at = models.DateTimeField(null=True, blank=True)
#     school = models.ForeignKey(School, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='school_id')  # set when approved

#     class Meta:
#         db_table = 'school_registrations'

#     def __str__(self) -> str:
#         return f'{self.school_name} ({self.status})'


# class Notification(models.Model):
#     """In-app message for the bell. (Mongo auto-deleted after 90 days; run `purge_expired` on a schedule.)"""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='user_id')
#     type = models.CharField(max_length=60)
#     title = models.TextField()
#     body = models.TextField(default='', blank=True)
#     link = models.TextField(null=True, blank=True)
#     read_at = models.DateTimeField(null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'notifications'
#         indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


# class Captcha(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     cid = models.CharField(max_length=64, unique=True)
#     answer_hash = models.CharField(max_length=128)
#     expires_at = models.DateTimeField(db_index=True)
#     used_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'captchas'


# class SignupVerification(TimestampedModel):
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     channel = models.CharField(max_length=10, choices=choices(['email', 'phone']))
#     target = models.CharField(max_length=254, db_index=True)
#     code_hash = models.CharField(max_length=128)
#     expires_at = models.DateTimeField()
#     attempts = models.IntegerField(default=0)
#     verified_at = models.DateTimeField(null=True, blank=True)
#     consumed_at = models.DateTimeField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)

#     class Meta:
#         db_table = 'signup_verifications'


# class AuditLog(models.Model):
#     """Who did what to which record."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='actor_id')
#     action = models.CharField(max_length=80, db_index=True)
#     target_type = models.CharField(max_length=60)
#     target_id = models.CharField(max_length=60)
#     meta = models.JSONField(null=True, blank=True)
#     ip = models.CharField(max_length=64, null=True, blank=True)
#     created_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'audit_logs'


# class Enquiry(TimestampedModel):
#     """A parent's enquiry about a school. Shown in the owner's inbox and in Django admin."""
#     ENQUIRY_STATUSES = ['new', 'contacted', 'closed']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     parent_name = models.CharField(max_length=120)
#     email = models.CharField(max_length=254, null=True, blank=True)
#     phone = models.CharField(max_length=40)
#     class_applying = models.CharField(max_length=40, null=True, blank=True)
#     message = models.TextField(default='', blank=True)
#     status = models.CharField(max_length=12, choices=choices(ENQUIRY_STATUSES), default='new', db_index=True)

#     class Meta:
#         db_table = 'enquiries'
#         verbose_name_plural = 'enquiries'

#     def __str__(self) -> str:
#         return f'{self.parent_name} -> {self.school_id}'


# class Admission(TimestampedModel):
#     """A student's online admission application. Created by a signed-in parent with a verified email; decided by the school owner."""
#     ADMISSION_STATUSES = ['submitted', 'under_review', 'accepted', 'rejected', 'withdrawn']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+', db_column='applicant_id')
#     student_name = models.CharField(max_length=100)
#     dob = models.DateField()
#     gender = models.CharField(max_length=10)
#     class_applying = models.CharField(max_length=40)
#     session = models.CharField(max_length=20, default='', blank=True)
#     previous_school = models.CharField(max_length=160, default='', blank=True)
#     guardian_name = models.CharField(max_length=100)
#     relation = models.CharField(max_length=20)
#     phone = models.CharField(max_length=20)
#     email = models.CharField(max_length=254)
#     address = models.TextField()
#     message = models.TextField(default='', blank=True)
#     status = models.CharField(max_length=14, choices=choices(ADMISSION_STATUSES), default='submitted', db_index=True)
#     review_note = models.TextField(default='', blank=True)
#     # --- admission process v2: unique reference + public tracking slug, application fee and (simulated) payment ---
#     reference = models.CharField(max_length=24, unique=True, null=True, blank=True, help_text='e.g. GG-2026-K7M2QX, generated automatically')
#     slug = models.CharField(max_length=200, unique=True, null=True, blank=True, help_text='unique public tracking URL: /admissions/track/<slug>')
#     fee_amount = models.IntegerField(default=0, help_text='application fee in rupees')
#     payment_status = models.CharField(max_length=14, choices=choices(['unpaid', 'paid', 'not_required']), default='unpaid', db_index=True)
#     paid_at = models.DateTimeField(null=True, blank=True)

#     DEFAULT_FEE = 500  # used when the school has not set an application fee

#     class Meta:
#         db_table = 'admissions'
#         indexes = [models.Index(fields=['school', 'status', '-created_at'], name='adm_school_status_idx')]

#     def save(self, *args, **kwargs):
#         if not self.reference or not self.slug:
#             for _ in range(20):
#                 token = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
#                 ref = f'GG-{timezone.now().year}-{token}'
#                 if not Admission.objects.filter(reference=ref).exists():
#                     break
#             self.reference = self.reference or ref
#             if not self.slug:
#                 base = slug_for(f'{self.student_name} {self.school.name}', '', self.school.city)[:170]
#                 self.slug = f'{base}-{self.reference.rsplit("-", 1)[-1].lower()}'
#         super().save(*args, **kwargs)

#     def __str__(self) -> str:
#         return f'{self.reference or self.id}: {self.student_name} -> {self.school_id} ({self.status})'


# class Payment(TimestampedModel):
#     """One simulated payment for an admission fee. No real gateway: clicking Pay records a successful payment at once."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='payments')
#     amount = models.IntegerField()
#     method = models.CharField(max_length=20)
#     status = models.CharField(max_length=10, default='success')
#     transaction_id = models.CharField(max_length=30, unique=True)
#     receipt_no = models.CharField(max_length=30, unique=True)
#     paid_at = models.DateTimeField(default=timezone.now)

#     class Meta:
#         db_table = 'admission_payments'

#     def __str__(self) -> str:
#         return f'{self.receipt_no} ₹{self.amount} ({self.status})'


# class AdmissionFile(TimestampedModel):
#     """A document or photo uploaded with an application. The bytes live in PostgreSQL (BinaryField), not on disk."""
#     KINDS = ['student_photo', 'birth_certificate', 'address_proof', 'previous_report_card', 'other']
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='files')
#     kind = models.CharField(max_length=24, choices=choices(KINDS), default='other')
#     file_name = models.CharField(max_length=120)
#     content_type = models.CharField(max_length=60)
#     size = models.IntegerField()
#     data = models.BinaryField(editable=False)

#     class Meta:
#         db_table = 'admission_files'

#     def __str__(self) -> str:
#         return f'{self.kind}: {self.file_name}'


# class StoredImage(TimestampedModel):
#     """Any image uploaded through the site (school logo, cover, gallery...) when ImageKit is not configured. Stored in PostgreSQL
#     and served at /api/media/<id>."""
#     id = models.CharField(max_length=24, primary_key=True, default=new_oid)
#     file_name = models.CharField(max_length=120)
#     content_type = models.CharField(max_length=40)
#     size = models.IntegerField()
#     folder = models.CharField(max_length=200, default='', blank=True)
#     data = models.BinaryField(editable=False)

#     class Meta:
#         db_table = 'stored_images'

#     def __str__(self) -> str:
#         return self.file_name


# # ---------------------------------------------------------------- admin panel (file 04): home sections manager + settings
# class HomeSection(TimestampedModel):
#     """A curated home-page block (Featured, Recommended, Rankings, Boards, Budget). Empty or inactive = automatic rules apply."""
#     id = models.AutoField(primary_key=True)
#     key = models.CharField(max_length=60, unique=True, help_text='featured, recommended, rankings, board-cbse, board-icse, budget-low ...')
#     title = models.CharField(max_length=120)
#     is_active = models.BooleanField(default=True)
#     start_at = models.DateTimeField(null=True, blank=True)
#     end_at = models.DateTimeField(null=True, blank=True)

#     class Meta:
#         db_table = 'home_sections_admin'
#         ordering = ['key']

#     def __str__(self) -> str:
#         return self.title

#     def is_live(self, now=None) -> bool:
#         now = now or timezone.now()
#         return self.is_active and (not self.start_at or self.start_at <= now) and (not self.end_at or self.end_at >= now)


# class HomeSectionItem(models.Model):
#     id = models.AutoField(primary_key=True)
#     section = models.ForeignKey(HomeSection, on_delete=models.CASCADE, related_name='items')
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='+', db_column='school_id')
#     sort_order = models.IntegerField(default=0)

#     class Meta:
#         db_table = 'home_section_items'
#         ordering = ['sort_order', 'id']
#         constraints = [models.UniqueConstraint(fields=['section', 'school'], name='home_item_unique_school')]


# class SiteSetting(models.Model):
#     """Limits, feature flags and the maintenance banner (key/value)."""
#     key = models.CharField(max_length=60, primary_key=True)
#     value = models.TextField(blank=True, default='')
#     note = models.CharField(max_length=200, blank=True, default='')

#     class Meta:
#         db_table = 'site_settings'

#     def __str__(self) -> str:
#         return self.key


# from django.db.models.signals import post_delete  # noqa: E402
# from django.dispatch import receiver  # noqa: E402


# @receiver(post_delete, sender=Photo)
# def photo_deleted(sender, instance, **kwargs):
#     """Deleting a photo (anywhere in the admin) takes it off the public profile/listing and removes the stored file."""
#     school = School.objects.filter(pk=instance.school_id).first()
#     if school:
#         changed = False
#         if school.image == instance.url:
#             school.image, changed = None, True
#         if school.logo == instance.url:
#             school.logo, changed = None, True
#         if instance.url in (school.gallery or []):
#             school.gallery, changed = [u for u in school.gallery if u != instance.url], True
#         if changed:
#             school.save()
#     if instance.file_id and instance.file_id.startswith('db:'):
#         StoredImage.objects.filter(pk=instance.file_id[3:]).delete()


# # ----------------------------------------------------------------------------- profile-page tables (added by the admin "Add school" form)
# SESSION_CHOICES = [('2026-2027', '2026-2027'), ('2027-2028', '2027-2028')]


# class ClassFee(models.Model):
#     """One row per class and session. It feeds three blocks of the public profile page: the Admissions table
#     (class / session / apply by / status / fee), the Fee Structure table and the Age criteria table."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='class_fees', db_column='school_id')
#     session = models.CharField(max_length=20, choices=SESSION_CHOICES, default='2027-2028')
#     class_name = models.CharField(max_length=40, help_text='e.g. Nursery, LKG, UKG, Class 1 ... Class 12')
#     apply_by = models.CharField(max_length=60, blank=True, default='', help_text='Last date to apply, e.g. 31 Dec 2026. Empty shows "Not disclosed".')
#     admissions_open = models.BooleanField(default=True)
#     annual_fee = models.FloatField(default=0, help_text='Yearly fee in rupees. 0 = not disclosed.')
#     monthly_fee = models.FloatField(default=0, blank=True, help_text='Optional. Empty / 0 = yearly fee divided by 12.')
#     min_age = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "3 years and above" (Age criteria table)')
#     age_as_on = models.CharField(max_length=60, blank=True, default='', help_text='e.g. "31 March 2027"')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_class_fees'
#         ordering = ['session', 'sort_order', 'id']

#     def __str__(self) -> str:
#         return f'{self.class_name} ({self.session})'


# class SchoolResource(models.Model):
#     """Academic Resources card on the profile (syllabus, entrance paper, prospectus ...)."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='resources', db_column='school_id')
#     title = models.CharField(max_length=150)
#     description = models.CharField(max_length=200, blank=True, default='')
#     url = models.URLField(max_length=500, blank=True, default='', help_text='Link to the document. Empty = "ask the school".')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_resources'
#         ordering = ['sort_order', 'id']


# class SchoolResult(models.Model):
#     """School Results block (board exam performance)."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='result_rows', db_column='school_id')
#     year = models.PositiveSmallIntegerField(default=2025)
#     board = models.CharField(max_length=40, default='CBSE')
#     level = models.CharField(max_length=40, default='Class 12', help_text='Class 10 or Class 12')
#     pass_percent = models.FloatField(default=0)
#     distinction = models.FloatField(default=0, blank=True, help_text='% of students with distinction')
#     top_score = models.CharField(max_length=20, blank=True, default='', help_text='e.g. 96%')

#     class Meta:
#         db_table = 'school_results'
#         ordering = ['-year', 'level', 'id']


# class SchoolVideo(models.Model):
#     """Videos under Photos & Videos. Paste the full YouTube link or just the video id."""
#     school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='video_rows', db_column='school_id')
#     title = models.CharField(max_length=150, help_text='e.g. Campus tour')
#     youtube_id = models.CharField('YouTube link or id', max_length=200, blank=True, default='')
#     sort_order = models.PositiveSmallIntegerField(default=0)

#     class Meta:
#         db_table = 'school_videos'
#         ordering = ['sort_order', 'id']

#     def save(self, *args, **kwargs):
#         import re
#         m_ = re.search(r'(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{6,})', self.youtube_id or '')
#         if m_:
#             self.youtube_id = m_.group(1)
#         super().save(*args, **kwargs)






























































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
from django.db import models, transaction
from django.utils import timezone

from .helpers import class_levels_for, fee_label_for, initials_for, slug_for
# Preserve additional MongoDB fields without losing their original structure.
SCHOOL_TYPES = ['Day School', 'Boarding School', 'Play School']
GENDERS = ['Co-ed', 'Boys', 'Girls']
SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
HIDDEN_SCHOOL_STATUSES = ['draft', 'pending', 'info_requested', 'rejected', 'suspended', 'archived']  # everything but "approved"
RATING_KEYS = ['academics', 'teachers', 'infrastructure', 'campus', 'classrooms', 'library', 'labs', 'sports',
               'extracurriculars', 'food', 'hostel', 'transport', 'safety', 'hygiene', 'communication', 'valueForMoney']
FACILITY_GROUPS = ['Advanced Facilities', 'Boarding', 'Class', 'Disabled Friendly', 'Extra Curricular',
                   'Infrastructure', 'Lab', 'Safety and Security', 'Sports and Fitness', 'Other']
PHOTO_CATEGORIES = ['Cover', 'Campus', 'Classroom', 'Lab', 'Sports', 'Hostel', 'Library', 'Auditorium',
                    'Safety', 'Activities', 'Other']
ROLES = ['parent', 'school_owner', 'admin']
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
    pincode = models.CharField(max_length=12, default='', blank=True)
    social = models.JSONField(default=dict, blank=True, help_text='{facebook, instagram, youtube, x, linkedin}')
    affiliation_no = models.CharField(max_length=60, default='', blank=True)
    school_timing = models.CharField(max_length=100, default='', blank=True)
    student_count = models.IntegerField(null=True, blank=True)
    teacher_count = models.IntegerField(null=True, blank=True)
    about = models.TextField(default='', blank=True, help_text='Long "About us" text shown on the profile')
    fees_note = models.TextField(default='', blank=True, help_text='Note under the Fee Structure table. Leave empty to show the standard "approximate fees" message. {session} is replaced by the selected session.')

    mongo_extra = models.JSONField(default=dict, blank=True)


    class Meta:
        db_table = 'schools'
        indexes = [
            models.Index(fields=['fee_min', 'fee_max'], name='school_fee_idx'),
            models.Index(fields=['-rating', '-reviews', 'id'], name='school_rating_sort_idx'),
        ]

    def __str__(self) -> str:
        return f'{self.name} ({self.city})'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._orig = (self.classes, self.fee_min, self.fee_max)
        self._orig_slug = self.slug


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
            self.slug = slug_for(self.name, self.area, self.city)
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
            self.id = Counter.next('review')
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
    status = models.CharField(max_length=10, choices=choices(['pending', 'approved', 'rejected']), default='approved', db_index=True)
    review_note = models.TextField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    file_id = models.CharField(max_length=100, null=True, blank=True)  # ImageKit file id
    is_cover = models.BooleanField(default=False)
    sort_order = models.IntegerField(default=0)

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
    city = models.CharField(max_length=100)
    locality = models.CharField(max_length=150, default='', blank=True)
    address = models.TextField()
    status = models.CharField(max_length=20, choices=choices(REGISTRATION_STATUSES), default='pending', db_index=True)
    verified = models.BooleanField(default=False)
    review_note = models.TextField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='+', db_column='reviewed_by_id')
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
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'notifications'
        indexes = [models.Index(fields=['user', 'read_at', '-created_at'], name='notif_user_read_idx')]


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
