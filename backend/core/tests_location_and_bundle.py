from django.test import Client, TestCase

from core.models import School
from core.states import normalize_city_label, normalize_state


class GurukulLocationFacetsAndStateTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_X_REQUESTED_WITH="gurukul")
        School.objects.create(
            id=91001,
            slug="day-pune-test-school",
            name="Day Pune Test School",
            type="Day School",
            boarding_type="Day School",
            city="Pune",
            state="Maharashtra",
            status="approved",
        )
        School.objects.create(
            id=91002,
            slug="day-haryana-corrupt-city-school",
            name="Day Haryana Corrupt City School",
            type="Day School",
            boarding_type="Day School",
            city="Haryana",
            state="Haryana",
            status="approved",
        )
        School.objects.create(
            id=91003,
            slug="day-cum-boarding-blr-school",
            name="Day Cum Boarding Blr School",
            type="Boarding School",
            boarding_type="Day-cum-boarding",
            city="Bangalore",
            state="Karnataka",
            status="approved",
        )
        School.objects.create(
            id=91004,
            slug="play-mumbai-test-school",
            name="Play Mumbai Test School",
            type="Play School",
            boarding_type="Play School",
            city="Mumbai",
            state="Maharashtra",
            status="approved",
        )
        School.objects.create(
            id=91005,
            slug="play-delhi-ncr-test-school",
            name="Play Delhi Ncr Test School",
            type="Play School",
            boarding_type="Play School",
            city="South West Delhi",
            state="Delhi Ncr",
            status="approved",
        )

    def test_state_names_never_leak_into_city_facet_or_location_facets(self):
        self.assertEqual(normalize_city_label("Haryana"), "")
        self.assertEqual(normalize_city_label("India"), "")
        self.assertEqual(normalize_city_label("New Delhi"), "New Delhi")
        self.assertEqual(normalize_city_label("Delhi Ncr"), "Delhi")
        self.assertEqual(normalize_state("Delhi Ncr"), "Delhi")

        res = self.client.get("/api/schools/location-facets?type=Day%20School")
        self.assertEqual(res.status_code, 200)
        states = res.json()["data"]["states"]
        by_name = {s["name"]: s for s in states}
        self.assertIn("Maharashtra", by_name)
        self.assertIn("Pune", [c["name"] for c in by_name["Maharashtra"]["cities"]])
        self.assertIn("Karnataka", by_name)
        self.assertIn("Bangalore", [c["name"] for c in by_name["Karnataka"]["cities"]])
        self.assertIn("Haryana", by_name)
        # Fake state-in-city value 'Haryana' must NOT appear inside Haryana's cities list
        self.assertNotIn("Haryana", [c["name"] for c in by_name["Haryana"]["cities"]])

    def test_play_school_location_facets_normalize_delhi_and_states(self):
        res = self.client.get("/api/schools/location-facets?type=Play%20School")
        self.assertEqual(res.status_code, 200)
        by_name = {s["name"]: s for s in res.json()["data"]["states"]}
        self.assertIn("Maharashtra", by_name)
        self.assertIn("Mumbai", [c["name"] for c in by_name["Maharashtra"]["cities"]])
        self.assertIn("Delhi", by_name)
        delhi_cities = [c["name"] for c in by_name["Delhi"]["cities"]]
        self.assertIn("South West Delhi", delhi_cities)
        self.assertNotIn("Delhi", delhi_cities)
