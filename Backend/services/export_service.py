"""
User Data Export Service
Exports decrypted health data as CSV or PDF with anomaly highlights.
"""
import io
import csv
from datetime import datetime
from utils.encryption import decrypt_data


def _flatten_record(record: dict) -> dict:
    """Flatten nested health record into a single-level dict for CSV."""
    return {
        "timestamp": record.get("timestamp", ""),
        "user_id": record.get("user_id", ""),
        "user_name": record.get("user_name", ""),
        "bpm": record.get("vitals", {}).get("bpm", ""),
        "spo2": record.get("vitals", {}).get("spo2", ""),
        "temperature_c": record.get("vitals", {}).get("temperature_c", ""),
        "activity_level": record.get("activity", {}).get("activity_level", ""),
        "steps_per_minute": record.get("activity", {}).get("steps_per_minute", ""),
        "calories_burned": record.get("activity", {}).get("calories_burned", ""),
        "sleep_stage": record.get("sleep", {}).get("sleep_stage", ""),
        "sleep_quality_score": record.get("sleep", {}).get("sleep_quality_score", ""),
        "is_anomaly": record.get("is_anomaly", False),
        "anomalies": "; ".join(record.get("anomalies", [])),
    }


def export_csv(records: list) -> bytes:
    """
    Export a list of health records as CSV bytes.
    Anomaly rows are flagged in the is_anomaly column.
    """
    if not records:
        return b""

    output = io.StringIO()
    flat = [_flatten_record(r) for r in records]
    writer = csv.DictWriter(output, fieldnames=flat[0].keys())
    writer.writeheader()
    writer.writerows(flat)
    return output.getvalue().encode("utf-8")


def export_pdf(records: list, user_name: str = "User") -> bytes:
    """
    Export health records as a styled PDF using pure Python (reportlab).
    Anomaly rows are highlighted in red.
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.units import cm
    except ImportError:
        # Fallback: return CSV if reportlab not installed
        return export_csv(records)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    # Title
    title_style = ParagraphStyle("title", parent=styles["Title"], fontSize=18, spaceAfter=12)
    story.append(Paragraph(f"Health Report — {user_name}", title_style))
    story.append(Paragraph(f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}", styles["Normal"]))
    story.append(Spacer(1, 0.5*cm))

    # Summary stats
    anomaly_count = sum(1 for r in records if r.get("is_anomaly"))
    story.append(Paragraph(f"Total Records: {len(records)}  |  Anomalies: {anomaly_count}", styles["Normal"]))
    story.append(Spacer(1, 0.5*cm))

    # Table
    headers = ["Time", "BPM", "SpO2%", "Temp°C", "Activity", "Sleep Stage", "⚠ Anomaly"]
    table_data = [headers]

    for r in records:
        v = r.get("vitals", {})
        a = r.get("activity", {})
        s = r.get("sleep", {})
        ts = r.get("timestamp", "")[:16].replace("T", " ")
        row = [
            ts,
            str(v.get("bpm", "")),
            str(v.get("spo2", "")),
            str(v.get("temperature_c", "")),
            a.get("activity_level", ""),
            s.get("sleep_stage", ""),
            "YES" if r.get("is_anomaly") else "no",
        ]
        table_data.append(row)

    col_widths = [3.8*cm, 1.5*cm, 1.8*cm, 1.8*cm, 2.5*cm, 2.5*cm, 2*cm]
    table = Table(table_data, colWidths=col_widths, repeatRows=1)

    style = TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1a73e8")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f5f5f5")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#dddddd")),
        ("ALIGN", (1, 1), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ])

    # Highlight anomaly rows in red
    for i, r in enumerate(records, start=1):
        if r.get("is_anomaly"):
            style.add("BACKGROUND", (0, i), (-1, i), colors.HexColor("#fdecea"))
            style.add("TEXTCOLOR", (6, i), (6, i), colors.HexColor("#c62828"))
            style.add("FONTNAME", (6, i), (6, i), "Helvetica-Bold")

    table.setStyle(style)
    story.append(table)
    doc.build(story)
    return buffer.getvalue()


def decrypt_and_export(encrypted_records: list, fmt: str = "csv", user_name: str = "User") -> bytes:
    """
    Decrypt a list of encrypted record strings and export.
    fmt: 'csv' or 'pdf'
    """
    decrypted = []
    for enc in encrypted_records:
        try:
            decrypted.append(decrypt_data(enc))
        except Exception:
            pass

    if fmt == "pdf":
        return export_pdf(decrypted, user_name=user_name)
    return export_csv(decrypted)
