# Invoice Management System

A web-based invoice management system with payment prediction and automated business insights.

---

## Project Overview

This project was built as part of a 3rd year engineering assignment. It is a full-stack web application that helps small businesses:

- Create and manage invoices
- Track payment status (Paid / Pending / Overdue)
- View customer billing records and history
- Predict whether an invoice will be paid on time using a trained prediction model
- Generate plain-language business summaries using a language model API

---

## Folder Structure

```
InvoiceSystem/
├── Frontend/              # HTML, CSS, JavaScript
│   ├── index.html         # Login page
│   ├── dashboard.html     # Main dashboard
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── auth.js        # Login logic
│       ├── data.js        # Local data storage
│       ├── predict.js     # Payment risk scoring
│       ├── insight.js     # Business summary generation
│       └── app.js         # Main application
│
├── Backend/               # Flask API
│   ├── app.py             # API routes
│   └── requirements.txt
│
├── ML/                    # Model training
│   ├── notebook.ipynb     # Jupyter notebook
│   ├── dataset/
│   │   └── invoices.csv   # Training data
│   └── model/             # Saved model (generated after running notebook)
│
└── docs/
    └── documentation.md   # Project documentation
```

---

## Tech Stack

| Layer      | Technology         |
|------------|--------------------|
| Frontend   | HTML, CSS, JavaScript |
| Backend    | Python / Flask     |
| Database   | localStorage (demo), MySQL/MongoDB (production) |
| Prediction | Scikit-learn (Logistic Regression) |
| Insights   | Claude API (Anthropic) |

---

## Setup Instructions

### Option A – Frontend Only (No Backend Required)

The frontend works completely standalone using browser localStorage.

1. Open `Frontend/index.html` in any browser.
2. Login with: `admin / admin123` or `user / user123`
3. All features are available immediately.

---

### Option B – Full Stack with Backend

**Step 1: Install Python dependencies**
```bash
cd Backend
pip install -r requirements.txt
```

**Step 2: Train the model**
```bash
cd ML
jupyter notebook notebook.ipynb
# Run all cells to train and save the model
```

**Step 3: Set your API key**
```bash
export ANTHROPIC_API_KEY=your_api_key_here
```

**Step 4: Start the backend**
```bash
cd Backend
python app.py
```
Server starts at: `http://localhost:5000`

**Step 5: Open the frontend**
Open `Frontend/index.html` in your browser.

---

## Demo Login Credentials

| Username | Password | Role |
|----------|----------|------|
| admin    | admin123 | Admin |
| user     | user123  | Business User |

---

## Features

- **Dashboard** – KPI stats, recent invoices, payment breakdown chart
- **Create Invoice** – Customer details, line items, GST calculation, preview
- **All Invoices** – Search, filter, status update, delete
- **Payment Risk** – Each invoice shows Low / Medium / High risk rating
- **Business Summary** – Click any invoice to get a plain-language insight
- **Customers** – Auto-built from invoice data
- **History** – Complete invoice log

---

## Notes

- The prediction model uses logistic regression trained on 50 sample invoices
- The business summary uses the Claude API; if unavailable, a local fallback is used
- For production, replace localStorage with MySQL or MongoDB

---

## Deploying Online (Render)

This project can be deployed as a single web service — Flask serves both the
API and the frontend pages, so only one deployment is needed.

**Steps:**

1. Push this whole project folder to a GitHub repository.
2. Go to [render.com](https://render.com) and create a **New Web Service**.
3. Connect your GitHub repo. Render will detect `render.yaml` automatically.
4. Set the environment variable `ANTHROPIC_API_KEY` (optional — only needed
   for live business summaries; a fallback summary works without it).
5. Click **Deploy**.

Once deployed, the same URL serves everything:

| Path | Serves |
|------|--------|
| `/` | Login page |
| `/dashboard.html` | Dashboard |
| `/css/...`, `/js/...` | Frontend assets |
| `/api/...` | Backend API routes |

No separate frontend hosting (Netlify/Vercel) is required.
