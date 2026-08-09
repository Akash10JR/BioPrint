"""
BioPrint Test Report Generator
Generates an Excel report from pytest results using openpyxl.
"""
import os
import datetime
import openpyxl
from openpyxl.styles import (
    PatternFill, Font, Alignment, Border, Side
)
from openpyxl.utils import get_column_letter

REPORTS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "reports")
REPORT_FILE = os.path.join(REPORTS_DIR, "bioprint-test-report.xlsx")


PASS_FILL = PatternFill("solid", fgColor="C6EFCE")
FAIL_FILL = PatternFill("solid", fgColor="FFC7CE")
WARN_FILL = PatternFill("solid", fgColor="FFEB9C")
HEADER_FILL = PatternFill("solid", fgColor="1E293B")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=11)
BOLD = Font(bold=True)
CENTER = Alignment(horizontal="center", vertical="center")
LEFT = Alignment(horizontal="left", vertical="center", wrap_text=True)
THIN = Side(style="thin", color="D1D5DB")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

COLUMNS = [
    ("Test ID", 10),
    ("Test Name", 45),
    ("Category", 28),
    ("Suite", 12),
    ("Status", 10),
    ("Error Message", 50),
    ("Duration (ms)", 14),
    ("Timestamp", 22),
    ("Screenshot", 30),
]


def generate_report(results: list[dict], output_path: str = REPORT_FILE):
    """
    Generate an Excel report from a list of test result dicts.

    Each dict should have:
      - test_id (str)        e.g. "TC_001"
      - name (str)           human-readable test name
      - category (str)       e.g. "Auth - Login"
      - suite (str)          "Selenium" | "API"
      - status (str)         "PASS" | "FAIL"
      - error (str)          error message if FAIL, else ""
      - duration_ms (int)    elapsed time in milliseconds
      - timestamp (str)      ISO timestamp
      - screenshot (str)     path to screenshot or ""
    """
    os.makedirs(REPORTS_DIR, exist_ok=True)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Test Results"

    # ── Header row ────────────────────────────────────────────────────────────
    for col_idx, (col_name, col_width) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=1, column=col_idx, value=col_name)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = CENTER
        cell.border = BORDER
        ws.column_dimensions[get_column_letter(col_idx)].width = col_width

    ws.row_dimensions[1].height = 22
    ws.freeze_panes = "A2"

    # ── Data rows ────────────────────────────────────────────────────────────
    pass_count = fail_count = 0

    for row_idx, r in enumerate(results, start=2):
        status = r.get("status", "FAIL").upper()
        fill = PASS_FILL if status == "PASS" else FAIL_FILL

        row_data = [
            r.get("test_id", ""),
            r.get("name", ""),
            r.get("category", ""),
            r.get("suite", ""),
            status,
            r.get("error", ""),
            r.get("duration_ms", 0),
            r.get("timestamp", ""),
            r.get("screenshot", ""),
        ]

        for col_idx, value in enumerate(row_data, start=1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.border = BORDER
            cell.alignment = CENTER if col_idx in (1, 4, 5, 7) else LEFT
            # Only color Status column
            if col_idx == 5:
                cell.fill = fill
                cell.font = BOLD

        ws.row_dimensions[row_idx].height = 18

        if status == "PASS":
            pass_count += 1
        else:
            fail_count += 1

    # ── Summary sheet ────────────────────────────────────────────────────────
    ws2 = wb.create_sheet("Summary")
    ws2.column_dimensions["A"].width = 22
    ws2.column_dimensions["B"].width = 14

    summary_data = [
        ("BioPrint Test Report", None),
        ("Generated At", datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
        ("Total Tests", len(results)),
        ("Passed", pass_count),
        ("Failed", fail_count),
        ("Pass Rate", f"{int(100 * pass_count / max(len(results), 1))}%"),
    ]

    for i, (label, value) in enumerate(summary_data, start=1):
        a = ws2.cell(row=i, column=1, value=label)
        a.font = BOLD
        a.alignment = LEFT
        if value is not None:
            b = ws2.cell(row=i, column=2, value=value)
            b.alignment = CENTER

    wb.save(output_path)
    print(f"\n[report.py] Excel report saved -> {output_path}")
    print(f"            {pass_count} passed / {fail_count} failed / {len(results)} total")
    return output_path


# ── Pytest plugin hook ────────────────────────────────────────────────────────
_results: list[dict] = []


def pytest_runtest_logreport(report):
    """Collect test results during pytest run."""
    if report.when != "call":
        return

    status = "PASS" if report.passed else "FAIL"
    error = ""
    if report.failed and report.longrepr:
        error = str(report.longrepr)[:500]

    # Parse test ID from node id: tests/TC_001_TC_050.py::TestAuth::test_TC_001_login_screen_loads
    parts = report.nodeid.split("::")
    func_name = parts[-1] if parts else report.nodeid
    test_id = func_name.split("_")[1] + "_" + func_name.split("_")[2] if len(func_name.split("_")) > 2 else "TC_???"
    test_id = f"TC_{func_name.split('_')[1]}_{func_name.split('_')[2]}" if "test_TC_" in func_name else func_name

    _results.append({
        "test_id": test_id,
        "name": func_name.replace("test_", "").replace("_", " "),
        "category": parts[1] if len(parts) > 1 else "Unknown",
        "suite": "Selenium" if "selenium" in report.nodeid else "API",
        "status": status,
        "error": error,
        "duration_ms": int(report.duration * 1000),
        "timestamp": datetime.datetime.now().isoformat(timespec="seconds"),
        "screenshot": "",
    })


def pytest_sessionfinish(session, exitstatus):
    """Generate report at end of test session."""
    if _results:
        generate_report(_results)
