// data.js – storage helpers

const STORE = 'invoiceflow_v1';

function getDB() {
  const raw = localStorage.getItem(STORE);
  if (raw) return JSON.parse(raw);

  /* ── seed data ── */
  const db = {
    counter: 6,
    invoices: [
      {
        id: 'INV-001', date: '2025-04-01', due: '2025-04-15',
        custName: 'Rohit Sharma', email: 'rohit@email.com', phone: '9876543210',
        custType: 'premium', payHist: 'good', delays: 0,
        items: [{ desc: 'Website Redesign', qty: 1, rate: 45000 }],
        sub: 45000, gst: 8100, total: 53100,
        status: 'Paid', notes: 'Thank you for your business!'
      },
      {
        id: 'INV-002', date: '2025-04-10', due: '2025-04-25',
        custName: 'Sneha Patil', email: 'sneha@email.com', phone: '9123456789',
        custType: 'regular', payHist: 'average', delays: 1,
        items: [{ desc: 'Logo Design', qty: 1, rate: 8000 }, { desc: 'Visiting Cards', qty: 200, rate: 10 }],
        sub: 10000, gst: 1800, total: 11800,
        status: 'Pending', notes: 'Payment due within 15 days.'
      },
      {
        id: 'INV-003', date: '2025-03-20', due: '2025-04-05',
        custName: 'Aman Gupta', email: 'aman@email.com', phone: '9012345678',
        custType: 'new', payHist: 'poor', delays: 3,
        items: [{ desc: 'SEO Package (3 months)', qty: 3, rate: 6000 }],
        sub: 18000, gst: 3240, total: 21240,
        status: 'Overdue', notes: ''
      },
      {
        id: 'INV-004', date: '2025-04-22', due: '2025-05-10',
        custName: 'Priya Nair', email: 'priya@email.com', phone: '9988776655',
        custType: 'premium', payHist: 'good', delays: 0,
        items: [{ desc: 'Mobile App UI Design', qty: 1, rate: 60000 }],
        sub: 60000, gst: 10800, total: 70800,
        status: 'Paid', notes: ''
      },
      {
        id: 'INV-005', date: '2025-05-01', due: '2025-05-20',
        custName: 'Kiran Reddy', email: 'kiran@email.com', phone: '9090909090',
        custType: 'regular', payHist: 'average', delays: 2,
        items: [{ desc: 'Social Media Marketing', qty: 2, rate: 12000 }],
        sub: 24000, gst: 4320, total: 28320,
        status: 'Pending', notes: 'Includes 2 months of posts.'
      }
    ]
  };
  _save(db);
  return db;
}

function _save(db) {
  localStorage.setItem(STORE, JSON.stringify(db));
}

function getInvoices() {
  return getDB().invoices;
}

function getInvoiceById(id) {
  return getInvoices().find(i => i.id === id);
}

function saveInvoice(inv) {
  const db = getDB();
  const idx = db.invoices.findIndex(i => i.id === inv.id);
  if (idx >= 0) db.invoices[idx] = inv;
  else db.invoices.unshift(inv);
  _save(db);
}

function deleteInvoice(id) {
  const db = getDB();
  db.invoices = db.invoices.filter(i => i.id !== id);
  _save(db);
}

function updateStatus(id, status) {
  const db  = getDB();
  const inv = db.invoices.find(i => i.id === id);
  if (inv) { inv.status = status; _save(db); }
}

function nextInvNo() {
  const db = getDB();
  const no = `INV-${String(db.counter).padStart(3, '0')}`;
  db.counter++;
  _save(db);
  return no;
}

function getCustomers() {
  const map = {};
  getInvoices().forEach(inv => {
    if (!map[inv.custName]) {
      map[inv.custName] = { name: inv.custName, email: inv.email, phone: inv.phone, type: inv.custType, total: 0, paid: 0, pending: 0, overdue: 0 };
    }
    map[inv.custName].total++;
    if      (inv.status === 'Paid')    map[inv.custName].paid++;
    else if (inv.status === 'Overdue') map[inv.custName].overdue++;
    else                                map[inv.custName].pending++;
  });
  return Object.values(map);
}
