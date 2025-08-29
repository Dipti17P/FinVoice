@app.get("/notifications")
def notifications(user: str):
    user_expenses = [e for e in expenses if e["user"] == user]
    total = sum(e["amount"] for e in user_expenses)
    alerts = []
    if total > 5000:  # Example rule
        alerts.append("⚠️ You have spent more than ₹5000 this month!")
    if any("bill" in e["description"].lower() for e in user_expenses):
        alerts.append("💡 Don’t forget to pay your upcoming bills.")
    return {"alerts": alerts}
