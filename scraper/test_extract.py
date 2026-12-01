"""Tests for the caption extraction, without network or files.

Run with: python -m unittest discover -s scraper -p "test_*.py"
"""

from __future__ import annotations

import unittest
from datetime import date

import extract


def post(caption: str, shortcode: str = "SC1", published: str = "2026-11-26") -> dict:
    return {
        "username": "tiger_food_colombia",
        "shortcode": shortcode,
        "date": published,
        "caption": caption,
        "keywords": [],
        "url": f"https://www.instagram.com/p/{shortcode}/",
    }


class NormaliseTest(unittest.TestCase):
    def test_lowercases_and_strips_accents(self):
        self.assertEqual(extract.normalise("PROMOCIÓN de Café"), "promocion de cafe")

    def test_drops_emojis_and_collapses_spaces(self):
        self.assertEqual(extract.normalise("🔥Hola   mundo🐯"), "hola mundo")


class SignalsTest(unittest.TestCase):
    def test_a_real_offer_scores_above_the_threshold(self):
        signals = extract.signals_in(extract.normalise("PROMOO 2 hamburguesas 2x1"))

        self.assertTrue(extract.is_publishable(signals))
        self.assertGreaterEqual(extract.confidence(signals), 0.5)

    def test_combo_alone_does_not_publish(self):
        signals = extract.signals_in(
            extract.normalise("junto al combo de La Moncha, puro rap")
        )

        self.assertIn("combo", signals)
        self.assertFalse(extract.is_publishable(signals))

    def test_hoy_alone_is_urgency_not_an_offer(self):
        # Four of the twenty real captions said "hoy" and none of them offered
        # anything, so urgency must never be enough on its own.
        signals = extract.signals_in(extract.normalise("Hoy es día de hamburguesas"))

        self.assertIn("hoy", signals)
        self.assertFalse(extract.is_publishable(signals))
        self.assertEqual(extract.extract_post(post("Hoy es día de hamburguesas")), [])

    def test_promo_does_not_fire_inside_promocion(self):
        signals = extract.signals_in(extract.normalise("promoción del mes"))

        self.assertNotIn("promo", signals)
        self.assertIn("promocion", signals)

    def test_percent_is_a_strong_signal(self):
        signals = extract.signals_in(extract.normalise("20% de descuento en wok"))

        self.assertIn("porcentaje", signals)
        self.assertTrue(extract.is_publishable(signals))


class OfferTypeTest(unittest.TestCase):
    def test_reads_the_type_from_the_signal(self):
        cases = {
            "2x1 en cortes": "two_for_one",
            "bebida gratis": "freebie",
            "20% de descuento": "discount",
            "pide tu combo familiar": "combo",
        }
        for caption, expected in cases.items():
            with self.subTest(caption=caption):
                signals = extract.signals_in(extract.normalise(caption))
                self.assertEqual(extract.offer_type(signals), expected)


class OfferValueTest(unittest.TestCase):
    def test_keeps_the_deal_in_the_readers_words(self):
        cases = {
            "2x1 en hamburguesas": "2x1",
            "20 % de descuento": "20%",
            "combo a 25.000": "25.000",
            "bebida gratis con el menú": "Gratis",
        }
        for caption, expected in cases.items():
            with self.subTest(caption=caption):
                text = extract.normalise(caption)
                signals = extract.signals_in(text)
                self.assertEqual(extract.offer_value(text, signals), expected)


class ConditionsTest(unittest.TestCase):
    def test_reads_days_hours_and_minimum(self):
        text = extract.normalise(
            "Lunes a viernes de 3:00 a 6:00 pm, consumo mínimo de 30.000, solo para llevar"
        )
        conditions = extract.conditions_in(text)

        self.assertIn("lunes a viernes", conditions)
        self.assertIn("minimo de 30.000", conditions)
        self.assertIn("para llevar", conditions)

    def test_says_so_when_the_caption_states_nothing(self):
        offers = extract.extract_post(post("2x1 en hamburguesas todo el día"))

        self.assertEqual(
            offers[0]["conditions"], "La publicación no anuncia condiciones."
        )


class ValidityTest(unittest.TestCase):
    def test_reads_two_explicit_dates(self):
        valid_from, valid_to = extract.validity_in(
            extract.normalise("jueves 26 de noviembre y viernes 27 de noviembre"),
            date(2026, 11, 20),
        )

        self.assertEqual(valid_from, date(2026, 11, 26))
        self.assertEqual(valid_to, date(2026, 11, 27))

    def test_falls_back_to_the_post_date_plus_a_window(self):
        valid_from, valid_to = extract.validity_in(
            extract.normalise("2x1 en hamburguesas"), date(2026, 11, 26)
        )

        self.assertEqual(valid_from, date(2026, 11, 26))
        self.assertEqual(valid_to, date(2026, 12, 3))

    def test_a_single_date_collapses_to_one_day(self):
        valid_from, valid_to = extract.validity_in(
            extract.normalise("solo el 30 de noviembre"), date(2026, 11, 26)
        )

        self.assertEqual(valid_from, date(2026, 11, 30))
        self.assertEqual(valid_to, date(2026, 11, 30))

    def test_a_date_before_the_post_belongs_to_the_next_year(self):
        valid_from, _ = extract.validity_in(
            extract.normalise("valido hasta el 5 de enero"), date(2026, 12, 20)
        )

        self.assertEqual(valid_from.year, 2027)

    def test_weekdays_do_not_invent_an_end_date(self):
        # "lunes a viernes" says which days apply, not until when it lasts.
        valid_from, valid_to = extract.validity_in(
            extract.normalise("20% los lunes a viernes"), date(2026, 11, 20)
        )

        self.assertEqual(valid_from, date(2026, 11, 20))
        self.assertEqual(valid_to, date(2026, 11, 27))

    def test_solo_hoy_ends_the_same_day(self):
        text = extract.normalise("2x1 solo hoy")
        valid_from, valid_to = extract.validity_in(
            text, date(2026, 11, 26), extract.signals_in(text)
        )

        self.assertEqual(valid_from, valid_to)

    def test_solo_dos_dias_ends_the_next_day(self):
        text = extract.normalise("2x1 solo dos días")
        _, valid_to = extract.validity_in(
            text, date(2026, 11, 26), extract.signals_in(text)
        )

        self.assertEqual(valid_to, date(2026, 11, 27))

    def test_ignores_a_date_that_does_not_exist(self):
        self.assertEqual(
            extract.dates_in(extract.normalise("31 de febrero"), date(2026, 11, 26)),
            [],
        )


class ExtractPostTest(unittest.TestCase):
    def test_a_real_offer_becomes_one_offer_with_its_evidence(self):
        caption = (
            "🔝PROMOO🔝 EDICIÓN ESPECIAL JUEVES 26 DE NOVIEMBRE Y VIERNES 27 DE NOVIEMBRE "
            "🔥SOLO DOS DÍAS DE PROMO🔥 2 HAMBURGUESAS, queso y papitas"
        )
        offers = extract.extract_post(post(caption, shortcode="DgMEih_MyXH"))

        self.assertEqual(len(offers), 1)
        offer = offers[0]
        self.assertEqual(offer["shortcode"], "DgMEih_MyXH")
        self.assertEqual(offer["evidence"]["caption"], caption)
        self.assertIn("promo", offer["evidence"]["signals"])
        self.assertEqual(offer["moderation"], "pending")
        self.assertEqual(offer["source"], "instagram")
        self.assertGreater(offer["confidence"], 0)
        self.assertLessEqual(offer["confidence"], 1)

    def test_a_post_without_a_caption_yields_nothing(self):
        self.assertEqual(extract.extract_post(post("")), [])

    def test_one_caption_with_two_blocks_yields_two_offers(self):
        caption = "2x1 en cortes de res\n\n20% en postres para llevar"
        offers = extract.extract_post(post(caption))

        self.assertEqual(len(offers), 2)
        self.assertEqual(
            {offer["type"] for offer in offers}, {"two_for_one", "discount"}
        )

    def test_the_title_keeps_the_words_but_drops_the_emojis(self):
        offers = extract.extract_post(
            post("🔝PROMOO🔝 2 HAMBURGUESAS con papitas por 2x1")
        )

        self.assertNotIn("🔝", offers[0]["title"])
        self.assertIn("HAMBURGUESAS", offers[0]["title"])


class ExtractRunTest(unittest.TestCase):
    def test_sends_a_post_with_a_weak_signal_to_review(self):
        result = extract.extract_run(
            [post("junto al combo de La Moncha, puro rap", "DY8SkxhETbY")]
        )

        self.assertEqual(result["offers"], [])
        self.assertEqual(len(result["review"]), 1)
        self.assertEqual(result["review"][0]["shortcode"], "DY8SkxhETbY")
        self.assertIn("combo", result["review"][0]["signals"])

    def test_ignores_a_post_with_no_signal_at_all(self):
        result = extract.extract_run([post("Nuestra ventana ya está en modo Navidad")])

        self.assertEqual(result["offers"], [])
        self.assertEqual(result["review"], [])

    def test_does_not_send_urgency_only_posts_to_review(self):
        # Six of the twenty real captions said "hoy" and offered nothing.
        result = extract.extract_run(
            [
                post("HOY LA MONCHA RECIBIÓ A UN DURO DEL RAP COLOMBIANO"),
                post("Hoy es día de Hamburguesas en Papá Pa'ay"),
            ]
        )

        self.assertEqual(result["offers"], [])
        self.assertEqual(result["review"], [])

    def test_splits_a_capture_into_both_lists(self):
        result = extract.extract_run(
            [
                post("2x1 en cortes de res", "OFFER"),
                post("junto al combo de La Moncha", "WEAK"),
                post("Nueva pizza de la casa", "NONE"),
            ]
        )

        self.assertEqual([o["shortcode"] for o in result["offers"]], ["OFFER"])
        self.assertEqual([r["shortcode"] for r in result["review"]], ["WEAK"])


if __name__ == "__main__":
    unittest.main()
