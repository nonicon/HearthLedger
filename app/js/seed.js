// HearthLedger seed data — the Alvarez household, June to November 2026.
//
// A family of four in Austin, Texas: Marco (salary), Sofia (freelance
// design work), and two kids, Leo (10) and Mia (7). Monthly income is
// about $5,800. Transactions are generated deterministically from the
// templates below with a seeded random generator, so the same seed
// always builds the same household. One-off events are listed
// explicitly. Nothing here is copied from any real household.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
const LAST_DAY = { '2026-06': 30, '2026-07': 31, '2026-08': 31, '2026-09': 30, '2026-10': 31, '2026-11': 26 };

const CATEGORIES = [
  { id: 'housing', name: 'Housing', kind: 'expense', color: '#1f4d3a' },
  { id: 'groceries', name: 'Groceries', kind: 'expense', color: '#7a9a4d' },
  { id: 'utilities', name: 'Utilities', kind: 'expense', color: '#2f6f8f' },
  { id: 'transport', name: 'Transport', kind: 'expense', color: '#c96f4a' },
  { id: 'dining', name: 'Dining Out', kind: 'expense', color: '#d9a441' },
  { id: 'entertainment', name: 'Entertainment', kind: 'expense', color: '#8a6fb8' },
  { id: 'health', name: 'Health', kind: 'expense', color: '#b3402e' },
  { id: 'clothing', name: 'Clothing', kind: 'expense', color: '#4a7a96' },
  { id: 'education', name: 'Education', kind: 'expense', color: '#3d7a5c' },
  { id: 'home', name: 'Home & Garden', kind: 'expense', color: '#a87b4f' },
  { id: 'personal', name: 'Personal Care', kind: 'expense', color: '#c25e8a' },
  { id: 'salary', name: 'Salary', kind: 'income', color: '#1f4d3a' },
  { id: 'freelance', name: 'Freelance', kind: 'income', color: '#2f6f8f' },
  { id: 'other-income', name: 'Other Income', kind: 'income', color: '#8a8a7a' },
];

// Monthly budget limits (November limits; the same plan runs all six months).
const BUDGETS = {
  housing: 1750, groceries: 520, utilities: 330, transport: 300, dining: 240,
  entertainment: 160, health: 160, clothing: 110, education: 190,
  home: 150, personal: 120,
};

const GOALS = [
  { id: 'goal-emergency', name: 'Emergency fund', target: 6000, saved: 4250, note: 'Six months of essential bills, kept in a high-yield savings account.' },
  { id: 'goal-vacation', name: 'Colorado road trip', target: 2400, saved: 1180, note: 'Summer 2027: two weeks driving to the Rockies with the kids.' },
  { id: 'goal-car', name: 'New car down payment', target: 5000, saved: 2150, note: 'The old sedan is at 148,000 miles. Target: a used hybrid.' },
  { id: 'goal-college', name: "Kids' college fund", target: 10000, saved: 3400, note: 'Monthly automatic transfer of $150, plus birthday money from grandparents.' },
];

const BILLS = [
  { id: 'bill-rent', payee: 'Maple Court Apartments — Rent', category: 'housing', amount: 1650, day: 1, note: 'Due the 1st. Two-bedroom, includes water for the building.' },
  { id: 'bill-gym', payee: 'North Austin Fitness', category: 'health', amount: 52, day: 3, note: 'Family membership, Marco and Sofia.' },
  { id: 'bill-internet', payee: 'Spectrum Internet', category: 'utilities', amount: 79, day: 5, note: '300 Mbps plan, autopay.' },
  { id: 'bill-streaming', payee: 'Streaming bundle', category: 'entertainment', amount: 38, day: 9, note: 'Video + music bundle, shared with the kids’ profiles.' },
  { id: 'bill-electric', payee: 'Austin Energy', category: 'utilities', amount: 0, day: 12, note: 'Varies with the season; summer air conditioning runs high.' },
  { id: 'bill-mobile', payee: 'T-Mobile — Family plan', category: 'utilities', amount: 112, day: 15, note: 'Two lines, unlimited data.' },
  { id: 'bill-water', payee: 'Austin Water', category: 'utilities', amount: 0, day: 18, note: 'Varies with the garden watering schedule.' },
  { id: 'bill-insurance', payee: 'GEICO — Car insurance', category: 'transport', amount: 136, day: 22, note: 'Full coverage on the sedan.' },
];

// Variable spending templates: how many trips a month, where, and how much.
const SPENDING_TEMPLATES = [
  { category: 'groceries', count: 3, merchants: ['H-E-B', "Trader Joe's", 'Whole Foods Market', 'Costco'], min: 95, max: 210 },
  { category: 'dining', count: 2, merchants: ['Chipotle', 'Panera Bread', 'Taco truck on Burnet Rd', 'Kura Sushi', "Domino's"], min: 14, max: 86 },
  { category: 'transport', count: 1, merchants: ['Shell', 'Chevron', 'H-E-B Fuel'], min: 28, max: 58 },
  { category: 'entertainment', count: 1, merchants: ['Alamo Drafthouse', 'Spotify', 'Austin Public Library — late fee', 'Zilker Botanical Garden'], min: 12, max: 64 },
  { category: 'education', count: 1, merchants: ["Leo's piano lessons", "Mia's art class", 'School supplies — Target', 'Khan Academy Kids'], min: 45, max: 110 },
  { category: 'health', count: 1, merchants: ['CVS Pharmacy', 'Walgreens', 'H-E-B Pharmacy'], min: 18, max: 72, months: [0, 2, 4] },
  { category: 'clothing', count: 1, merchants: ['Old Navy', 'Target', 'H&M'], min: 24, max: 96, months: [1, 3, 5] },
  { category: 'home', count: 1, merchants: ['Home Depot', "Lowe's", 'Garden nursery'], min: 22, max: 120, months: [1, 4] },
  { category: 'personal', count: 1, merchants: ['Great Clips', 'Salon on Lamar', 'Barber shop'], min: 28, max: 74, months: [0, 3] },
];

// One-off events, one per month, that make the history feel real.
const ONE_OFFS = [
  { month: '2026-06', day: 14, category: 'education', payee: 'YMCA summer camp deposit', amount: 240 },
  { month: '2026-07', day: 19, category: 'home', payee: 'AC repair — ARS Rescue Rooter', amount: 210 },
  { month: '2026-08', day: 8, category: 'education', payee: 'Back-to-school supplies — Target', amount: 132 },
  { month: '2026-09', day: 11, category: 'health', payee: 'Dental checkup — Bright Smiles', amount: 145 },
  { month: '2026-10', day: 26, category: 'clothing', payee: 'Halloween costumes — Spirit Halloween', amount: 94 },
  { month: '2026-11', day: 16, category: 'dining', payee: "Leo's birthday dinner — Olive Garden", amount: 118 },
  { month: '2026-11', day: 21, category: 'clothing', payee: 'Winter coats — Old Navy', amount: 142 },
];

function round2(n) { return Math.round(n * 100) / 100; }

function buildTransactions() {
  const rnd = mulberry32(20261126);
  const list = [];
  let n = 0;
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const between = (min, max) => round2(min + rnd() * (max - min));
  const push = (date, type, category, payee, amount, billId) => {
    n += 1;
    list.push({ id: 't' + n, date, type, category, payee, amount: round2(amount), billId: billId || null });
  };

  MONTHS.forEach((ym, mi) => {
    const lastDay = LAST_DAY[ym];
    // Income: Marco's salary on the 1st and 15th; Sofia's freelance twice a month.
    push(ym + '-01', 'income', 'salary', 'Marco — Salary (Austin ISD)', 2075);
    push(ym + '-15', 'income', 'salary', 'Marco — Salary (Austin ISD)', 2075);
    push(ym + '-07', 'income', 'freelance', 'Sofia — Logo design, Bright Bakery', between(520, 860));
    push(ym + '-21', 'income', 'freelance', 'Sofia — Website refresh, Hill Country Yoga', between(540, 880));
    if (mi < 5) push(ym + '-28', 'income', 'other-income', 'Cashback + savings interest', between(28, 52));

    // Recurring bills.
    for (const bill of BILLS) {
      if (bill.day > lastDay) continue;
      let amount = bill.amount;
      if (bill.id === 'bill-electric') amount = between(118, 172);
      if (bill.id === 'bill-water') amount = between(58, 71);
      push(ym + '-' + String(bill.day).padStart(2, '0'), 'expense', bill.category, bill.payee, amount, bill.id);
    }

    // Variable spending.
    for (const tpl of SPENDING_TEMPLATES) {
      if (tpl.months && !tpl.months.includes(mi)) continue;
      for (let i = 0; i < tpl.count; i++) {
        const day = 2 + Math.floor(rnd() * (lastDay - 3));
        push(ym + '-' + String(day).padStart(2, '0'), 'expense', tpl.category, pick(tpl.merchants), between(tpl.min, tpl.max));
      }
    }

    // One-offs.
    for (const one of ONE_OFFS) {
      if (one.month === ym) push(ym + '-' + String(one.day).padStart(2, '0'), 'expense', one.category, one.payee, one.amount);
    }
  });

  list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  list.forEach((t, i) => { t.id = 't' + (i + 1); });
  return list;
}

const SEED = {
  household: {
    name: 'Alvarez Household',
    members: ['Marco (38)', 'Sofia (36)', 'Leo (10)', 'Mia (7)'],
    city: 'Austin, Texas',
    note: 'Two incomes, two kids, one dog (Biscuit). Budgeting together since June 2026.',
  },
  settings: { currency: 'USD', monthStartDay: 1, people: 4 },
  categories: CATEGORIES,
  budgets: BUDGETS,
  goals: GOALS,
  bills: BILLS,
  transactions: buildTransactions(),
};
