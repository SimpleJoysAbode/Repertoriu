import hashlib
import importlib.util
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

spec = importlib.util.spec_from_file_location("catalog_import",Path(__file__).resolve().parents[1]/"scripts/catalog_import.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)

class CatalogImportTest(unittest.TestCase):
    def test_build(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            archive=root/"source.zip"
            xml="<song><title>Cântare demonstrativă</title><author>Autor Test</author><key>G</key><theme>Crăciun</theme><lyrics>[V1]&#10; Text original de test&#10;[C]&#10; Refren original de test</lyrics></song>"
            with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED) as z:
                z.writestr("a.xml",xml)
                z.writestr("b.xml",xml)
                z.writestr("not-approved.xml",xml.replace("demonstrativă","exclusă"))
            report=C.generate(archive,root/"catalog",{"a.xml","b.xml"})
            self.assertEqual(report["unique"],1)
            self.assertEqual(report["duplicates"],1)
            self.assertEqual(report["skipped"],1)
            m=json.loads((root/"catalog/manifest.json").read_text())
            self.assertEqual(m["count"],1)
            for x in [m["index"]]+m["shards"]:
                data=(root/x["path"]).read_bytes()
                self.assertEqual(hashlib.sha256(data).hexdigest(),x["sha256"])
            r=json.loads((root/m["shards"][0]["path"]).read_text())[0]
            self.assertEqual(r["author"],"Autor Test")
            self.assertIn("[Refren]\n",r["lyrics"])
            self.assertEqual(r["categories"],["Crăciun"])
            self.assertEqual(C.generate(archive,root/"catalog",{"a.xml","b.xml"})["unique"],1)
    def test_dtd_rejected(self):
        with self.assertRaises(ValueError):
            C.parse_song(b"<!DOCTYPE song [<!ENTITY x 'test'>]><song/>","bad.xml")
    def test_lyrics(self):
        self.assertEqual(C.convert_lyrics("[V]\n.G\n Text"),"[Strofa]\n{G}Text")

if __name__=="__main__":
    unittest.main()
