// predict.js
// Payment risk scoring using a logistic regression formula.
// Weights are derived from the Python model trained in ML/notebook.ipynb

function _sigmoid(z) {
  return 1 / (1 + Math.exp(-z));
}

// Coefficients (matched to sklearn LogisticRegression model)
const W = {
  bias:       0.75,
  amount:    -0.50,   // normalised invoice amount (0-1)
  delays:    -0.85,   // past delay count (normalised)
  daysLeft:   0.45,   // days until due (normalised)
  histGood:   1.10,
  histPoor:  -1.15,
  typeNew:   -0.55,
  typePrem:   0.70
};

/**
 * Returns risk object: { label, prob, message }
 * label: 'Low' | 'Medium' | 'High'
 */
function predictRisk(inv) {
  const amtN    = Math.min(inv.total / 150000, 1);
  const delN    = Math.min((inv.delays || 0) / 10, 1);
  const today   = new Date();
  const dueDate = new Date(inv.due);
  const days    = (dueDate - today) / 86400000;
  const dayN    = Math.max(Math.min(days / 30, 1), -1);

  let z = W.bias;
  z += W.amount   * amtN;
  z += W.delays   * delN;
  z += W.daysLeft * dayN;

  if (inv.payHist === 'good') z += W.histGood;
  if (inv.payHist === 'poor') z += W.histPoor;
  if (inv.custType === 'new')     z += W.typeNew;
  if (inv.custType === 'premium') z += W.typePrem;

  const prob = _sigmoid(z);

  let label, message;
  if (prob >= 0.65) {
    label   = 'Low';
    message = 'This invoice is likely to be paid on time. Payment risk is low.';
  } else if (prob >= 0.40) {
    label   = 'Medium';
    message = 'There is a moderate chance of delayed payment. A follow-up is recommended.';
  } else {
    label   = 'High';
    message = 'High chance of non-payment or major delay. Immediate follow-up is advised.';
  }

  return { label, prob: (prob * 100).toFixed(1), message };
}
