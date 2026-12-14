from flask import Flask, jsonify, request, send_from_directory
from pathlib import Path
from datetime import date
from uuid import uuid4
import os
from dotenv import load_dotenv

# Load local development settings from backend/.env when present.
load_dotenv(Path(__file__).resolve().parent / ".env")

ROOT = Path(__file__).resolve().parent.parent
app = Flask(__name__, static_folder=str(ROOT / "frontend"), static_url_path="")
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "development-only-change-me")

# Data disimpan sementara di Python Dictionary (tanpa database), sesuai Tugas 9.
data = {
    "trips": [
        {"trip_id": 1, "trip_name": "Bali Vacation", "destination": "Bali",
         "start_date": "2026-12-01", "end_date": "2026-12-15", "total_budget": 5000000}
    ],
    "categories": [
        {"category_id": 1, "category_name": "Food", "description": "Makanan dan minuman"},
        {"category_id": 2, "category_name": "Accommodation", "description": "Hotel dan penginapan"},
        {"category_id": 3, "category_name": "Transportation", "description": "Transportasi perjalanan"}
    ],
    "transactions": [
        {"transaction_id": 1, "trip_id": 1, "category_id": 1, "description": "Lunch",
         "amount": 50000, "transaction_date": "2026-12-02"},
        {"transaction_id": 2, "trip_id": 1, "category_id": 2, "description": "Hotel",
         "amount": 1500000, "transaction_date": "2026-12-03"},
        {"transaction_id": 3, "trip_id": 1, "category_id": 3, "description": "Bus Ticket",
         "amount": 100000, "transaction_date": "2026-12-04"}
    ],
    "users": []
}

COLLECTIONS = {
    "trips": ("trip_id", ["trip_name", "destination", "start_date", "end_date", "total_budget"]),
    "categories": ("category_id", ["category_name", "description"]),
    "transactions": ("transaction_id", ["trip_id", "category_id", "description", "amount", "transaction_date"])
}

def next_id(items, key):
    return max([item[key] for item in items], default=0) + 1

@app.get("/")
def home():
    return send_from_directory(ROOT / "frontend", "index.html")

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "Travel Budget API"})

@app.get("/api/<entity>")
def list_items(entity):
    if entity not in COLLECTIONS:
        return jsonify({"error": "Entity tidak ditemukan"}), 404
    return jsonify(data[entity])

@app.post("/api/<entity>")
def create_item(entity):
    if entity not in COLLECTIONS:
        return jsonify({"error": "Entity tidak ditemukan"}), 404
    payload = request.get_json(silent=True) or {}
    key, fields = COLLECTIONS[entity]
    missing = [field for field in fields if field not in payload or payload[field] in ("", None)]
    if missing:
        return jsonify({"error": "Field wajib belum diisi", "fields": missing}), 400
    item = {key: next_id(data[entity], key)}
    item.update({field: payload[field] for field in fields})
    data[entity].append(item)
    return jsonify(item), 201

@app.get("/api/<entity>/<int:item_id>")
def get_item(entity, item_id):
    if entity not in COLLECTIONS:
        return jsonify({"error": "Entity tidak ditemukan"}), 404
    key, _ = COLLECTIONS[entity]
    item = next((x for x in data[entity] if x[key] == item_id), None)
    return (jsonify(item), 200) if item else (jsonify({"error": "Data tidak ditemukan"}), 404)

@app.put("/api/<entity>/<int:item_id>")
def update_item(entity, item_id):
    if entity not in COLLECTIONS:
        return jsonify({"error": "Entity tidak ditemukan"}), 404
    key, fields = COLLECTIONS[entity]
    item = next((x for x in data[entity] if x[key] == item_id), None)
    if not item:
        return jsonify({"error": "Data tidak ditemukan"}), 404
    payload = request.get_json(silent=True) or {}
    for field in fields:
        if field in payload:
            item[field] = payload[field]
    return jsonify(item)

@app.delete("/api/<entity>/<int:item_id>")
def delete_item(entity, item_id):
    if entity not in COLLECTIONS:
        return jsonify({"error": "Entity tidak ditemukan"}), 404
    key, _ = COLLECTIONS[entity]
    item = next((x for x in data[entity] if x[key] == item_id), None)
    if not item:
        return jsonify({"error": "Data tidak ditemukan"}), 404
    data[entity].remove(item)
    return jsonify({"message": "Data berhasil dihapus"})

@app.get("/api/dashboard")
def dashboard():
    total_budget = sum(float(t["total_budget"]) for t in data["trips"])
    total_expenses = sum(float(t["amount"]) for t in data["transactions"])
    category_totals = {}
    for tx in data["transactions"]:
        cat = next((c["category_name"] for c in data["categories"]
                    if c["category_id"] == tx["category_id"]), "Uncategorized")
        category_totals[cat] = category_totals.get(cat, 0) + float(tx["amount"])
    return jsonify({
        "total_budget": total_budget,
        "total_expenses": total_expenses,
        "remaining_budget": total_budget - total_expenses,
        "budget_used_percent": round((total_expenses / total_budget) * 100, 1) if total_budget else 0,
        "category_totals": category_totals,
        "trips_count": len(data["trips"])
    })

@app.post("/api/register")
def register():
    payload = request.get_json(silent=True) or {}
    if not all(payload.get(k) for k in ("full_name", "email", "password")):
        return jsonify({"error": "Nama, email, dan password wajib diisi"}), 400
    if any(u["email"] == payload["email"] for u in data["users"]):
        return jsonify({"error": "Email sudah terdaftar"}), 409
    user = {"user_id": next_id(data["users"], "user_id"),
            "full_name": payload["full_name"], "email": payload["email"],
            "password": payload["password"]}
    data["users"].append(user)
    return jsonify({"message": "Registrasi berhasil", "user": {
        "user_id": user["user_id"], "full_name": user["full_name"], "email": user["email"]
    }}), 201

@app.post("/api/login")
def login():
    payload = request.get_json(silent=True) or {}
    user = next((u for u in data["users"]
                 if u["email"] == payload.get("email") and u["password"] == payload.get("password")), None)
    if not user:
        return jsonify({"error": "Email atau password salah"}), 401
    return jsonify({"message": "Login berhasil", "user": {
        "user_id": user["user_id"], "full_name": user["full_name"], "email": user["email"]
    }})

if __name__ == "__main__":
    # Untuk pengembangan. Pada deployment publik gunakan server WSGI (mis. Gunicorn).
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    app.run(host=host, port=port, debug=debug)
