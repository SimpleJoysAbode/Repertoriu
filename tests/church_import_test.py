import io
import pathlib
import sys
import unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
import import_churches as mod

class ImportTests(unittest.TestCase):
    def test_strict_selection(self):
        source = "CUI^DENUMIRE^LOCALITATE^JUDET^TELEFON\n1^BISERICA PENTICOSTALA TEST^Zalau^SJ^000\n2^ASOCIATIA PENTICOSTALA^Zalau^SJ^111\n3^BISERICA BAPTISTA^Zalau^SJ^222\n4^FILIALA PENTICOSTALA TEST^Cluj-Napoca^CJ^333\n5^BISERICA PENTICOSTALA ALTA^Test^XX^444\n"
        rows = mod.parse(io.BytesIO(source.encode()))
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]["county"], "Sălaj")
        self.assertEqual(rows[1]["county"], "Cluj")
        self.assertEqual(set(rows[0]), {"name","locality","county","source"})
    def test_unrecognized_columns_fail(self):
        with self.assertRaises(ValueError):
            mod.parse(io.BytesIO(b"1,CHURCH,PLACE,COUNTY\n"))
    def test_diacritics(self):
        self.assertTrue(mod.church_name("Biserica Penticostală Sfânta Treime"))
        self.assertFalse(mod.church_name("Comunitatea Regională Penticostală"))
        self.assertEqual(mod.county("JUD. Bistriţa-Năsăud"), "Bistrița-Năsăud")
