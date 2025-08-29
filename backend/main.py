from fastapi import FastAPI, Request
from fastapi.responses import FileResponse
import base64
from reportlab.platypus import SimpleDocTemplate, Paragraph, Image, Spacer
from reportlab.lib.styles import getSampleStyleSheet

app = FastAPI()

@app.post("/download-report/{user_id}")
async def download_report(user_id: int, request: Request):
    data = await request.json()
    start, end, chart = data["start"], data["end"], data["chart"]

    # Decode chart image
    header, encoded = chart.split(",", 1)
    image_bytes = base64.b64decode(encoded)
    with open("chart.png", "wb") as f:
        f.write(image_bytes)

    # Create PDF
    doc = SimpleDocTemplate("report.pdf")
    styles = getSampleStyleSheet()
    content = [
        Paragraph(f"Finance Report ({start} to {end})", styles["Title"]),
        Paragraph("Total Income: ₹10000", styles["Normal"]),
        Paragraph("Total Expense: ₹5000", styles["Normal"]),
        Paragraph("Balance: ₹5000", styles["Normal"]),
        Spacer(1, 20),
        Image("chart.png", width=400, height=300)
    ]
    doc.build(content)

    return FileResponse("report.pdf", filename="report.pdf")
