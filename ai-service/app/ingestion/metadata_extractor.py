from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json


ACT_METADATA = {
    "indian_contract_act_1872": {
        "title": "Indian Contract Act, 1872",
        "year": 1872,
        "category": "Contract Law"
    },

    "commercial_courts_act_2015": {
        "title": "Commercial Courts Act, 2015",
        "year": 2015,
        "category": "Commercial Law"
    },

    "companies_act_2013": {
        "title": "Companies Act, 2013",
        "year": 2013,
        "category": "Company Law"
    },

    "sale_of_goods_act_1930": {
        "title": "Sale of Goods Act, 1930",
        "year": 1930,
        "category": "Commercial Law"
    },

    "arbitration_and_conciliation_act_1996": {
        "title": "Arbitration and Conciliation Act, 1996",
        "year": 1996,
        "category": "Arbitration Law"
    },

    "specific_relief_act_1963": {
        "title": "Specific Relief Act, 1963",
        "year": 1963,
        "category": "Civil Law"
    },

    "insolvency_and_bankruptcy_code_2016": {
        "title": "Insolvency and Bankruptcy Code, 2016",
        "year": 2016,
        "category": "Insolvency Law"
    }
}


def extract_metadata(file_path):

    file_path = Path(file_path)

    document_id = hashlib.sha256(
        file_path.read_bytes()
    ).hexdigest()

    is_judgment = (
        file_path.parent.name == "judgments"
    )

    if is_judgment:

        metadata_file = (
            file_path.parent / "metadata.json"
        )

        if not metadata_file.exists():
            raise ValueError(
                "Judgment metadata.json not found"
            )

        metadata = json.loads(
            metadata_file.read_text(
                encoding="utf-8"
            )
        )

        details = metadata.get(file_path.name)

        if not details:
            raise ValueError(
                f"Missing metadata: {file_path.name}"
            )

    else:

        details = ACT_METADATA.get(
            file_path.stem,
            {}
        )

    return {
        "document_id": document_id,
        "file_name": file_path.name,

        "title": details.get(
            "title",
            file_path.stem
        ),

        "year": details.get("year"),

        "category": details.get(
            "category",
            "Unknown"
        ),

        "document_type": (
            "judgment" if is_judgment else "act"
        ),

        "court": details.get("court"),

        "case_number": details.get("case_number"),

        "jurisdiction": "India",

        "source": details.get(
            "source",
            "Unknown" if is_judgment else "India Code"
        ),

        "source_url": details.get("source_url"),

        "version_verified": False,

        "file_size": file_path.stat().st_size,

        "ingested_at": datetime.now(
            timezone.utc
        ).isoformat()
    }