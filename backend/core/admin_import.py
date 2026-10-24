
import json

from django import forms
from django.contrib import admin
from django.core.exceptions import ValidationError


# Editable columns shown for each alumni record and FAQ record.
ALUMNI_COLS = (
    ("name", "Name"),
    ("batch", "Batch"),
    ("achievement", "Achievement"),
)

FAQ_COLS = (
    ("question", "Question"),
    ("answer", "Answer"),
)


class JsonRowsWidget(forms.Textarea):
    """Textarea widget that displays JSON row data in readable form."""

    def __init__(self, columns=None, attrs=None):
        self.columns = columns or ()
        default_attrs = {"rows": 8, "class": "vLargeTextField"}
        if attrs:
            default_attrs.update(attrs)
        super().__init__(attrs=default_attrs)

    def format_value(self, value):
        if value is None or value == "":
            return "[]"

        if isinstance(value, str):
            try:
                value = json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value

        return json.dumps(value, ensure_ascii=False, indent=2)


class LinesField(forms.CharField):
    """Convert a multiline input into a list of non-empty strings."""

    def to_python(self, value):
        value = super().to_python(value)
        if value is None:
            return []

        return [
            line.strip()
            for line in value.splitlines()
            if line.strip()
        ]


class SchoolImportMixin:
    """
    Compatibility mixin for SchoolAdmin.

    Import-related admin actions should be implemented here if your
    project requires bulk school import functionality.
    """
    pass
