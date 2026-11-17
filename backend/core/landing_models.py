"""Landing page related Django models.

This file defines the data structures needed for the dynamic landing‑page system:
* LandingPage – the main record storing URL, status, filters, SEO fields and content.
* LandingPageVersion – a snapshot of a LandingPage on each save, enabling rollback.
* Faq – FAQs that can be attached to a specific page or shared globally via filters.
* ScopeStats – pre‑computed aggregations (school count, fee range, rating stats) for fast rendering.
* Review – extended with school metadata and topic tags.

All models inherit from TimestampedModel defined in ``models.py`` to keep ``created_at`` / ``updated_at`` semantics.
"""

from django.db import models
from django.contrib.postgres.fields import ArrayField, JSONField
from .models import TimestampedModel, School, Review as BaseReview


class LandingPage(TimestampedModel):
    """A saved landing‑page definition.

    * ``url_path`` – the URL segment after the domain, without leading slash.
    * ``status`` – ``draft`` or ``published``.
    * ``filters`` – JSON storing filter criteria (type, state, city, board, fees, etc.).
    * ``default_sort`` – optional sort key for the resulting school list.
    * SEO fields: ``meta_title``, ``meta_description``, ``canonical_url``, ``no_index``.
    * Content fields: ``h1``, ``intro_text``, ``bottom_text``.
    * ``updated_by`` – reference to the ``User`` who last edited the page.
    """

    url_path = models.CharField(max_length=250, unique=True, db_index=True)
    STATUS_CHOICES = [("draft", "Draft"), ("published", "Published")]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    filters = JSONField(default=dict, blank=True)
    default_sort = models.CharField(max_length=50, blank=True, default="")

    # SEO fields
    meta_title = models.CharField(max_length=150, blank=True, default="")
    meta_description = models.CharField(max_length=300, blank=True, default="")
    canonical_url = models.CharField(max_length=250, blank=True, default="")
    no_index = models.BooleanField(default=False)

    # Content
    h1 = models.CharField(max_length=200, blank=True, default="")
    intro_text = models.TextField(blank=True, default="")
    bottom_text = models.TextField(blank=True, default="")

    updated_by = models.ForeignKey(
        "User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="landing_pages",
    )

    class Meta:
        db_table = "landing_pages"
        ordering = ["-created_at"]

    def __str__(self):
        return f"LandingPage /{self.url_path} ({self.status})"


class LandingPageVersion(TimestampedModel):
    """Snapshot of a ``LandingPage`` at a point in time.

    Used for version history and rollback. All fields from ``LandingPage`` are copied
    into a JSON blob for easy reconstruction.
    """

    landing_page = models.ForeignKey(
        LandingPage,
        on_delete=models.CASCADE,
        related_name="versions",
    )
    snapshot = JSONField()

    class Meta:
        db_table = "landing_page_versions"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Version {self.id} of {self.landing_page.url_path}"


class Faq(TimestampedModel):
    """FAQ entry.

    ``page`` – optional link to a specific LandingPage; if null the FAQ is considered
    shared and will be displayed on any page whose ``filters`` match ``target_filters``.
    """

    question = models.CharField(max_length=300)
    answer = models.TextField()
    active = models.BooleanField(default=True)
    order = models.IntegerField(default=0)
    page = models.ForeignKey(
        LandingPage,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="faqs",
    )
    target_filters = JSONField(default=dict, blank=True)

    class Meta:
        db_table = "faqs"
        ordering = ["order"]

    def __str__(self):
        return self.question[:50]


class ScopeStats(TimestampedModel):
    """Pre‑computed statistics for a landing page.

    Updated nightly or on demand when reviews change.
    """

    landing_page = models.OneToOneField(
        LandingPage,
        on_delete=models.CASCADE,
        related_name="scope_stats",
    )
    school_count = models.IntegerField(default=0)
    fee_min = models.FloatField(default=0)
    fee_max = models.FloatField(default=0)
    average_rating = models.FloatField(default=0)
    review_count = models.IntegerField(default=0)

    class Meta:
        db_table = "landing_page_scope_stats"

    def __str__(self):
        return f"Stats for /{self.landing_page.url_path}"


class Review(BaseReview):
    """Extended review model with denormalised school metadata and tags.

    The original ``Review`` model lives in ``models.py``; we subclass it here
    to add extra fields without altering existing migrations.
    """

    school_type = models.CharField(max_length=30, blank=True, default="")
    school_city = models.CharField(max_length=150, blank=True, default="")
    school_state = models.CharField(max_length=150, blank=True, default="")
    school_board = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    topic_tags = ArrayField(models.CharField(max_length=50), blank=True, default=list)

    class Meta:
        db_table = "reviews"
