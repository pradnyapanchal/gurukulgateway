import json
import re
import tarfile
from pathlib import Path
from urllib.parse import urlparse

from django.conf import settings
from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Max

from core.models import Photo, School, SeoSetting, SlugRedirect
from core.states import BUILTIN_CITY_TO_STATE, infer_state, normalize_city_label, normalize_state


DATA_DIR = Path(__file__).resolve().parents[2] / "data"

DELHI_DISTRICTS = (
    "North West Delhi", "South West Delhi", "North East Delhi", "South East Delhi",
    "Central Delhi", "East Delhi", "West Delhi", "South Delhi", "North Delhi",
    "New Delhi", "Shahdara",
)

DELHI_AREA_TO_DISTRICT = {
    "dwarka": "South West Delhi", "vasant vihar": "South West Delhi", "vasant kunj": "South West Delhi",
    "najafgarh": "South West Delhi", "naraina": "South West Delhi", "kapashera": "South West Delhi",
    "janakpuri": "West Delhi", "paschim vihar": "West Delhi", "punjabi bagh": "West Delhi",
    "vikaspuri": "West Delhi", "vikas puri": "West Delhi", "uttam nagar": "West Delhi", "rajouri garden": "West Delhi",
    "pitampura": "North West Delhi", "rohini": "North West Delhi", "shalimar bagh": "North West Delhi",
    "ashok vihar": "North West Delhi", "narela": "North West Delhi", "alipur": "North West Delhi",
    "model town": "North Delhi", "civil lines": "Central Delhi", "burari": "Central Delhi",
    "sant nagar": "Central Delhi", "karol bagh": "Central Delhi", "chandni chowk": "Central Delhi",
    "mayur vihar": "East Delhi", "patparganj": "East Delhi", "preet vihar": "East Delhi",
    "geeta colony": "East Delhi", "vivek vihar": "East Delhi", "laxmi nagar": "East Delhi",
    "vasundhara enclave": "East Delhi", "anand vihar": "East Delhi",
    "dilshad garden": "Shahdara", "shahdara": "Shahdara",
    "saket": "South Delhi", "chattarpur": "South Delhi", "mehrauli": "South Delhi",
    "hauz khas": "South Delhi", "greater kailash": "South Delhi", "defence colony": "South Delhi",
    "sangam vihar": "South Delhi", "lajpat nagar": "South East Delhi", "kalkaji": "South East Delhi",
    "sarita vihar": "South East Delhi", "jasola": "South East Delhi", "okhla": "South East Delhi",
    "connaught place": "New Delhi", "chanakyapuri": "New Delhi", "gole market": "New Delhi",
    "rk puram": "New Delhi", "r k puram": "New Delhi",
}


DELHI_NAME_FALLBACK = {
    "Shanti Gyan International": "South West Delhi",
    "Ryan International Group Of Institutions": "South West Delhi",
    "Vidya Bharti Siksha Sansthan": "North West Delhi",
}

DELHI_PRESCHOOL_NAMES = {
    "euro kids play school(ekps)",
    "sapphire preschool(sis)",
    "shadley's buzz world pre school (bwps)",
    "mother's mount pre school(mmpv)",
    "golden bells pre school(gbps)",
    "little planet pre school(lps)",
    "the mom's lap pre school",
    "dav nursery school(davns)",
    "little noddy international play school",
}


def _infer_delhi_district(*texts: str) -> str:
    combined = " ".join((t or "") for t in texts).replace("-", " ").lower()
    if not combined.strip():
        return ""
    for dist in DELHI_DISTRICTS:
        if dist.lower() in combined:
            return dist
    for key, dist in DELHI_AREA_TO_DISTRICT.items():
        if re.search(r"\b" + re.escape(key) + r"\b", combined):
            return dist
    return ""


def _norm_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", (s or "").lower())


def _unpack_extracted_media(tar_path: Path, target_dir: Path) -> int:
    if not tar_path.exists():
        return 0
    target_dir.mkdir(parents=True, exist_ok=True)
    count = 0
    base_resolved = target_dir.resolve()
    with tarfile.open(tar_path, "r:gz") as tf:
        for member in tf.getmembers():
            if not member.isfile():
                continue
            dest = (target_dir / member.name).resolve()
            if not str(dest).startswith(str(base_resolved)):
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            src_f = tf.extractfile(member)
            if src_f is not None:
                dest.write_bytes(src_f.read())
                count += 1
    return count


class Command(BaseCommand):
    help = "Imports Play Schools, F:\\ Day/Play Schools, extracted city/state schools, compressed watermarked media, and SEO metadata."

    def handle(self, *args, **options):
        bundle_path = DATA_DIR / "gurukul_play_schools_and_media.json"
        extracted_path = DATA_DIR / "gurukul_extracted_schools.json"
        colleges_path = DATA_DIR / "gurukul_colleges.json"
        tar_path = DATA_DIR / "extracted_media_pack.tar.gz"
        colleges_tar_path = DATA_DIR / "colleges_media_pack.tar.gz"
        seo_path = DATA_DIR / "gurukul_seo_import.json"

        unpacked = _unpack_extracted_media(tar_path, Path(settings.MEDIA_ROOT) / "schools_extracted")
        unpacked += _unpack_extracted_media(colleges_tar_path, Path(settings.MEDIA_ROOT) / "colleges")

        if not bundle_path.exists() and not extracted_path.exists() and not colleges_path.exists():
            self.stderr.write(f"Missing {bundle_path}")
            return

        payload = json.loads(bundle_path.read_text(encoding="utf-8")) if bundle_path.exists() else {}
        extracted_payload = json.loads(extracted_path.read_text(encoding="utf-8")) if extracted_path.exists() else {}
        colleges_rows = json.loads(colleges_path.read_text(encoding="utf-8")) if colleges_path.exists() else []

        next_school_id = (School.objects.aggregate(m=Max("id"))["m"] or 2000) + 1
        next_photo_id = (Photo.objects.aggregate(m=Max("id"))["m"] or 20000) + 1

        created_schools = 0
        updated_schools = 0
        repaired_images = 0
        created_photos = 0

        redirect_map = dict(SlugRedirect.objects.values_list("old_slug", "school_id"))
        schools_by_id = {s.id: s for s in School.objects.all()}
        schools_by_slug = {s.slug: s for s in schools_by_id.values()}
        schools_by_nk = {}
        for s in schools_by_id.values():
            st_k = (normalize_state(s.state) or s.state or "").lower()
            schools_by_nk[(_norm_key(s.name), st_k)] = s

        def clean_loc(raw_city, raw_state):
            ct = normalize_city_label(raw_city)
            st = normalize_state(raw_state)
            if not st:
                inf_st, inf_ct = infer_state(raw_state, ct or raw_city, BUILTIN_CITY_TO_STATE)
                st = inf_st or "India"
                if inf_ct and not ct:
                    ct = normalize_city_label(inf_ct)
            return ct[:150], st[:150]

        def upsert_school(row: dict, default_type: str):
            nonlocal next_school_id, created_schools, updated_schools
            slug = (row.get("slug") or "").strip()[:250]
            name = (row.get("name") or "").strip()[:300]
            if not slug or not name:
                return None

            city, state = clean_loc(row.get("city"), row.get("state"))
            stype = row.get("type") or default_type
            if stype not in ("Day School", "Boarding School", "Play School", "Engineering College", "Management College", "College"):
                stype = default_type

            existing = schools_by_slug.get(slug)
            if not existing and slug in redirect_map:
                existing = schools_by_id.get(redirect_map[slug])
            if not existing:
                existing = schools_by_nk.get((_norm_key(name), state.lower()))

            if existing:
                changed = []
                if stype == "Play School" and existing.type != "Play School":
                    existing.type = "Play School"
                    changed.append("type")
                cur_ct = normalize_city_label(existing.city)
                cur_st = normalize_state(existing.state) or ""
                if (not cur_ct or (cur_st == "Delhi" and cur_ct == "Delhi")) and city and city != "Delhi":
                    existing.city = city
                    changed.append("city")
                elif cur_ct != (existing.city or "").strip():
                    existing.city = cur_ct
                    changed.append("city")
                if (not cur_st or cur_st == "India" or (state == "Uttar Pradesh" and city == "Noida" and "noida" in (existing.name or "").lower())) and state and state != "India":
                    existing.state = state
                    if "state" not in changed:
                        changed.append("state")
                    if city and existing.city != city:
                        existing.city = city
                        if "city" not in changed:
                            changed.append("city")
                elif cur_st and cur_st != existing.state:
                    existing.state = cur_st
                    if "state" not in changed:
                        changed.append("state")
                row_img = (row.get("image") or "").strip()
                if row_img and (not existing.image or "zvyadfox" in str(existing.image)):
                    existing.image = row_img[:500]
                    changed.append("image")
                row_logo = (row.get("logo") or "").strip()
                if row_logo and (not existing.logo or "zvyadfox" in str(existing.logo)):
                    existing.logo = row_logo[:500]
                    changed.append("logo")
                if row.get("address") and not existing.address:
                    existing.address = str(row["address"])[:400]
                    changed.append("address")
                if row.get("area") and not existing.area:
                    existing.area = str(row["area"])[:150]
                    changed.append("area")
                if changed:
                    existing.save(update_fields=changed)
                updated_schools += 1
                return existing

            boards_val = row.get("boards")
            if not isinstance(boards_val, list):
                boards_val = ["CBSE"] if stype != "Play School" else ["Playway", "Montessori"]

            s = School.objects.create(
                id=next_school_id,
                slug=slug,
                name=name,
                type=stype,
                boarding_type=(row.get("boarding_type") or stype)[:100],
                city=city,
                state=state,
                area=(row.get("area") or "")[:150],
                address=(row.get("address") or "")[:400] or None,
                boards=boards_val,
                classes=(row.get("classes") or ("Toddler - UKG" if stype == "Play School" else "Nursery - 12"))[:60],
                gender=(row.get("gender") or "Co-ed")[:40],
                session="2027-28",
                description=row.get("description") or "",
                fee_min=int(row.get("fee_min") or 0),
                fee_max=int(row.get("fee_max") or 0),
                hostel=(stype == "Boarding School"),
                image=(row.get("image") or "")[:500] or None,
                logo=(row.get("logo") or "")[:500] or None,
                phone=(row.get("phone") or "")[:40] or None,
                email=(row.get("email") or "")[:254] or None,
                source_url=(row.get("source_url") or "")[:500] or None,
                status="approved",
                verified=True,
                rating=float(row.get("rating") or 4.5),
                reviews=int(row.get("reviews") or 12),
                views=100,
            )
            next_school_id += 1
            created_schools += 1
            schools_by_id[s.id] = s
            schools_by_slug[s.slug] = s
            schools_by_nk[(_norm_key(s.name), state.lower())] = s
            return s

        with transaction.atomic():
            for row in payload.get("play_schools", []):
                upsert_school(row, "Play School")
            for row in payload.get("new_f_schools", []):
                upsert_school(row, "Day School")
            for row in extracted_payload.get("extracted_schools", []):
                upsert_school(row, row.get("type") or "Day School")
            for row in colleges_rows:
                s_col = upsert_school(row, row.get("type") or "Engineering College")
                if s_col and (row.get("seo_title") or row.get("seo_description")):
                    SeoSetting.objects.update_or_create(
                        school=s_col,
                        defaults={
                            "title_override_enabled": bool(row.get("seo_title")),
                            "title_override": (row.get("seo_title") or "")[:300],
                            "description_override_enabled": bool(row.get("seo_description")),
                            "description_override": row.get("seo_description") or "",
                            "canonical_override": (row.get("canonical") or "")[:500],
                            "updated_by": "import_gurukul_bundle",
                        },
                    )

            # Repair broken/missing dump images
            for rep in extracted_payload.get("dump_repairs", []):
                sl = rep.get("slug") or ""
                url = (rep.get("image") or "").strip()
                if not sl or not url:
                    continue
                s = schools_by_slug.get(sl)
                if not s and sl in redirect_map:
                    s = schools_by_id.get(redirect_map[sl])
                if s and (not s.image or "zvyadfox" in str(s.image)):
                    s.image = url[:500]
                    s.save(update_fields=["image"])
                    repaired_images += 1

            schools_by_slug = {s.slug: s for s in School.objects.all()}
            existing_urls = set(Photo.objects.values_list("school_id", "url"))

            all_media = list(payload.get("media", [])) + list(extracted_payload.get("media", []))
            for row in extracted_payload.get("extracted_schools", []):
                for g_url in (row.get("gallery") or []):
                    all_media.append({"slug": row["slug"], "role": "gallery", "url": g_url})

            for item in all_media:
                sl = item["slug"]
                s = schools_by_slug.get(sl)
                if not s and sl in redirect_map:
                    s = schools_by_id.get(redirect_map[sl])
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

                if role == "cover" and (not s.image or "cloudfront.net" in str(s.image) or "zvyadfox" in str(s.image)):
                    s.image = url[:500]
                    s.save(update_fields=["image"])
                elif role == "logo" and (not s.logo or "cloudfront.net" in str(s.logo) or "zvyadfox" in str(s.logo)):
                    s.logo = url[:500]
                    s.save(update_fields=["logo"])

            # Final location & image backfill pass across all schools
            good_photos: dict[int, str] = {}
            for p_sid, p_url, p_role in Photo.objects.exclude(url__icontains="zvyadfox").exclude(role="logo").values_list("school_id", "url", "role"):
                if p_sid not in good_photos or p_role == "cover":
                    good_photos[p_sid] = p_url

            for s in School.objects.all().iterator():
                dirty = []
                # Fix Junior Delhi School Sector 51 Noida accidentally placed in Delhi
                if "noida" in (s.name or "").lower() and "greater noida" not in (s.name or "").lower() and s.state == "Delhi":
                    s.city = "Noida"
                    s.state = "Uttar Pradesh"
                    dirty.extend(["city", "state"])
                else:
                    new_ct = normalize_city_label(s.city)
                    new_st = normalize_state(s.state)
                    if not new_st:
                        inf_st, inf_ct = infer_state(s.state, new_ct or s.city, BUILTIN_CITY_TO_STATE)
                        new_st = inf_st or ""
                        if inf_ct and not new_ct:
                            new_ct = normalize_city_label(inf_ct)
                    if (new_st or s.state) == "Delhi" and (not new_ct or new_ct == "Delhi"):
                        dist = _infer_delhi_district(s.address or "", s.area or "", s.source_url or "", s.name or "", s.slug or "")
                        if not dist and (s.name or "").strip() in DELHI_NAME_FALLBACK:
                            dist = DELHI_NAME_FALLBACK[(s.name or "").strip()]
                        new_ct = dist  # clear literal 'Delhi' so only Delhi district cities appear
                    if (s.name or "").strip().lower() in DELHI_PRESCHOOL_NAMES and s.type != "Play School":
                        s.type = "Play School"
                        dirty.append("type")
                    if new_ct != (s.city or ""):
                        s.city = new_ct[:150]
                        dirty.append("city")
                    if new_st and new_st != (s.state or ""):
                        s.state = new_st[:150]
                        dirty.append("state")
                if (not s.image or "zvyadfox" in str(s.image)) and s.id in good_photos:
                    s.image = good_photos[s.id][:500]
                    dirty.append("image")
                    repaired_images += 1
                if dirty:
                    s.save(update_fields=dirty)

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
                f"{repaired_images} images repaired, {unpacked} media files unpacked, "
                f"{created_photos} watermarked/compressed photos, {seo_updated} SEO settings."
            )
        )
        call_command("compute_scope_stats")
        cache.clear()
