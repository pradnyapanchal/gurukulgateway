import base64
import io
import json
from PIL import Image
from django.test import TestCase, Client
from core.models import Photo, School, User
from core.watermark import (
    apply_watermark,
    normalize_style,
    restore_original_photo,
    watermark_photo,
)


class WatermarkEngineTests(TestCase):
    def setUp(self):
        # Create a sample image in memory
        im = Image.new("RGB", (400, 300), color=(100, 150, 200))
        buf = io.BytesIO()
        im.save(buf, format="JPEG")
        self.raw_jpeg = buf.getvalue()

        # Create transparent PNG
        png_im = Image.new("RGBA", (400, 300), color=(100, 150, 200, 128))
        buf_png = io.BytesIO()
        png_im.save(buf_png, format="PNG")
        self.raw_png = buf_png.getvalue()

    def test_normalize_styles(self):
        self.assertEqual(normalize_style("diagonal"), "diagonal")
        self.assertEqual(normalize_style("Diagonal across the middle"), "diagonal")
        self.assertEqual(normalize_style("center"), "center")
        self.assertEqual(normalize_style("Straight, centre"), "center")
        self.assertEqual(normalize_style("bottom-right"), "bottom-right")
        self.assertEqual(normalize_style("Small, bottom-right corner"), "bottom-right")
        self.assertEqual(normalize_style("tiled"), "tiled")
        self.assertEqual(normalize_style("Repeated over the whole photo"), "tiled")

    def test_apply_watermark_styles_jpeg(self):
        for style in ["diagonal", "center", "bottom-right", "tiled"]:
            out, mime = apply_watermark(
                self.raw_jpeg,
                style=style,
                text="GurukulGateway",
                opacity=38,
                size=70,
                color="white",
            )
            self.assertGreater(len(out), 500)
            self.assertEqual(mime, "image/jpeg")

    def test_apply_watermark_png_preserves_alpha(self):
        out, mime = apply_watermark(
            self.raw_png,
            style="diagonal",
            text="GurukulGateway",
            opacity=50,
            size=60,
            color="gold",
        )
        self.assertGreater(len(out), 500)
        self.assertEqual(mime, "image/png")

    def test_photo_watermark_preserves_original_and_restores(self):
        owner = User.objects.create(email="owner_wm@example.com", role="school_owner", owner_status="approved")
        school = School.objects.create(id=99881, name="Watermark Academy", slug="watermark-academy", city="Pune", state="Maharashtra")
        
        # Proper Base64 data URL
        data_url = f"data:image/jpeg;base64,{base64.b64encode(self.raw_jpeg).decode()}"
        photo = Photo.objects.create(
            id=99981,
            school=school,
            url=data_url,
            role="gallery",
            status="approved",
            owner=owner,
        )

        original_clean_url = photo.url
        self.assertFalse(photo.is_watermarked)
        self.assertIsNone(photo.original_url)

        # Apply watermark
        wm_photo = watermark_photo(
            photo,
            style="diagonal",
            text="GurukulGateway",
            opacity=38,
            size=70,
            color="white",
        )

        self.assertTrue(wm_photo.is_watermarked)
        self.assertEqual(wm_photo.original_url, original_clean_url)
        self.assertNotEqual(wm_photo.url, original_clean_url)
        self.assertEqual(wm_photo.watermark_settings.get("style"), "diagonal")

        # Re-apply with different style (should NOT stack, should re-apply from original_url)
        re_wm_photo = watermark_photo(
            wm_photo,
            style="center",
            text="GurukulGateway",
            opacity=50,
            size=80,
            color="gold",
        )
        self.assertTrue(re_wm_photo.is_watermarked)
        self.assertEqual(re_wm_photo.original_url, original_clean_url)
        self.assertEqual(re_wm_photo.watermark_settings.get("style"), "center")

        # Restore original
        restored = restore_original_photo(re_wm_photo)
        self.assertFalse(restored.is_watermarked)
        self.assertIsNone(restored.original_url)
        self.assertEqual(restored.url, original_clean_url)
        self.assertIsNone(restored.watermark_settings)

    def test_preview_endpoint(self):
        client = Client()
        resp = client.post(
            "/api/watermark/preview",
            data=json.dumps({"style": "diagonal", "text": "GurukulTest", "opacity": 40, "size": 65, "color": "white"}),
            content_type="application/json",
            HTTP_X_REQUESTED_WITH="gurukul",
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data.get("success"))
        self.assertTrue(data.get("data", {}).get("dataUrl", "").startswith("data:image/"))

    def test_platform_watermark_settings_sync(self):
        from core.watermark import get_platform_watermark_settings, set_platform_watermark_settings
        # 1. Update platform configuration as Super Admin
        new_cfg = {
            "enabled": True,
            "style": "bottom-right",
            "text": "GurukulGateway Official",
            "opacity": 45,
            "size": 65,
            "color": "gold",
        }
        saved = set_platform_watermark_settings(new_cfg)
        self.assertEqual(saved["style"], "bottom-right")
        self.assertEqual(saved["text"], "GurukulGateway Official")

        # 2. Verify get_platform_watermark_settings returns this exact configuration
        retrieved = get_platform_watermark_settings()
        self.assertEqual(retrieved["style"], "bottom-right")
        self.assertEqual(retrieved["text"], "GurukulGateway Official")
        self.assertEqual(retrieved["opacity"], 45)

        # 3. Verify GET /api/watermark/config
        client = Client()
        resp = client.get("/api/watermark/config", HTTP_X_REQUESTED_WITH="gurukul")
        self.assertEqual(resp.status_code, 200)
        resp_data = resp.json().get("data", {})
        self.assertEqual(resp_data.get("style"), "bottom-right")
        self.assertEqual(resp_data.get("text"), "GurukulGateway Official")

