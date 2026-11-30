"""Patentfamilien je Firma und Jahr aus dem öffentlichen Google-Patents-Datensatz (BigQuery).
Python 3. Vorher einmal einrichten (siehe BERICHT.md, Abschnitt "Was du einrichten musst").
Aufruf:  python patente_bigquery.py
Es wird nichts verändert, nur gelesen. Ergebnis: patente_je_jahr.csv neben dieser Datei."""
import csv, os
from google.cloud import bigquery  # pip install google-cloud-bigquery

# Suchbegriffe je Firma (Teile des Anmeldernamens, in Großbuchstaben). Nur als Test.
FIRMEN = {
    "Sanner": ["SANNER GMBH"],
    "Baumüller": ["BAUMUELLER", "BAUMULLER", "BAUMÜLLER"],
    "JUMO": ["JUMO GMBH", "JUMO GMBH & CO"],
    "Knoll": ["KNOLL MASCHINENBAU"],
    "Grünbeck": ["GRUENBECK", "GRUNBECK", "GRÜNBECK"],
}
SQL = """
SELECT @firma AS firma, CAST(DIV(filing_date, 10000) AS INT64) AS jahr,
       COUNT(DISTINCT family_id) AS patentfamilien
FROM `patents-public-data.patents.publications`, UNNEST(assignee_harmonized) AS a
WHERE filing_date BETWEEN 20160101 AND 20251231
  AND EXISTS (SELECT 1 FROM UNNEST(@begriffe) AS b WHERE UPPER(a.name) LIKE CONCAT('%', b, '%'))
GROUP BY firma, jahr ORDER BY jahr
"""
client = bigquery.Client()  # nutzt dein angemeldetes Google-Konto
zeilen = []
for firma, begriffe in FIRMEN.items():
    cfg = bigquery.QueryJobConfig(query_parameters=[
        bigquery.ScalarQueryParameter("firma", "STRING", firma),
        bigquery.ArrayQueryParameter("begriffe", "STRING", begriffe)])
    for r in client.query(SQL, job_config=cfg).result():
        zeilen.append((r.firma, r.jahr, r.patentfamilien))
with open(os.path.join(os.path.dirname(__file__), "patente_je_jahr.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["firma", "jahr", "patentfamilien"]); w.writerows(zeilen)
print(len(zeilen), "Zeilen geschrieben")
