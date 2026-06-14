# Project Documentation
## Invoice Management System

---

### 1. Problem Statement

Small businesses often struggle to track invoices, follow up on payments, and identify which customers are likely to delay. This project solves that by building a system that:

- Organises all invoices in one place
- Automatically flags payment risk for each invoice
- Generates a plain-language summary of each invoice's financial situation

---

### 2. Approach

The project was split into three parts built together:

**Part 1 – Invoice System (Frontend + Backend)**
- HTML/CSS/JS frontend with a sidebar-based dashboard
- Flask REST API for data operations
- localStorage used for quick demo; Flask backend handles persistent storage

**Part 2 – Payment Prediction**
- Collected 50 sample invoices with known outcomes
- Encoded categorical features (customer type, payment history)
- Trained a Logistic Regression classifier using scikit-learn
- Model saved using joblib and loaded by Flask for live predictions
- Frontend mirrors the model logic in JavaScript for offline use

**Part 3 – Business Insights**
- Invoice data is structured into a natural language prompt
- Sent to Claude API (claude-sonnet-4-6 model)
- Response displayed in the invoice detail modal
- Local fallback used if API is unavailable

---

### 3. System Architecture

```
Browser (User)
     |
     ├── Login (auth.js)
     ├── Dashboard / Invoices / Customers (app.js)
     ├── Risk Score (predict.js) ──> Logistic Regression formula
     └── Business Summary (insight.js) ──> Claude API / Fallback
                                              |
                                         Flask Backend (app.py)
                                              |
                                    ├── /api/invoices  (CRUD)
                                    ├── /api/predict   (ML model)
                                    ├── /api/insight   (LLM)
                                    └── /api/stats     (Dashboard)
```

---

### 4. Prediction Model Details

**Algorithm:** Logistic Regression (multi-class)

**Input Features:**
| Feature | Type | Description |
|---------|------|-------------|
| amount | Numeric | Invoice total in rupees |
| past_delays | Numeric | Number of times customer delayed previously |
| customer_type | Categorical | new / regular / premium |
| payment_history | Categorical | good / average / poor |
| days_until_due | Numeric | Days remaining until payment due date |

**Output Classes:**
- 0 → Likely unpaid (high risk)
- 1 → Delayed payment (medium risk)
- 2 → Paid on time (low risk)

**Training Details:**
- Dataset size: 50 records
- Train/Test split: 75% / 25%
- Evaluation: Accuracy, Precision, Recall, F1-score
- Saved with: joblib

---

### 5. Tools Used

| Tool | Purpose |
|------|---------|
| HTML / CSS / JavaScript | Frontend interface |
| Flask | Backend REST API |
| scikit-learn | Logistic Regression model |
| pandas / numpy | Data processing |
| matplotlib / seaborn | Data visualisation |
| joblib | Model saving/loading |
| Anthropic Claude API | Business insight generation |
| Jupyter Notebook | Model training and analysis |

---

### 6. Challenges Faced

- Handling offline/online fallback for the insight API
- Keeping the prediction consistent between Python model and JavaScript frontend
- Making the UI clean without overcomplicating the design

---

### 7. Future Improvements

- Connect to a real database (MySQL or MongoDB)
- Add PDF export for invoices
- Email reminders for overdue payments
- More training data for better prediction accuracy
