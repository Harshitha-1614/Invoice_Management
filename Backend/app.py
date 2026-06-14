# app.py – Flask Backend
# Invoice Management System – Backend + Frontend (Single Deployment)
# Serves the frontend (HTML/CSS/JS) and provides API routes for
# payment prediction and business insight generation.

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import joblib
import numpy as np
import json
import os
import anthropic
from datetime import datetime

# ── Paths ──
BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, '..', 'Frontend')

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path='')
CORS(app)

# ── Load ML model ──
MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'ML', 'model', 'payment_model.pkl')
ENCODER_PATH = os.path.join(os.path.dirname(__file__), '..', 'ML', 'model', 'label_encoders.pkl')

try:
    model    = joblib.load(MODEL_PATH)
    encoders = joblib.load(ENCODER_PATH)
    print("Model loaded successfully.")
except Exception as e:
    model    = None
    encoders = None
    print(f"Model not found, using fallback: {e}")


# ════════════════════════════
#  FRONTEND PAGES
# ════════════════════════════
@app.route('/')
def serve_index():
    return send_from_directory(FRONTEND_DIR, 'index.html')

@app.route('/dashboard.html')
def serve_dashboard():
    return send_from_directory(FRONTEND_DIR, 'dashboard.html')

# NOTE: css/, js/ files are served automatically because
# static_folder points to the Frontend directory.


# ── In-memory DB (replace with MySQL/MongoDB in production) ──
invoices  = []
inv_counter = 1

def next_inv_no():
    global inv_counter
    no = f"INV-{str(inv_counter).zfill(3)}"
    inv_counter += 1
    return no


# ════════════════════════════
#  AUTH
# ════════════════════════════
USERS = {
    "admin": {"password": "admin123", "role": "Admin"},
    "user":  {"password": "user123",  "role": "Business User"}
}

@app.route('/api/login', methods=['POST'])
def login():
    data     = request.json
    username = data.get('username', '')
    password = data.get('password', '')
    if username in USERS and USERS[username]['password'] == password:
        return jsonify({"success": True, "role": USERS[username]['role'], "username": username})
    return jsonify({"success": False, "message": "Invalid credentials"}), 401


# ════════════════════════════
#  INVOICES CRUD
# ════════════════════════════
@app.route('/api/invoices', methods=['GET'])
def get_invoices():
    return jsonify(invoices)

@app.route('/api/invoices/<inv_id>', methods=['GET'])
def get_invoice(inv_id):
    inv = next((i for i in invoices if i['id'] == inv_id), None)
    if not inv:
        return jsonify({"error": "Not found"}), 404
    return jsonify(inv)

@app.route('/api/invoices', methods=['POST'])
def create_invoice():
    data = request.json
    data['id']     = next_inv_no()
    data['status'] = 'Pending'
    data['created_at'] = datetime.now().isoformat()
    invoices.append(data)
    return jsonify({"success": True, "invoice": data}), 201

@app.route('/api/invoices/<inv_id>', methods=['PUT'])
def update_invoice(inv_id):
    inv = next((i for i in invoices if i['id'] == inv_id), None)
    if not inv:
        return jsonify({"error": "Not found"}), 404
    inv.update(request.json)
    return jsonify({"success": True, "invoice": inv})

@app.route('/api/invoices/<inv_id>/status', methods=['PATCH'])
def update_status(inv_id):
    inv = next((i for i in invoices if i['id'] == inv_id), None)
    if not inv:
        return jsonify({"error": "Not found"}), 404
    inv['status'] = request.json.get('status', inv['status'])
    return jsonify({"success": True})

@app.route('/api/invoices/<inv_id>', methods=['DELETE'])
def delete_invoice(inv_id):
    global invoices
    invoices = [i for i in invoices if i['id'] != inv_id]
    return jsonify({"success": True})


# ════════════════════════════
#  PAYMENT PREDICTION (ML)
# ════════════════════════════
def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def rule_based_predict(inv_data):
    """Fallback prediction if model file not present."""
    amount      = float(inv_data.get('total', 0))
    delays      = int(inv_data.get('delays', 0))
    cust_type   = inv_data.get('custType', 'regular')
    pay_hist    = inv_data.get('payHist', 'average')
    due_str     = inv_data.get('due', '')

    try:
        due_date  = datetime.strptime(due_str, '%Y-%m-%d')
        days_left = (due_date - datetime.now()).days
    except:
        days_left = 15

    score = 0.5
    if pay_hist == 'good':    score += 0.20
    elif pay_hist == 'poor':  score -= 0.25
    if cust_type == 'premium': score += 0.10
    elif cust_type == 'new':   score -= 0.10
    score -= delays * 0.05
    score += min(days_left / 30, 0.1)
    score  = max(0.05, min(score, 0.99))

    if score >= 0.65:  label = "Paid on time"
    elif score >= 0.40: label = "Delayed payment"
    else:               label = "Likely unpaid"

    return {"prediction": label, "probability": round(score * 100, 1), "score": round(score, 3)}

@app.route('/api/predict', methods=['POST'])
def predict():
    inv_data = request.json

    if model is not None:
        try:
            amount    = float(inv_data.get('total', 0))
            delays    = int(inv_data.get('delays', 0))
            cust_type = inv_data.get('custType', 'regular')
            pay_hist  = inv_data.get('payHist', 'average')
            due_str   = inv_data.get('due', '')

            due_date  = datetime.strptime(due_str, '%Y-%m-%d')
            days_left = (due_date - datetime.now()).days

            ct_enc = encoders['custType'].transform([cust_type])[0]
            ph_enc = encoders['payHist'].transform([pay_hist])[0]

            features = np.array([[amount, delays, ct_enc, ph_enc, days_left]])
            proba    = model.predict_proba(features)[0]
            pred_idx = model.predict(features)[0]
            labels   = ['Likely unpaid', 'Delayed payment', 'Paid on time']

            return jsonify({
                "prediction":  labels[pred_idx],
                "probability": round(float(max(proba)) * 100, 1),
                "score":       round(float(proba[2]), 3)
            })
        except Exception as e:
            print(f"Model prediction error: {e}")

    return jsonify(rule_based_predict(inv_data))


# ════════════════════════════
#  INSIGHT GENERATION (LLM)
# ════════════════════════════
@app.route('/api/insight', methods=['POST'])
def generate_insight():
    inv_data = request.json
    pred     = rule_based_predict(inv_data)

    prompt = f"""You are a helpful business assistant. Based on the invoice information below, 
write a clear 3-4 sentence business summary for the owner.
Use plain, friendly language. No technical terms.

Customer: {inv_data.get('custName', 'Unknown')} ({inv_data.get('custType', 'regular')} customer)
Amount: Rs. {inv_data.get('total', 0):,.0f}
Due Date: {inv_data.get('due', 'N/A')}
Payment History: {inv_data.get('payHist', 'average')}
Past Delays: {inv_data.get('delays', 0)} times
Status: {inv_data.get('status', 'Pending')}
Risk: {pred['prediction']} ({pred['probability']}% probability)

Write 3-4 sentences only. Be natural and direct."""

    try:
        client   = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY", ""))
        response = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=300,
            messages=[{"role": "user", "content": prompt}]
        )
        insight = response.content[0].text.strip()
    except Exception as e:
        print(f"LLM error: {e}")
        insight = _fallback_insight(inv_data, pred)

    return jsonify({"insight": insight, "prediction": pred})

def _fallback_insight(inv, pred):
    hist_map = {
        "good":    "a strong track record of paying on time",
        "average": "an average payment history",
        "poor":    "a history of frequent delays"
    }
    hist = hist_map.get(inv.get('payHist', 'average'), 'an average history')
    action = ""
    if "unpaid" in pred["prediction"].lower():
        action = " It is recommended to contact the customer immediately."
    elif "delayed" in pred["prediction"].lower():
        action = " A follow-up reminder is suggested before the due date."
    return (f"{inv.get('custName', 'This customer')} is a {inv.get('custType', 'regular')} "
            f"customer with {hist}. The invoice of Rs. {inv.get('total', 0):,.0f} is due on "
            f"{inv.get('due', 'N/A')} and is currently {inv.get('status', 'Pending').lower()}. "
            f"Based on past patterns, the expected outcome is: {pred['prediction']}.{action}")


# ════════════════════════════
#  DASHBOARD STATS
# ════════════════════════════
@app.route('/api/stats', methods=['GET'])
def get_stats():
    paid    = [i for i in invoices if i['status'] == 'Paid']
    pending = [i for i in invoices if i['status'] == 'Pending']
    overdue = [i for i in invoices if i['status'] == 'Overdue']
    revenue = sum(float(i.get('total', 0)) for i in paid)
    return jsonify({
        "total":   len(invoices),
        "paid":    len(paid),
        "pending": len(pending),
        "overdue": len(overdue),
        "revenue": revenue
    })


if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    debug_mode = os.environ.get("FLASK_DEBUG", "false").lower() == "true"

    if debug_mode:
        import webbrowser, threading

        def open_browser():
            webbrowser.open(f"http://127.0.0.1:{port}/")

        threading.Timer(1.5, open_browser).start()

    app.run(debug=debug_mode, host="0.0.0.0", port=port)
