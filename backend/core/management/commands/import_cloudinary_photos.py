# import json
# import re

# from django.core.management.base import BaseCommand
# from django.db import transaction

# from core.models import School, SchoolPhoto

# def norm(s):
#     return re.sub(r"[^a-z0-9]", "", (s or "").lower())


# class Command(BaseCommand):
#     help = "Cloudinary image links se school ki cover / logo / gallery badalta hai"

#     def add_arguments(self, parser):
#         parser.add_argument("json_path")
#         parser.add_argument("--state", default="Telangana")
#         parser.add_argument("--dry-run", action="store_true")
#         parser.add_argument(
#             "--clear-missing", action="store_true",
#             help="Jin schools ki nayi cover nahi mili, unki purani image / logo / gallery hata do",
#         )

#     def handle(self, *args, **o):
#         data = json.load(open(o["json_path"], encoding="utf-8"))
#         lookup = {}
#         for folder, d in data.items():
#             lookup.setdefault(norm(folder), []).append((folder, d))

#         # School.name ke hisaab se group (ek hi naam ke do school ho sakte hain)
#         schools = list(School.objects.filter(state__iexact=o["state"]))
#         by_name = {}
#         for s in schools:
#             by_name.setdefault(norm(s.name), []).append(s)

#         updated = skipped = cleared = 0
#         used = set()
#         for s in schools:
#             key = norm(s.name)
#             matches = lookup.get(key)
#             if not matches:
#                 # lamba naam: folder ka naam 80 akshar par kata hota hai
#                 matches = [m for k, v in lookup.items() if len(k) >= 60 and key.startswith(k) for m in v]
#             d = None
#             if matches and len(by_name.get(key, [])) == 1 and len(matches) == 1:
#                 d = matches[0][1]
#                 used.add(matches[0][0])
#             elif matches:
#                 self.stdout.write(f"AMBIGUOUS (check manually): {s.name} / {s.city}")

#             if d and d.get("cover"):
#                 self.stdout.write(f"UPDATE: {s.name} | gallery {len(d.get('gallery', []))}")
#                 if not o["dry_run"]:
#                     with transaction.atomic():
#                         s.image = d["cover"]
#                         s.cover_image = ""          # file hatao, taaki URL use ho
#                         if d.get("logo"):
#                             s.logo_url = d["logo"]
#                         gal = d.get("gallery", [])
#                         s.gallery = gal
#                         s.photos = len(gal)
#                         s.save()
#                         # sirf URL wali purani photos hatao; admin se upload ki hui file photos rahengi
#                         s.photo_items.filter(image="").delete()
#                         SchoolPhoto.objects.bulk_create(
#                             [SchoolPhoto(school=s, image_url=u, order=i) for i, u in enumerate(gal)]
#                         )
#                 updated += 1
#             else:
#                 skipped += 1
#                 self.stdout.write(f"NO NEW IMAGE: {s.name} / {s.city}")
#                 if o["clear_missing"]:
#                     cleared += 1
#                     if not o["dry_run"]:
#                         with transaction.atomic():
#                             s.image = ""
#                             s.cover_image = ""
#                             s.logo_url = ""
#                             s.gallery = []
#                             s.photos = 0
#                             s.save()
#                             s.photo_items.filter(image="").delete()

#         for folder in data:
#             if folder not in used and data[folder].get("cover"):
#                 self.stdout.write(f"FOLDER is could: {folder}")
#         self.stdout.write(f"updated {updated}, no new image {skipped}, cleared {cleared}")













import json
import re

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q

from core.models import Photo, School
from core.photo_service import sync_school_images


def norm(s):
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


# Photo rows that came from earlier imports (ezyschooling CloudFront / Cloudinary). Photos uploaded through the admin
# have a file_id and are never touched.
OLD_IMPORT = Q(url__contains="cloudfront.net") | Q(url__contains="res.cloudinary.com")
NOT_ADMIN_UPLOAD = Q(file_id__isnull=True) | Q(file_id="")


class Command(BaseCommand):
    help = "Cloudinary links (JSON from upload_to_cloudinary.py) -> Photo rows -> school cover / logo / gallery"

    def add_arguments(self, parser):
        parser.add_argument("json_path")
        parser.add_argument("--state", required=True, help='e.g. "Andhra Pradesh"')
        parser.add_argument("--commit", action="store_true",
                            help="really write to the database. Without it nothing is changed (dry run)")
        parser.add_argument("--dry-run", action="store_true", help="same as leaving out --commit")
        parser.add_argument("--only", help="only schools whose name contains this text (test one school first)")
        parser.add_argument("--min-gallery", type=int, default=0,
                            help="schools with fewer new gallery photos than this keep their existing photos "
                                 "(the new ones are only added on top)")
        parser.add_argument("--keep-old-gallery", action="store_true",
                            help="keep gallery links that have no Photo row (older imported data) instead of replacing them")

    def handle(self, *args, **o):
        commit = o["commit"] and not o["dry_run"]
        with open(o["json_path"], encoding="utf-8") as f:
            data = json.load(f)

        lookup = {}
        for folder, d in data.items():
            lookup.setdefault(norm(folder), []).append((folder, d))

        all_schools = list(School.objects.filter(state__iexact=o["state"]))
        by_name = {}
        for s in all_schools:                      # duplicates are judged on ALL schools of the state
            by_name.setdefault(norm(s.name), []).append(s)
        schools = [s for s in all_schools if not o["only"] or o["only"].lower() in s.name.lower()]

        updated = skipped = ambiguous = errors = 0
        used = set()
        for s in schools:
            key = norm(s.name)
            matches = lookup.get(key)
            if not matches:
                # long names: the folder name is cut at 80 characters
                matches = [m for k, v in lookup.items() if len(k) >= 60 and key.startswith(k) for m in v]
            d = None
            if matches and len(by_name.get(key, [])) == 1 and len(matches) == 1:
                d = matches[0][1]
                used.add(matches[0][0])
            elif matches:
                ambiguous += 1
                self.stdout.write(f"AMBIGUOUS (check manually): {s.name} / {s.city}")

            if not d or not d.get("cover"):
                skipped += 1
                self.stdout.write(f"NO NEW IMAGE: {s.name} / {s.city}")
                continue

            cover, logo = d["cover"], d.get("logo") or ""
            gallery = [u for u in dict.fromkeys(d.get("gallery") or []) if u and u not in (cover, logo)]
            new_urls = {u for u in [cover, logo, *gallery] if u}
            keep = len(gallery) < o["min_gallery"]     # too few new photos: do not replace what the school already has
            old = (Photo.objects.none() if keep else
                   Photo.objects.filter(school=s).filter(OLD_IMPORT).filter(NOT_ADMIN_UPLOAD).exclude(url__in=new_urls))
            self.stdout.write(f"UPDATE: {s.name} | logo {'yes' if logo else 'no'} | gallery {len(gallery)} | "
                              f"old photo rows removed {old.count()}" + ("  (KEEPS its existing photos)" if keep else ""))
            updated += 1
            if not commit:
                continue

            try:
                with transaction.atomic():
                    old.delete()                      # the post_delete signal tidies the school's links
                    if not o["keep_old_gallery"] and not keep:
                        School.objects.filter(pk=s.pk).update(gallery=[])
                    rows = [("cover", cover, 0)]
                    if logo:
                        rows.append(("logo", logo, 0))
                    rows += [("gallery", u, i) for i, u in enumerate(gallery)]
                    for role, url, order in rows:
                        defaults = {"role": role, "status": "approved", "sort_order": order}
                        if role == "cover":
                            defaults["category"] = "Cover"
                        # one save() per row on purpose: Photo.save() assigns the numeric id
                        Photo.objects.update_or_create(school=s, url=url, defaults=defaults)
                    sync_school_images(s.pk)          # rebuilds school.image / logo / gallery from the Photo rows
            except Exception as e:
                errors += 1
                self.stdout.write(f"ERROR (rolled back) {s.name}: {e}")

        for folder, d in data.items():
            if folder not in used and d.get("cover") and not o["only"]:
                self.stdout.write(f"FOLDER with no matching school: {folder}")

        mode = "WRITTEN" if commit else "DRY RUN - nothing written (add --commit to save)"
        self.stdout.write(f"{mode}: updated {updated}, no new image {skipped}, ambiguous {ambiguous}, errors {errors}")