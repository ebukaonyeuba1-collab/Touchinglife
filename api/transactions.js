// api/transactions.js — Providus Bank Live Transaction Feed
// Fetches last 20 incoming transactions from your Providus account

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=60');

  try {
    const CLIENT_ID = process.env.PROVIDUS_CLIENT_ID;
    const CLIENT_SECRET = process.env.PROVIDUS_CLIENT_SECRET;
    const ACCOUNT_NUMBER = process.env.PROVIDUS_ACCOUNT_NUMBER || process.env.ACCOUNT_NUMBER;

    // If no credentials yet, return demo data immediately — no waiting
    if (!CLIENT_ID || !CLIENT_SECRET || !ACCOUNT_NUMBER) {
      return res.status(200).json({
        success: true,
        source: 'demo',
        message: 'Add PROVIDUS_CLIENT_ID, PROVIDUS_CLIENT_SECRET, PROVIDUS_ACCOUNT_NUMBER to Vercel env vars to go live.',
        transactions: getDemoTransactions()
      });
    }

    // ── Providus Bank API with 8s timeout ──
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const tokenRes = await fetch('https://api.providusbank.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, grant_type: 'client_credentials' }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!tokenRes.ok) throw new Error(`Token fetch failed: ${tokenRes.status}`);
      const { access_token } = await tokenRes.json();

      const today = new Date().toISOString().split('T')[0];
      const fromDate = new Date(Date.now() - 30 * 864e5).toISOString().split('T')[0];

      const txRes = await fetch('https://api.providusbank.com/PiPSRestServices/api/v1/transaction/getTransactionHistory', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${access_token}`, 'Content-Type': 'application/json', 'Client-Id': CLIENT_ID },
        body: JSON.stringify({ accountNumber: ACCOUNT_NUMBER, fromDate, toDate: today })
      });

      if (!txRes.ok) throw new Error(`Transaction fetch failed: ${txRes.status}`);
      const txData = await txRes.json();

      const allTx = txData.data || txData.transactions || txData || [];
      const credits = allTx
        .filter(tx => ['CREDIT','CR'].includes((tx.transactionType || tx.type || tx.DR_CR || '').toUpperCase()))
        .sort((a, b) => new Date(b.transactionDate || b.date) - new Date(a.transactionDate || a.date))
        .slice(0, 20)
        .map(formatTransaction);

      return res.status(200).json({ success: true, source: 'live', count: credits.length, transactions: credits });

    } catch (apiErr) {
      clearTimeout(timeout);
      throw apiErr;
    }

  } catch (error) {
    console.error('Providus API error:', error.message);
    // Always return demo data as fallback — UI never shows an error
    return res.status(200).json({
      success: true,
      source: 'demo',
      error: error.message,
      transactions: getDemoTransactions()
    });
  }
};

// Normalize transaction shape from Providus API
function formatTransaction(tx) {
  return {
    id: tx.transactionRef || tx.sessionId || tx.id || `TX-${Date.now()}`,
    amount: parseFloat(tx.amount || tx.transactionAmount || 0),
    narration: tx.narration || tx.description || tx.remark || 'Donation',
    sender: maskName(tx.originatorName || tx.senderName || tx.beneficiaryName || 'Anonymous'),
    date: tx.transactionDate || tx.valueDate || tx.date || new Date().toISOString(),
    reference: tx.transactionRef || tx.sessionId || '—'
  };
}

// Partially mask donor names for privacy e.g. "Ebuka J***"
function maskName(name) {
  if (!name || name === 'Anonymous') return 'Anonymous';
  const parts = name.trim().split(' ');
  return parts.map((p, i) => {
    if (i === 0) return p; // Show first name fully
    return p.charAt(0) + '***'; // Mask rest
  }).join(' ');
}

// Demo transactions shown before real API is connected
function getDemoTransactions() {
  const names = ['Chukwuemeka E.', 'Fatima A.', 'Anonymous', 'Daniel O.', 'Ngozi B.', 'Emeka C.', 'Aisha M.', 'Tunde F.', 'Anonymous', 'Blessing N.'];
  const narrations = ['Donation - Education', 'Support Touching Life', 'Donation', 'Water Borehole Fund', 'Youth Empowerment', 'General Donation', 'School Support', 'Anonymous Donor', 'Monthly Support', 'Community Health'];
  const amounts = [5000, 10000, 25000, 50000, 2000, 100000, 15000, 7500, 20000, 3000];

  return Array.from({ length: 20 }, (_, i) => ({
    id: `TL-DEMO-${1000 + i}`,
    amount: amounts[i % amounts.length],
    narration: narrations[i % narrations.length],
    sender: names[i % names.length],
    date: new Date(Date.now() - i * 6 * 60 * 60 * 1000).toISOString(),
    reference: `DEMO${Math.random().toString(36).substr(2, 9).toUpperCase()}`
  }));
}
