// insight.js
// Calls Claude API to generate business insight for an invoice.
// Falls back to a rule-based summary if API is unavailable.

async function getInsight(inv) {
  const risk = predictRisk(inv);

  const prompt = `You are a helpful business assistant. Based on the invoice data below, write a clear 3-4 sentence business insight for the business owner. 
Use plain, friendly language. Do not use technical jargon. Focus on payment likelihood and suggest one practical action if needed.

Customer: ${inv.custName} (${inv.custType} customer)
Invoice Amount: Rs. ${inv.total.toLocaleString('en-IN')}
Due Date: ${inv.due}
Payment History: ${inv.payHist}
Past Delays: ${inv.delays} times
Current Status: ${inv.status}
Risk Level: ${risk.label} (${risk.prob}% chance of on-time payment)

Write 3-4 sentences only. Be natural and direct.`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    if (data.content && data.content[0] && data.content[0].text) {
      return data.content[0].text.trim();
    }
    throw new Error('No content');
  } catch (_) {
    return _localInsight(inv, risk);
  }
}

function _localInsight(inv, risk) {
  const histMap = {
    good:    'a strong track record of paying on time',
    average: 'an average payment history with some delays',
    poor:    'a history of frequent payment delays'
  };
  const histText = histMap[inv.payHist] || 'an average payment history';

  let action = '';
  if (risk.label === 'High')   action = ' It is strongly recommended to contact the customer and request immediate payment.';
  else if (risk.label === 'Medium') action = ' Sending a polite reminder a few days before the due date would be a good idea.';

  return `${inv.custName} is a ${inv.custType} customer with ${histText}. ` +
         `The current invoice of Rs. ${inv.total.toLocaleString('en-IN')} is due on ${inv.due} and is currently marked as ${inv.status}. ` +
         `Based on past patterns, the payment risk is rated as ${risk.label.toLowerCase()}.` +
         action;
}
