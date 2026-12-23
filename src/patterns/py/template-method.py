import csv
import io
import json
from abc import ABC, abstractmethod
from pathlib import Path


class Importer(ABC):
    def run(self, path):                      # the template: order is fixed
        raw = self.read(path)
        rows = self.parse(raw)                # varies
        valid = [r for r in rows if self.validate(r)]
        self.save(valid)
        self.report(len(rows), len(valid))

    def read(self, path):
        return Path(path).read_text()

    @abstractmethod
    def parse(self, text): ...                # subclass MUST implement

    def validate(self, row):                  # hook with a default
        return "@" in row.get("email", "")

    def save(self, rows):
        db.insert_many("users", rows)

    def report(self, n, ok):
        print(f"{ok}/{n} rows imported")


class CsvImporter(Importer):
    def parse(self, text):
        return list(csv.DictReader(io.StringIO(text)))

class JsonImporter(Importer):
    def parse(self, text):
        return json.loads(text)

class XmlImporter(Importer):
    def parse(self, text):
        return xml_to_dicts(text)

    def validate(self, row):                  # extend a hook
        return super().validate(row) and bool(row.get("country"))
