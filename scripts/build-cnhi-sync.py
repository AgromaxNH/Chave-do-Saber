import json
import re
import unicodedata
from datetime import date, datetime
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK = ROOT / "library-source" / "Gestão de treinamentos serviços.xlsx"

PROFESSIONALS = {
    "seed-prof-1": "João Vitor Serrão Ramos",
    "seed-prof-2": "Matheus Felipe da Costa de Paiva",
    "seed-prof-3": "Matheus Nascimento Monteiro",
    "seed-prof-4": "Roberth Henrique Baia Farias",
    "seed-prof-5": "Jardel Oliveira Lima",
    "seed-prof-14": "Kauã Jander Costa Alves",
    "doc-prof-francisco": "Francisco da Conceição Santos",
    "doc-prof-wesllyn": "Wesllyn Paulo Marques Ribeiro",
    "doc-prof-jonas": "Jonas dos Santos Monteiro",
    "seed-prof-15": "Douglas Henrique dos Santos",
    "seed-prof-16": "Eduardo Pablo da Conceição Sousa",
    "seed-prof-17": "Vitor Daniel Mesquita da Silveira",
    "seed-prof-18": "Willelis Gama Oliveira",
    "seed-prof-19": "Danilo Souza Soares",
    "seed-prof-20": "Fernando Sousa de Almeida",
    "seed-prof-21": "Leonardo Pire Martinez",
    "seed-prof-22": "Leocarlos Silva da Conceição",
    "seed-prof-23": "Gabryel de Jesus Parente",
    "doc-prof-marcelo": "Marcelo Vaz Gomes",
}


def normalize(value):
    text = unicodedata.normalize("NFD", str(value or ""))
    text = "".join(char for char in text if unicodedata.category(char) != "Mn")
    return re.sub(r"[^A-Z0-9]+", " ", text.upper()).strip()


def valid_date(value):
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    raw = str(value or "").strip()
    match = re.fullmatch(r"(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})", raw)
    if not match:
        return None
    day, month, year = map(int, match.groups())
    if year < 100:
        year += 2000
    try:
        return date(year, month, day).isoformat()
    except ValueError:
        return None


workbook = openpyxl.load_workbook(WORKBOOK, data_only=True, read_only=True, keep_links=False)
code_sheet = workbook["CÓDIGO"]
base_sheet = workbook["BASE CNHI"]
code_rows = list(code_sheet.iter_rows(values_only=True))
base_rows = list(base_sheet.iter_rows(values_only=True))

base_headers = {
    normalize(value): column
    for column, value in enumerate(base_rows[10][2:], start=2)
    if value
}

catalog = []
for source in code_rows[1:]:
    sprint_raw = str(source[0] or "")
    name = str(source[1] or "").strip()
    code = str(source[2] or "").strip()
    match = re.search(r"(\d+)", sprint_raw)
    if not (match and name and code):
        continue
    column = base_headers.get(normalize(name))
    if column:
        catalog.append({
            "sprint": int(match.group(1)),
            "name": name,
            "code": code,
            "type": "CNHi",
            "baseColumn": column,
        })

base_people = {
    normalize(source[0]): source
    for source in base_rows[11:]
    if source[0]
}

rows = []
audit = []
for professional_id, name in PROFESSIONALS.items():
    source_row = base_people.get(normalize(name))
    completed = []
    if source_row:
        for training in catalog:
            completed_at = valid_date(source_row[training["baseColumn"]])
            if completed_at:
                completed.append({**training, "completedAt": completed_at})
                rows.append((professional_id, training["code"], training["sprint"], completed_at))
    by_sprint = {str(sprint): sum(item["sprint"] == sprint for item in completed) for sprint in range(1, 7)}
    audit.append({
        "professionalId": professional_id,
        "professionalName": name,
        "matchedInBase": bool(source_row),
        "completedBySprint": by_sprint,
        "completedTotal": len(completed),
    })

catalog_output = [{key: item[key] for key in ("sprint", "name", "code", "type")} for item in catalog]
(ROOT / "app/data/cnhi-catalog.json").write_text(
    json.dumps(catalog_output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
(ROOT / "app/data/cnhi-audit.json").write_text(
    json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)

sql = [
    "DELETE FROM `training_progress` WHERE UPPER(TRIM(`source`))='CNHI ACADEMY';",
]
for index, (professional_id, code, sprint, completed_at) in enumerate(rows, start=1):
    sql.append("--> statement-breakpoint")
    sql.append(
        "INSERT INTO `training_progress` "
        "(`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`) "
        f"VALUES ('base-cnhi-{index}','{professional_id}','{code}',{sprint},'APROVADO',"
        f"'{completed_at}T00:00:00.000Z','CNHi Academy',CURRENT_TIMESTAMP) "
        "ON CONFLICT(`professional_id`,`training_code`) DO UPDATE SET "
        "`sprint`=excluded.`sprint`,`status`=excluded.`status`,`completed_at`=excluded.`completed_at`,"
        "`source`=excluded.`source`,`updated_at`=CURRENT_TIMESTAMP;"
    )
(ROOT / "drizzle/0020_sync_cnhi_valid_dates.sql").write_text("\n".join(sql) + "\n", encoding="utf-8")

counts = {sprint: sum(item["sprint"] == sprint for item in catalog) for sprint in range(1, 7)}
print(json.dumps({"catalogCounts": counts, "professionals": len(audit), "completedRows": len(rows)}, ensure_ascii=False))
