"""Automated tests for one-page CV PDF generation."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from generate_cv_pdf import (
    DEFAULT_ROOT,
    build_output_path,
    count_pdf_pages,
    find_browser,
    generate_cv_pdf,
)


class TestPdfUtilities(unittest.TestCase):
    def test_count_pdf_pages_reads_pages_count(self) -> None:
        # Arrange
        sample_pdf = (
            b"%PDF-1.4\n"
            b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
            b"2 0 obj << /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >> endobj\n"
            b"3 0 obj << /Type /Page /Parent 2 0 R >> endobj\n"
            b"4 0 obj << /Type /Page /Parent 2 0 R >> endobj\n"
            b"%%EOF\n"
        )
        with tempfile.TemporaryDirectory() as tmp:
            pdf_file = Path(tmp) / "two_pages.pdf"
            pdf_file.write_bytes(sample_pdf)

            # Act
            pages = count_pdf_pages(pdf_file)

            # Assert
            self.assertEqual(pages, 2)

    def test_count_pdf_pages_rejects_non_pdf(self) -> None:
        # Arrange
        with tempfile.TemporaryDirectory() as tmp:
            bad_file = Path(tmp) / "not_a_pdf.txt"
            bad_file.write_text("hello", encoding="utf-8")

            # Act / Assert
            with self.assertRaises(ValueError):
                count_pdf_pages(bad_file)

    def test_find_browser_rejects_missing_explicit_path(self) -> None:
        # Arrange
        missing = Path("nonexistent_browser_binary.exe")

        # Act / Assert
        with self.assertRaises(FileNotFoundError):
            find_browser(missing)

    def test_build_output_path_formats_language_suffix(self) -> None:
        # Arrange / Act
        path_fr = build_output_path("fr", Path("assets/pdf"))
        path_en = build_output_path("en", Path("assets/pdf"))

        # Assert
        self.assertEqual(path_fr.name, "CV_Samuel_Chapuis_FR.pdf")
        self.assertEqual(path_en.name, "CV_Samuel_Chapuis_EN.pdf")


class TestGenerateCvPdfIntegration(unittest.TestCase):
    def test_generates_single_page_pdf_for_fr_and_en(self) -> None:
        # Arrange
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)

            for lang in ("fr", "en"):
                output_pdf = build_output_path(lang, tmp_dir)

                # Act
                generated = generate_cv_pdf(
                    lang=lang,
                    output_path=output_pdf,
                    root_dir=DEFAULT_ROOT,
                )

                # Assert
                self.assertTrue(generated.is_file())
                self.assertGreater(generated.stat().st_size, 20_000)
                self.assertEqual(count_pdf_pages(generated), 1)

    def test_rejects_unsupported_language(self) -> None:
        # Arrange
        with tempfile.TemporaryDirectory() as tmp:
            output_pdf = Path(tmp) / "cv_de.pdf"

            # Act / Assert
            with self.assertRaises(ValueError):
                generate_cv_pdf(lang="de", output_path=output_pdf, root_dir=DEFAULT_ROOT)


if __name__ == "__main__":
    unittest.main()
