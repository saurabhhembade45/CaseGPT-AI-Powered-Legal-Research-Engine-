from io import BytesIO

from xml.sax.saxutils import escape

from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer
)

from reportlab.lib.styles import (
    getSampleStyleSheet,
    ParagraphStyle
)

from reportlab.lib.pagesizes import A4

from reportlab.lib import colors


def add_page_number(canvas, doc):

    canvas.saveState()

    canvas.setFont("Helvetica", 9)

    canvas.setFillColor(colors.grey)

    canvas.drawString(
        45,
        30,
        "CaseGPT | Legal Research Report"
    )

    canvas.drawRightString(
        A4[0] - 45,
        30,
        f"Page {doc.page}"
    )

    canvas.restoreState()


def generate_report_pdf(report):

    buffer = BytesIO()

    doc = SimpleDocTemplate(

        buffer,

        pagesize=A4,

        rightMargin=45,

        leftMargin=45,

        topMargin=45,

        bottomMargin=55,

        title="CaseGPT Legal Research Report",

        author="CaseGPT"

    )

    styles = getSampleStyleSheet()

    styles.add(

        ParagraphStyle(

            name="ReportBrand",

            fontName="Helvetica-Bold",

            fontSize=24,

            leading=28,

            textColor=colors.HexColor("#172554"),

            spaceAfter=15

        )

    )

    styles["Normal"].fontSize = 10

    styles["Normal"].leading = 15

    styles["Normal"].spaceAfter = 8

    styles["Heading2"].textColor = colors.HexColor(
        "#172554"
    )

    story = []

    content = report["content"]

    def add_text(text, style="Normal"):

        safe_text = escape(str(text))

        safe_text = safe_text.replace(
            "\n",
            "<br/>"
        )

        story.append(
            Paragraph(safe_text, styles[style])
        )

    add_text("CaseGPT", "ReportBrand")

    add_text("Legal Research Report", "Heading1")

    add_text(report["title"], "Heading2")

    add_text(
        f"Created: {report['created_at']}"
    )

    add_text(
        "AI-generated research assistance. "
        "Not professional legal advice."
    )

    story.append(Spacer(1, 15))

    add_text("1. Research Question", "Heading2")

    add_text(report["question"])

    add_text("2. Executive Summary", "Heading2")

    add_text(content["executive_summary"])

    add_text("3. Legal Findings", "Heading2")

    for index, finding in enumerate(
        content["findings"],
        start=1
    ):

        add_text(
            f"3.{index} {finding['heading']}",
            "Heading3"
        )

        add_text(finding["explanation"])

        references = ", ".join(
            finding["source_ids"]
        )

        add_text(
            f"Supporting references: {references}"
        )

    add_text("4. Conclusion", "Heading2")

    add_text(content["conclusion"])

    add_text("5. Limitations", "Heading2")

    for limitation in content["limitations"]:

        add_text(f"- {limitation}")

    add_text("6. References", "Heading2")

    for citation in report["citations"]:

        reference = (

            f"[{citation['source_id']}] "

            f"{citation['title']}, "

            f"PDF page {citation['page_number']}."

        )

        add_text(reference)

        if citation.get("source_url"):

            add_text(
                f"Source: {citation['source_url']}"
            )

        else:

            add_text(
                "Original source URL unavailable."
            )

    add_text("Verification Status", "Heading2")

    add_text(report["verification_status"])

    doc.build(

        story,

        onFirstPage=add_page_number,

        onLaterPages=add_page_number

    )

    buffer.seek(0)

    return buffer