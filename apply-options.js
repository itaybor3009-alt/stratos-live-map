// Answer choices for the "Add your company" form — copied exactly from the
// Airtable single-select options so every answer saves as an existing option.
// Shared by the browser form (window.APPLY_OPTIONS) and api/apply.js (require).
(function (root) {
  var industryGroups = [
    { label: "Technology sectors", options: [
      "Autonomy, Robotics & Drones",
      "Sensing, Vision & C4I 22",
      "Cyber",
      "War-Fighter Gear & Solutions",
      "Satellites & Space",
      "Data Analysis & Intelligence",
      "Wireless & Electronic Warfare",
      "Maritime",
      "Directed Energy",
      "Quantum",
      "infrastructure",
    ]},
    { label: "Investors, primes & ecosystem", options: [
      "Israeli Investors",
      "Foreign Investors",
      "Traditional & Established Israeli Defense",
      "Israeli Primes",
      "Foreign Primes & Corporates",
      "Programs, Accelerators & Ecosystem Support",
      "Government & Military",
      "Israeli Neoprimes",
      "Neoprimes",
    ]},
  ];

  // Funding Stage holds three kinds of answer; each record uses one kind.
  var fundingGroups = [
    { label: "Startup / private", options: [
      "Pre-Seed", "Seed", "Series A", "Series B", "Series C", "Series D+",
      "Private", "Acquired", "Unknown",
    ],
      // what the form offers: funding rounds only
      pick: ["Pre-Seed", "Seed", "Series A", "Series B", "Series C", "Series D+"] },
    { label: "Publicly listed", options: [
      "Public/Listed", "Listed",
      "Euronext", "NYSE", "Nasdaq", "ASX", "Frankfurt", "Milan", "TASE", "KRX", "LSE", "SGX",
    ],
      // what the form offers: exchanges only ("Public/Listed" is never used; "Listed" = other exchange)
      pick: ["TASE", "Nasdaq", "NYSE"] },
    { label: "Investor / fund", options: [
      "Investor / Fund", "AUM undisclosed",
      "~$35M AUM", "~$50M AUM", "~$59M AUM", "~$60M AUM", "~$70M AUM",
      "~$150M AUM", "~$186M AUM", "~$250M AUM", "~$300M AUM", "~$355M AUM", "~$380M AUM",
      "~$400M AUM", "~$450M AUM", "~$500M AUM", "~$630M AUM", "~$650M AUM", "~$780M AUM",
      "~$800M AUM", "~$1B AUM", "~$1.3B AUM", "~$1.5B AUM", "~$2B AUM", "~$2.2B AUM",
      "~$2.8B AUM", "~$3B AUM", "~$3.5B AUM", "~$3.6B AUM", "~$4B AUM", "~$6B AUM",
      "~$7B AUM", "~$17B AUM", "~$24.5B AUM", "~$30B AUM", "~$35B AUM", "~$40B AUM",
      "~$43B AUM", "~$90B AUM",
    ]},
  ];

  var flat = function (groups) { return groups.reduce(function (a, g) { return a.concat(g.options); }, []); };

  var OPTIONS = {
    industryGroups: industryGroups,
    fundingGroups: fundingGroups,
    industry: flat(industryGroups),
    fundingStage: flat(fundingGroups),
    ownership: ["Private", "Public", "Acquired", "N/A"],   // "N/A" is shown as "Other"
    companyType: ["Startup", "Enterprise", "N/A"],
    // Ownership answers that need a ticker / acquirer note
    needsOwnershipNote: ["Public", "Acquired"],
    // Industries that are investors (their funding stage is a fund size)
    investorIndustries: ["Israeli Investors", "Foreign Investors"],
    // Government units, programs and other N/A-owned non-investors have no funding stage
    // (every such record in Companies is "Unknown"), so the form fills it in for them.
    isInvestor: function (d) { return ["Israeli Investors", "Foreign Investors"].indexOf(d.industry) > -1; },
    fundingNotNeeded: function (d) {
      return d.ownership === "N/A" && ["Israeli Investors", "Foreign Investors"].indexOf(d.industry) < 0;
    },
    // Display-only fixes for Airtable option names (the saved value is unchanged)
    labels: { "Sensing, Vision & C4I 22": "Sensing, Vision & C4I", "infrastructure": "Infrastructure",
      "TASE": "TASE · Tel Aviv", "Nasdaq": "Nasdaq · US", "NYSE": "NYSE · New York", "LSE": "LSE · London",
      "Euronext": "Euronext · Europe", "Frankfurt": "Frankfurt · Germany", "Milan": "Milan · Italy",
      "ASX": "ASX · Australia", "KRX": "KRX · Korea", "SGX": "SGX · Singapore", "Listed": "Other exchange" },
  };

  if (typeof module !== "undefined" && module.exports) module.exports = OPTIONS;
  else root.APPLY_OPTIONS = OPTIONS;
})(this);
