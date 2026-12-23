import json
import re
from pathlib import Path
from urllib.parse import urlparse

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Max

from core.models import Photo, School, SeoSetting


DATA_DIR = Path(__file__).resolve().parents[2] / "data"


class Command(BaseCommand):
    help = "Imports Play Schools, F:\\ Day/Play Schools, compressed watermarked media, and SEO metadata."

    def handle(self, *args, **options):
        bundle_path = DATA_DIR / "gurukul_play_schools_and_media.json"
        seo_path = DATA_DIR / "gurukul_seo_import.json"

        if not bundle_path.exists():
            self.stderr.write(f"Missing {bundle_path}")
            return

        payload = json.loads(bundle_path.read_text(encoding="utf-8"))
        next_school_id = (School.objects.aggregate(m=Max("id"))["m"] or 2000) + 1
        next_photo_id = (Photo.objects.aggregate(m=Max("id"))["m"] or 20000) + 1

        created_schools = 0
        updated_schools = 0
        created_photos = 0

        def upsert_school(row: dict, default_type: str):
            nonlocal next_school_id, created_schools, updated_schools
            slug = (row.get("slug") or "").strip()[:250]
            name = (row.get("name") or "").strip()[:300]
            if not slug or not name:
                return None
            city = (row.get("city") or "India").strip()[:150]
            state = (row.get("state") or city or "India").strip()[:150]
            stype = row.get("type") or default_type
            if stype not in ("Day School", "Boarding School", "Play School"):
                stype = default_type

            existing = School.objects.filter(slug=slug).first()
            if existing:
                if stype == "Play School" and existing.type != "Play School":
                    existing.type = "Play School"
                    existing.save(update_fields=["type"])
                updated_schools += 1
                return existing

            initials = "".join(w[0].upper() for w in re.findall(r"[A-Za-z0-9]+", name)[:3])[:10]
            s = School.objects.create(
                id=next_school_id,
                slug=slug,
                name=name,
                initials=initials or "GG",
                city=city,
                state=state,
                area="",
                type=stype,
                boards=["CBSE"] if stype != "Play School" else [],
                classes=(row.get("classes") or ("Toddler - UKG" if stype == "Play School" else "Nursery - 12"))[:60],
                gender="Co-ed",
                session="2027-28",
                description=row.get("description") or "",
                hostel=False,
                phone=(row.get("phone") or "")[:40] or None,
                email=(row.get("email") or "")[:254] or None,
                source_url=(row.get("source_url") or "")[:500] or None,
                status="approved",
                verified=True,
                rating=4.5,
                reviews=12,
                views=100,
            )
            next_school_id += 1
            created_schools += 1
            return s

        with transaction.atomic():
            for row in payload.get("play_schools", []):
                upsert_school(row, "Play School")
            for row in payload.get("new_f_schools", []):
                upsert_school(row, "Day School")

            schools_by_slug = {s.slug: s for s in School.objects.all()}
            existing_urls = set(Photo.objects.values_list("school_id", "url"))

            for item in payload.get("media", []):
                s = schools_by_slug.get(item["slug"])
                if not s:
                    continue
                url = item["url"]
                role = item.get("role", "gallery")
                if (s.id, url) not in existing_urls:
                    Photo.objects.create(
                        id=next_photo_id,
                        school=s,
                        url=url,
                        caption=f"{s.name} - {role}",
                        category="Cover" if role == "cover" else "Campus",
                        role=role,
                        status="approved",
                        is_cover=(role == "cover"),
                        is_watermarked=(role != "logo"),
                        watermark_settings={"text": "GurukulGateway"} if role != "logo" else None,
                    )
                    next_photo_id += 1
                    existing_urls.add((s.id, url))
                    created_photos += 1

                if role == "cover" and (not s.image or "cloudfront.net" in str(s.image)):
                    s.image = url
                    s.save(update_fields=["image"])
                elif role == "logo" and (not s.logo or "cloudfront.net" in str(s.logo)):
                    s.logo = url
                    s.save(update_fields=["logo"])

        seo_updated = 0
        if seo_path.exists():
            seo_rows = json.loads(seo_path.read_text(encoding="utf-8"))
            schools_by_slug = {s.slug: s for s in School.objects.all()}
            for row in seo_rows:
                parsed = urlparse(row["url"])
                path = parsed.path.strip("/")
                parts = [p for p in path.split("/") if p]
                if not parts:
                    continue
                slug_cand = parts[-1]
                s = schools_by_slug.get(slug_cand)
                if not s:
                    continue
                SeoSetting.objects.update_or_create(
                    school=s,
                    defaults={
                        "title_override_enabled": bool(row.get("title")),
                        "title_override": (row.get("title") or "")[:300],
                        "description_override_enabled": bool(row.get("description")),
                        "description_override": row.get("description") or "",
                        "canonical_override": (row.get("canonical") or "")[:500],
                        "updated_by": "import_gurukul_bundle",
                    },
                )
                seo_updated += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Imported: {created_schools} new schools, {updated_schools} existing updated, "
                f"{created_photos} watermarked/compressed photos, {seo_updated} SEO settings."
            )
        )
        call_command("compute_scope_stats")
