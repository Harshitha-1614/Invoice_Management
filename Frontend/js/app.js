// app.js – main logic

/* ── Auth guard ── */
const currentUser = JSON.parse(sessionStorage.getItem('ifUser') || 'null');
if (!currentUser) window.location.href = 'index.html';

document.getElementById('sUser').textContent   = `${currentUser.role} · ${currentUser.username}`;
document.getElementById('topRole').textContent = currentUser.role;
document.getElementById('logoutBtn').addEventListener('click', () => {
  sessionStorage.clear();
  window.location.href = 'index.html';
});

document.getElementById('todayDate').textContent = new Date().toLocaleDateString('en-IN', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
});

/* ════════════════════
   NAVIGATION
════════════════════ */
const pageMap = {
  dashboard: 'Dashboard',
  create:    'New Invoice',
  invoices:  'All Invoices',
  customers: 'Customers',
  history:   'Invoice History'
};

function goTo(page) {
  document.querySelectorAll('.page').forEach(p   => p.classList.remove('active'));
  document.querySelectorAll('.s-link').forEach(l => l.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`.s-link[data-page="${page}"]`).classList.add('active');
  document.getElementById('pageTitle').textContent = pageMap[page];
  document.getElementById('sidebar').classList.remove('open');

  if (page === 'dashboard') renderDashboard();
  if (page === 'invoices')  renderAllInvoices();
  if (page === 'customers') renderCustomers();
  if (page === 'history')   renderHistory();
  if (page === 'create')    initCreateForm();
}

document.querySelectorAll('.s-link').forEach(l =>
  l.addEventListener('click', e => { e.preventDefault(); goTo(l.dataset.page); })
);

document.getElementById('hamBtn').addEventListener('click', () =>
  document.getElementById('sidebar').classList.toggle('open')
);

/* ════════════════════
   DASHBOARD
════════════════════ */
function renderDashboard() {
  const all     = getInvoices();
  const paid    = all.filter(i => i.status === 'Paid');
  const pending = all.filter(i => i.status === 'Pending');
  const overdue = all.filter(i => i.status === 'Overdue');
  const revenue = paid.reduce((s, i) => s + i.total, 0);

  document.getElementById('kTotal').textContent   = all.length;
  document.getElementById('kPaid').textContent    = paid.length;
  document.getElementById('kPending').textContent = pending.length;
  document.getElementById('kOverdue').textContent = overdue.length;
  document.getElementById('kRevenue').textContent = '₹' + revenue.toLocaleString('en-IN');

  /* recent 5 */
  const tbody = document.getElementById('recentBody');
  const recent = all.slice(0, 5);
  tbody.innerHTML = recent.length
    ? recent.map(inv => `<tr>
        <td><strong>${inv.id}</strong></td>
        <td>${inv.custName}</td>
        <td>₹${inv.total.toLocaleString('en-IN')}</td>
        <td>${inv.due}</td>
        <td>${statusBadge(inv.status)}</td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="empty-row">No invoices yet.</td></tr>';

  drawPie(paid.length, pending.length, overdue.length);
}

function drawPie(paid, pending, overdue) {
  const canvas = document.getElementById('pieCanvas');
  if (!canvas) return;
  const ctx   = canvas.getContext('2d');
  const total = paid + pending + overdue;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!total) {
    ctx.fillStyle = '#9da3b8'; ctx.font = '13px Inter'; ctx.fillText('No data yet', 70, 115); return;
  }

  const slices = [
    { val: paid,    color: '#10b981', label: 'Paid'    },
    { val: pending, color: '#f59e0b', label: 'Pending' },
    { val: overdue, color: '#ef4444', label: 'Overdue' }
  ];

  const cx = 100, cy = 110, r = 78;
  let angle = -Math.PI / 2;
  slices.forEach(s => {
    const sweep = (s.val / total) * 2 * Math.PI;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle + sweep);
    ctx.closePath(); ctx.fillStyle = s.color; ctx.fill();
    angle += sweep;
  });

  /* donut hole */
  ctx.beginPath(); ctx.arc(cx, cy, 45, 0, 2 * Math.PI);
  ctx.fillStyle = '#fff'; ctx.fill();
  ctx.fillStyle = '#1c1e2b'; ctx.font = 'bold 18px Inter'; ctx.textAlign = 'center';
  ctx.fillText(total, cx, cy + 5);
  ctx.fillStyle = '#6b7280'; ctx.font = '11px Inter';
  ctx.fillText('invoices', cx, cy + 19);

  /* legend */
  let ly = 24;
  ctx.textAlign = 'left';
  slices.forEach(s => {
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(210, ly, 5, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = '#1c1e2b'; ctx.font = '12px Inter';
    ctx.fillText(`${s.label}: ${s.val}`, 220, ly + 4);
    ly += 26;
  });
}

/* ════════════════════
   CREATE INVOICE
════════════════════ */
let rowIdx = 0;

function initCreateForm() {
  document.getElementById('fInvNo').value = nextInvNo();
  document.getElementById('fDate').value  = new Date().toISOString().split('T')[0];
  document.getElementById('fDue').value   = '';
  document.getElementById('fCustName').value = '';
  document.getElementById('fEmail').value    = '';
  document.getElementById('fPhone').value    = '';
  document.getElementById('fNotes').value    = '';
  document.getElementById('fDelays').value   = '0';
  document.getElementById('fCustType').value  = 'regular';
  document.getElementById('fPayHist').value   = 'good';
  rowIdx = 0;
  document.getElementById('itemsBody').innerHTML = '';
  addRow();
  calcTotals();
}

function addRow() {
  rowIdx++;
  const tr = document.createElement('tr');
  tr.id = 'r' + rowIdx;
  tr.innerHTML = `
    <td><input type="text"   class="idesc" placeholder="Description of service or product"  oninput="calcTotals()"/></td>
    <td><input type="number" class="iqty"  value="1" min="1"    style="width:64px"  oninput="calcTotals()"/></td>
    <td><input type="number" class="irate" value=""  min="0" step="0.01" style="width:100px" placeholder="0.00" oninput="calcTotals()"/></td>
    <td class="iamt">₹ 0.00</td>
    <td><button type="button" class="btn-icon" onclick="removeRow(${rowIdx})">✕</button></td>`;
  document.getElementById('itemsBody').appendChild(tr);
}

function removeRow(n) {
  const el = document.getElementById('r' + n);
  if (el) { el.remove(); calcTotals(); }
}

function calcTotals() {
  let sub = 0;
  document.querySelectorAll('#itemsBody tr').forEach(tr => {
    const qty  = parseFloat(tr.querySelector('.iqty')?.value)  || 0;
    const rate = parseFloat(tr.querySelector('.irate')?.value) || 0;
    const amt  = qty * rate;
    sub += amt;
    const cell = tr.querySelector('.iamt');
    if (cell) cell.textContent = '₹ ' + amt.toFixed(2);
  });
  const gst   = sub * 0.18;
  const total = sub + gst;
  document.getElementById('tSub').textContent   = '₹ ' + sub.toFixed(2);
  document.getElementById('tGst').textContent   = '₹ ' + gst.toFixed(2);
  document.getElementById('tTotal').textContent = '₹ ' + total.toFixed(2);
}

document.getElementById('addRowBtn').addEventListener('click', addRow);

document.getElementById('invForm').addEventListener('submit', function (e) {
  e.preventDefault();

  const items = [];
  document.querySelectorAll('#itemsBody tr').forEach(tr => {
    const desc = tr.querySelector('.idesc')?.value.trim();
    const qty  = parseFloat(tr.querySelector('.iqty')?.value)  || 0;
    const rate = parseFloat(tr.querySelector('.irate')?.value) || 0;
    if (desc && rate > 0) items.push({ desc, qty, rate });
  });

  if (!items.length) { alert('Please add at least one item with a rate.'); return; }

  const sub   = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const gst   = sub * 0.18;
  const total = sub + gst;

  const inv = {
    id:       document.getElementById('fInvNo').value,
    date:     document.getElementById('fDate').value,
    due:      document.getElementById('fDue').value,
    custName: document.getElementById('fCustName').value.trim(),
    email:    document.getElementById('fEmail').value.trim(),
    phone:    document.getElementById('fPhone').value.trim(),
    custType: document.getElementById('fCustType').value,
    payHist:  document.getElementById('fPayHist').value,
    delays:   parseInt(document.getElementById('fDelays').value) || 0,
    items, sub, gst, total,
    status:   'Pending',
    notes:    document.getElementById('fNotes').value.trim()
  };

  saveInvoice(inv);
  alert(`Invoice ${inv.id} saved successfully!`);
  goTo('invoices');
});

/* ════════════════════
   PREVIEW
════════════════════ */
document.getElementById('previewBtn').addEventListener('click', () => {
  const items = [];
  document.querySelectorAll('#itemsBody tr').forEach(tr => {
    const desc = tr.querySelector('.idesc')?.value.trim();
    const qty  = parseFloat(tr.querySelector('.iqty')?.value)  || 0;
    const rate = parseFloat(tr.querySelector('.irate')?.value) || 0;
    if (desc) items.push({ desc, qty, rate });
  });

  const sub   = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const gst   = sub * 0.18;
  const total = sub + gst;
  const cName = document.getElementById('fCustName').value || '—';
  const cEmail= document.getElementById('fEmail').value || '';
  const invNo = document.getElementById('fInvNo').value;
  const date  = document.getElementById('fDate').value;
  const due   = document.getElementById('fDue').value;
  const notes = document.getElementById('fNotes').value;

  document.getElementById('previewContent').innerHTML = `
    <div class="inv-print-header">
      <div>
        <div class="brand">InvoiceFlow</div>
        <div style="font-size:12px;color:#6b7280;margin-top:3px">Your Business Name</div>
      </div>
      <div class="inv-num">
        ${invNo}
        <small>Date: ${date} &nbsp;|&nbsp; Due: ${due}</small>
      </div>
    </div>
    <div class="inv-to">
      <div class="lbl">Bill To</div>
      <div class="val">${cName}</div>
      <div class="sub">${cEmail}</div>
    </div>
    <table class="tbl" style="margin-bottom:14px">
      <thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>
        ${items.map(i => `<tr>
          <td>${i.desc}</td><td>${i.qty}</td>
          <td>₹${i.rate.toFixed(2)}</td>
          <td>₹${(i.qty * i.rate).toFixed(2)}</td>
        </tr>`).join('')}
      </tbody>
    </table>
    <div style="display:flex;justify-content:flex-end">
      <div class="totals-table">
        <div class="tot-row"><span>Subtotal</span><span>₹${sub.toFixed(2)}</span></div>
        <div class="tot-row"><span>GST 18%</span><span>₹${gst.toFixed(2)}</span></div>
        <div class="tot-row tot-final"><span>Grand Total</span><span>₹${total.toFixed(2)}</span></div>
      </div>
    </div>
    ${notes ? `<p style="margin-top:16px;font-size:12px;color:#6b7280">${notes}</p>` : ''}
  `;

  document.getElementById('previewOverlay').classList.add('open');
});

document.getElementById('previewClose').addEventListener('click', () =>
  document.getElementById('previewOverlay').classList.remove('open')
);
document.getElementById('previewOverlay').addEventListener('click', function (e) {
  if (e.target === this) this.classList.remove('open');
});

/* ════════════════════
   ALL INVOICES
════════════════════ */
function renderAllInvoices() {
  let data = getInvoices();
  const q = document.getElementById('searchInput').value.toLowerCase();
  const s = document.getElementById('statusFilter').value;
  if (q) data = data.filter(i => i.custName.toLowerCase().includes(q) || i.id.toLowerCase().includes(q));
  if (s) data = data.filter(i => i.status === s);

  const tbody = document.getElementById('allBody');
  tbody.innerHTML = data.length
    ? data.map(inv => {
        const risk = predictRisk(inv);
        return `<tr>
          <td><strong>${inv.id}</strong></td>
          <td>${inv.custName}</td>
          <td>${inv.date}</td>
          <td>${inv.due}</td>
          <td>₹${inv.total.toLocaleString('en-IN')}</td>
          <td>${statusBadge(inv.status)}</td>
          <td><span class="badge b-${risk.label.toLowerCase()}">${risk.label} Risk</span></td>
          <td>
            <button class="btn-icon" title="View Details"  onclick="openDetail('${inv.id}')">🔍</button>
            <button class="btn-icon" title="Mark as Paid"  onclick="setStatus('${inv.id}','Paid')">✅</button>
            <button class="btn-icon" title="Mark Overdue"  onclick="setStatus('${inv.id}','Overdue')">⚠️</button>
            <button class="btn-icon" title="Delete"        onclick="delInv('${inv.id}')">🗑️</button>
          </td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="8" class="empty-row">No invoices match your search.</td></tr>';
}

document.getElementById('searchInput').addEventListener('input', renderAllInvoices);
document.getElementById('statusFilter').addEventListener('change', renderAllInvoices);

function setStatus(id, status) {
  updateStatus(id, status);
  renderAllInvoices();
}

function delInv(id) {
  if (confirm('Delete invoice ' + id + '?')) {
    deleteInvoice(id);
    renderAllInvoices();
  }
}

/* ════════════════════
   DETAIL MODAL
════════════════════ */
async function openDetail(id) {
  const inv  = getInvoiceById(id);
  if (!inv) return;
  const risk = predictRisk(inv);

  document.getElementById('detailContent').innerHTML = `
    <h3 style="font-size:16px;font-weight:700;margin-bottom:18px">Invoice ${inv.id}</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 20px;font-size:13px;margin-bottom:16px">
      <div><div style="font-size:11px;color:#6b7280;margin-bottom:3px;font-weight:600;text-transform:uppercase">Customer</div>${inv.custName}</div>
      <div><div style="font-size:11px;color:#6b7280;margin-bottom:3px;font-weight:600;text-transform:uppercase">Amount</div>₹${inv.total.toLocaleString('en-IN')}</div>
      <div><div style="font-size:11px;color:#6b7280;margin-bottom:3px;font-weight:600;text-transform:uppercase">Invoice Date</div>${inv.date}</div>
      <div><div style="font-size:11px;color:#6b7280;margin-bottom:3px;font-weight:600;text-transform:uppercase">Due Date</div>${inv.due}</div>
      <div><div style="font-size:11px;color:#6b7280;margin-bottom:3px;font-weight:600;text-transform:uppercase">Status</div>${statusBadge(inv.status)}</div>
      <div><div style="font-size:11px;color:#6b7280;margin-bottom:3px;font-weight:600;text-transform:uppercase">Customer Type</div><span class="badge b-type">${inv.custType}</span></div>
    </div>

    <div style="background:#f4f5f9;border-radius:8px;padding:14px;font-size:13px;margin-bottom:4px">
      <div style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;margin-bottom:8px">Payment Risk Assessment</div>
      <span class="badge b-${risk.label.toLowerCase()}">${risk.label} Risk</span>
      <span style="margin-left:10px;color:#6b7280">${risk.prob}% on-time probability</span>
      <p style="margin-top:8px;line-height:1.6">${risk.message}</p>
    </div>

    <div class="insight-box">
      <h4>📊 Business Summary</h4>
      <p id="insightPara" class="loading-text">Generating summary…</p>
    </div>
  `;

  document.getElementById('detailOverlay').classList.add('open');

  const text = await getInsight(inv);
  const para = document.getElementById('insightPara');
  if (para) { para.textContent = text; para.classList.remove('loading-text'); }
}

document.getElementById('detailClose').addEventListener('click', () =>
  document.getElementById('detailOverlay').classList.remove('open')
);
document.getElementById('detailOverlay').addEventListener('click', function (e) {
  if (e.target === this) this.classList.remove('open');
});

/* ════════════════════
   CUSTOMERS
════════════════════ */
function renderCustomers() {
  const custs = getCustomers();
  const tbody = document.getElementById('custBody');
  tbody.innerHTML = custs.length
    ? custs.map(c => `<tr>
        <td><strong>${c.name}</strong></td>
        <td>${c.email || '—'}</td>
        <td>${c.phone || '—'}</td>
        <td><span class="badge b-type">${c.type}</span></td>
        <td>${c.total}</td>
        <td><span style="color:#10b981;font-weight:600">${c.paid}</span></td>
        <td><span style="color:#f59e0b;font-weight:600">${c.pending + c.overdue}</span></td>
      </tr>`).join('')
    : '<tr><td colspan="7" class="empty-row">No customers found.</td></tr>';
}

/* ════════════════════
   HISTORY
════════════════════ */
function renderHistory() {
  const all   = getInvoices();
  const tbody = document.getElementById('histBody');
  tbody.innerHTML = all.length
    ? all.map(inv => {
        const risk = predictRisk(inv);
        return `<tr>
          <td><strong>${inv.id}</strong></td>
          <td>${inv.custName}</td>
          <td>₹${inv.total.toLocaleString('en-IN')}</td>
          <td>${inv.date}</td>
          <td>${statusBadge(inv.status)}</td>
          <td><span class="badge b-${risk.label.toLowerCase()}">${risk.label}</span></td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="6" class="empty-row">No history available.</td></tr>';
}

/* ════════════════════
   HELPERS
════════════════════ */
function statusBadge(s) {
  const map = { Paid: 'b-paid', Pending: 'b-pending', Overdue: 'b-overdue' };
  return `<span class="badge ${map[s] || 'b-pending'}">${s}</span>`;
}

/* ── Boot ── */
renderDashboard();
