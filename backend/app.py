# backend/app.py
from fastapi import FastAPI, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from PIL import Image
import pytesseract
import io
import csv
import xlsxwriter
import os

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Allow all origins (for testing)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://127.0.0.1:5500"] if using Live Server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app = FastAPI()

# ---- In-memory storage ----
users = {}
expenses = []


# ---- Models ----
class User(BaseModel):
    username: str
    password: str

class Expense(BaseModel):
    user: str
    description: str
    amount: float
    category: str = "Other"


# ---- Auth ----
@app.post("/signup")
def signup(user: User):
    if user.username in users:
        return {"error": "User already exists"}
    users[user.username] = user.password
    return {"message": "User created successfully"}

@app.post("/login")
def login(user: User):
    if users.get(user.username) == user.password:
        return {"message": "Login successful"}
    return {"error": "Invalid credentials"}


# ---- Expenses ----
@app.post("/add_expense")
def add_expense(exp: Expense):
    expenses.append(exp.dict())
    return {"message": "Expense added", "data": exp.dict()}

@app.get("/get_expenses")
def get_expenses(user: str):
    user_expenses = [e for e in expenses if e["user"] == user]
    return {"expenses": user_expenses}


# ---- Reports (summary) ----
@app.get("/get_reports")
def get_reports(user: str):
    user_expenses = [e for e in expenses if e["user"] == user]
    total = sum(e["amount"] for e in user_expenses)
    categories = {}
    for e in user_expenses:
        categories[e["category"]] = categories.get(e["category"], 0) + e["amount"]
    return {"total": total, "by_category": categories}


# ---- OCR Bill Scanner ----
@app.post("/scan_bill")
async def scan_bill(file: UploadFile):
    contents = await file.read()
    image = Image.open(io.BytesIO(contents))
    text = pytesseract.image_to_string(image)
    return {"scanned_text": text}


# ---- Smart Notifications ----
@app.get("/notifications")
def notifications(user: str):
    user_expenses = [e for e in expenses if e["user"] == user]
    total = sum(e["amount"] for e in user_expenses)
    alerts = []
    if total > 5000:
        alerts.append("⚠️ You have spent more than ₹5000 this month!")
    if any("bill" in e["description"].lower() for e in user_expenses):
        alerts.append("💡 Don’t forget to pay your upcoming bills.")
    return {"alerts": alerts}


# ---- PDF Report Download ----
@app.get("/download-report/pdf/{username}")
def download_report_pdf(username: str, start: str = "N/A", end: str = "N/A"):
    filename = f"report_{username}.pdf"
    user_expenses = [e for e in expenses if e["user"] == username]

    c = canvas.Canvas(filename, pagesize=letter)
    c.setFont("Helvetica-Bold", 18)
    c.setFillColor(colors.darkblue)
    c.drawString(180, 750, "📊 FinTrack Expense Report")

    c.setFont("Helvetica", 12)
    c.setFillColor(colors.black)
    c.drawString(100, 720, f"User: {username}")
    c.drawString(100, 700, f"Duration: {start} → {end}")

    c.line(80, 690, 530, 690)

    y = 660
    c.setFont("Helvetica-Bold", 12)
    c.drawString(100, y, "Category")
    c.drawString(250, y, "Description")
    c.drawString(450, y, "Amount (₹)")
    y -= 20

    total = 0
    for e in user_expenses:
        c.setFont("Helvetica", 11)
        c.drawString(100, y, e["category"])
        c.drawString(250, y, e["description"][:20])  # trim text
        c.drawString(450, y, str(e["amount"]))
        total += e["amount"]
        y -= 20

    c.setFont("Helvetica-Bold", 12)
    c.setFillColor(colors.red)
    c.drawString(100, y - 10, f"TOTAL: ₹{total}")
    c.save()

    return FileResponse(path=filename, filename=filename, media_type="application/pdf")


# ---- CSV Report ----
@app.get("/download-report/csv/{username}")
def download_report_csv(username: str):
    filename = f"report_{username}.csv"
    user_expenses = [e for e in expenses if e["user"] == username]

    with open(filename, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["Category", "Description", "Amount"])
        for e in user_expenses:
            writer.writerow([e["category"], e["description"], e["amount"]])

    return FileResponse(path=filename, filename=filename, media_type="text/csv")


# ---- Excel Report ----
@app.get("/download-report/excel/{username}")
def download_report_excel(username: str):
    filename = f"report_{username}.xlsx"
    user_expenses = [e for e in expenses if e["user"] == username]

    workbook = xlsxwriter.Workbook(filename)
    sheet = workbook.add_worksheet("Expenses")

    # Styling
    bold = workbook.add_format({"bold": True, "bg_color": "#D9E1F2"})
    money_fmt = workbook.add_format({"num_format": "₹#,##0"})

    sheet.write("A1", "Category", bold)
    sheet.write("B1", "Description", bold)
    sheet.write("C1", "Amount", bold)

    row = 1
    total = 0
    for e in user_expenses:
        sheet.write(row, 0, e["category"])
        sheet.write(row, 1, e["description"])
        sheet.write_number(row, 2, e["amount"], money_fmt)
        total += e["amount"]
        row += 1

    sheet.write(row, 1, "TOTAL", bold)
    sheet.write_number(row, 2, total, money_fmt)

    workbook.close()
    return FileResponse(path=filename, filename=filename, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
