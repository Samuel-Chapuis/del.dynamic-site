"""Generate one-page A4 PDF versions of the web CV (FR and EN).

Uses Python's standard library and a local Chromium-based browser
(Google Chrome or Microsoft Edge) in headless print-to-pdf mode so the
PDF stays strictly synchronized with ``cv-samuel-chapuis.html`` and
``assets/js/cv-i18n.js``.
"""

from __future__ import annotations

import argparse
import functools
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SUPPORTED_LANGS: tuple[str, ...] = ("fr", "en")
DEFAULT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUTPUT_DIR = DEFAULT_ROOT / "assets" / "pdf"

_BROWSER_CANDIDATES: tuple[Path, ...] = (
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
    Path("/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"),
)

_BROWSER_COMMANDS: tuple[str, ...] = (
    "chrome",
    "google-chrome",
    "chromium",
    "chromium-browser",
    "msedge",
)

_PAGES_COUNT_RE = re.compile(
    rb"/Type\s*/Pages\b[^>]*?/Count\s+(\d+)|/Count\s+(\d+)[^>]*?/Type\s*/Pages\b",
    re.DOTALL,
)
_SINGLE_PAGE_RE = re.compile(rb"/Type\s*/Page\b(?!s)")


class _QuietHTTPHandler(SimpleHTTPRequestHandler):
    """Static file handler that suppresses request logs."""

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return


def find_browser(explicit_path: Path | None = None) -> Path:
    """Return the path to a Chromium-based browser executable."""
    if explicit_path is not None:
        resolved = explicit_path.expanduser().resolve()
        if not resolved.is_file():
            raise FileNotFoundError(f"Browser executable not found: {resolved}")
        return resolved

    for candidate in _BROWSER_CANDIDATES:
        if candidate.is_file():
            return candidate

    for command in _BROWSER_COMMANDS:
        found = shutil.which(command)
        if found:
            return Path(found)

    raise FileNotFoundError(
        "No Chromium-based browser (Chrome/Edge) found. "
        "Pass --browser <path> explicitly."
    )


def count_pdf_pages(pdf_path: Path) -> int:
    """Return the number of pages in a PDF file using stdlib parsing."""
    data = pdf_path.read_bytes()
    if not data.startswith(b"%PDF-"):
        raise ValueError(f"File is not a valid PDF: {pdf_path}")

    counts: list[int] = []
    for match in _PAGES_COUNT_RE.finditer(data):
        raw = match.group(1) or match.group(2)
        if raw:
            counts.append(int(raw))

    if counts:
        return max(counts)

    leaf_pages = len(_SINGLE_PAGE_RE.findall(data))
    if leaf_pages > 0:
        return leaf_pages

    raise ValueError(f"Could not determine page count for PDF: {pdf_path}")


def _start_local_server(root_dir: Path) -> tuple[ThreadingHTTPServer, threading.Thread, int]:
    """Start an ephemeral local HTTP server serving ``root_dir``."""
    handler = functools.partial(_QuietHTTPHandler, directory=str(root_dir))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = int(server.server_address[1])
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, thread, port


def generate_cv_pdf(
    lang: str,
    output_path: Path,
    root_dir: Path = DEFAULT_ROOT,
    browser_path: Path | None = None,
    timeout_s: int = 30,
) -> Path:
    """Render the one-page web CV to a verified single-page A4 PDF."""
    lang_norm = lang.lower().strip()
    if lang_norm not in SUPPORTED_LANGS:
        raise ValueError(f"Unsupported language '{lang}'. Expected one of {SUPPORTED_LANGS}.")

    browser = find_browser(browser_path)
    output = output_path.expanduser().resolve()
    output.parent.mkdir(parents=True, exist_ok=True)

    server, thread, port = _start_local_server(root_dir.resolve())
    try:
        url = f"http://127.0.0.1:{port}/cv-samuel-chapuis.html?lang={lang_norm}&mode=onepage"
        with tempfile.TemporaryDirectory(prefix="cv_pdf_chrome_") as profile_dir:
            cmd = [
                str(browser),
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--no-default-browser-check",
                f"--user-data-dir={profile_dir}",
                "--no-pdf-header-footer",
                "--virtual-time-budget=5000",
                f"--print-to-pdf={output}",
                url,
            ]
            if sys.platform.startswith("linux") and os.environ.get("CI"):
                cmd.insert(2, "--no-sandbox")
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=timeout_s,
                check=False,
            )
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)

    if result.returncode != 0:
        raise RuntimeError(
            f"Browser PDF export failed (exit {result.returncode}): {result.stderr.strip()}"
        )

    if not output.is_file() or output.stat().st_size == 0:
        raise RuntimeError(f"Expected PDF was not generated: {output}")

    pages = count_pdf_pages(output)
    if pages != 1:
        raise RuntimeError(
            f"Generated CV PDF ({lang_norm.upper()}) has {pages} pages instead of 1: {output}"
        )

    return output


def build_output_path(lang: str, output_dir: Path = DEFAULT_OUTPUT_DIR) -> Path:
    """Return the standard PDF filename for a given language."""
    return output_dir / f"CV_Samuel_Chapuis_{lang.upper()}.pdf"


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate 1-page A4 CV PDFs from cv-samuel-chapuis.html."
    )
    parser.add_argument(
        "--lang",
        choices=(*SUPPORTED_LANGS, "all"),
        default="all",
        help="Language version to generate (default: all).",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help="Directory where PDFs are written (default: assets/pdf).",
    )
    parser.add_argument(
        "--browser",
        type=Path,
        default=None,
        help="Optional path to Chrome/Edge executable.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    langs = SUPPORTED_LANGS if args.lang == "all" else (args.lang,)

    for lang in langs:
        target = build_output_path(lang, args.output_dir)
        generated = generate_cv_pdf(
            lang=lang,
            output_path=target,
            root_dir=DEFAULT_ROOT,
            browser_path=args.browser,
        )
        size_kb = generated.stat().st_size / 1024
        print(f"[OK] {lang.upper()} -> {generated} (1 page, {size_kb:.1f} KB)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
