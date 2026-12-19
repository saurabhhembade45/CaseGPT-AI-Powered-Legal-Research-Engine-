import unittest
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams

from app.config.settings import PRIVATE_COLLECTION_NAME
from app.routes.legal import ComparisonRequest, SummaryRequest, compare, summarize
from app.services.comparison_service import compare_cases
from app.services.summary_service import summarize_document


class DocumentAnalysisTests(unittest.TestCase):
    def setUp(self):
        self.owner = str(uuid4())
        self.pdf = str(uuid4())
        self.other = str(uuid4())
        db = QdrantClient(":memory:")
        self.addCleanup(db.close)
        db.create_collection(
            PRIVATE_COLLECTION_NAME,
            vectors_config=VectorParams(size=1, distance=Distance.COSINE)
        )
        # Point order differs from page order. Include unrelated data in the same index.
        rows = [
            (self.owner, self.pdf, 2, "second page"),
            (self.owner, self.pdf, 1, "first page"),
            (self.owner, self.other, 1, "other document"),
            (str(uuid4()), self.pdf, 1, "other user"),
        ]
        db.upsert(PRIVATE_COLLECTION_NAME, [
            PointStruct(id=i, vector=[1.0], payload={
                "user_id": user, "document_id": doc, "title": "case.pdf",
                "page_number": page, "chunk_index": 0, "chunk_id": str(i),
                "text": text
            })
            for i, (user, doc, page, text) in enumerate(rows)
        ])
        mock = patch("app.private.retrieval.get_private_collection", return_value=db)
        mock.start()
        self.addCleanup(mock.stop)

    @patch("app.services.summary_service.generate_structured_output")
    def test_private_summary(self, generate):
        generate.return_value = SimpleNamespace(source_ids=["S1"], model_dump=dict)
        result = summarize(SummaryRequest(document_id=self.pdf, user_id=self.owner))["data"]
        context = generate.call_args.kwargs["inputs"]["context"]
        self.assertLess(context.index("first page"), context.index("second page"))
        self.assertNotIn("other", context)
        self.assertEqual(result["citations"][0]["page_number"], 1)
        self.assertIsNone(result["citations"][0]["source_url"])
        self.assertNotIn("user_id", result["citations"][0])
        for owner in (None, str(uuid4())):
            with self.assertRaises(LookupError):
                summarize_document(self.pdf, owner)
        generate.assert_called_once()

    @patch("app.services.document_service.get_document")
    @patch("app.services.comparison_service.generate_structured_output")
    def test_private_and_mixed_comparisons(self, generate, library):
        public_id = "a" * 64
        meta = {"title": "Library case", "document_id": public_id,
                "document_type": "judgment", "page_number": 1}
        library.return_value = {"metadata": meta, "chunks": [
            {"metadata": meta, "chunk_id": "abc", "text": "public decision"}
        ]}
        for second in (self.other, public_id):
            generate.return_value = SimpleNamespace(
                comparison=[], source_ids=["S1", "S3"], model_dump=dict
            )
            result = compare(ComparisonRequest(
                case_one_id=self.pdf, case_two_id=second, user_id=self.owner
            ))["data"]
            self.assertEqual([c["document_id"] for c in result["citations"]],
                             [self.pdf, second])
            context = generate.call_args.kwargs["inputs"]["context"]
            self.assertIn("Case 1 - case.pdf", context)
            self.assertIn("Case 2 - ", context)
            self.assertNotIn("other user", context)
        self.assertEqual(result["citations"][1]["title"], "Library case")
        meta["document_type"] = "act"
        with self.assertRaises(ValueError):
            compare_cases(public_id, self.pdf, self.owner)

