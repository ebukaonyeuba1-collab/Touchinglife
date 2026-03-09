// api/funds.js — Live Fund Tracker API
// Update these numbers manually or connect to a database later

const fundData = {
  totalRaised: 85000000,        // ₦85,000,000
  totalDeployed: 38200000,      // ₦38,200,000
  availableBalance: 46800000,   // ₦46,800,000
  goalAmount: 150000000,        // ₦150,000,000 (2025 target)
  lastUpdated: "2025-03-09",
  donorCount: 1247,
  projectCount: 18,
  livesTouched: 12500,

  breakdown: [
    { category: "Education & School Programs",   amount: 14516000, percentage: 38 },
    { category: "Clean Water & Sanitation",       amount: 9168000,  percentage: 24 },
    { category: "Youth Empowerment & Skills",     amount: 6876000,  percentage: 18 },
    { category: "Health & Food Security",         amount: 4584000,  percentage: 12 },
    { category: "Admin & Operations",             amount: 3056000,  percentage: 8  }
  ],

  recentDonations: [
    { name: "Anonymous",        amount: 50000,  date: "2025-03-08" },
    { name: "Chukwuemeka E.",   amount: 25000,  date: "2025-03-07" },
    { name: "Fatima A.",        amount: 10000,  date: "2025-03-07" },
    { name: "Anonymous",        amount: 100000, date: "2025-03-06" },
    { name: "Daniel O.",        amount: 5000,   date: "2025-03-05" }
  ],

  projects: [
    { name: "School Revitalization",     status: "active",    funded: 75, communities: 14 },
    { name: "Borehole Initiative",       status: "active",    funded: 90, communities: 6  },
    { name: "Youth Skills Hub",          status: "active",    funded: 60, communities: 8  },
    { name: "Community Health Drive",    status: "active",    funded: 45, communities: 5  },
    { name: "Feed The Future",           status: "active",    funded: 55, communities: 4  },
    { name: "She Leads",                 status: "active",    funded: 40, communities: 3  }
  ]
};

module.exports = (req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 's-maxage=300'); // Cache for 5 minutes
  return res.status(200).json({
    success: true,
    data: fundData,
    meta: {
      currency: "NGN",
      symbol: "₦",
      timestamp: new Date().toISOString()
    }
  });
};
