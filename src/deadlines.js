const { formatDate } = require('./format');

function parse(iso) {
  return new Date(iso + 'T00:00:00Z');
}

function format(d) {
  return d.toISOString().slice(0, 10);
}

function isBusinessDay(d, holidays) {
  const day = d.getUTCDay();
  return day !== 0 && day !== 6 && !holidays.includes(format(d));
}

function businessDaysBefore(iso, n, holidays) {
  const d = parse(iso);
  let counted = 0;
  while (counted < n) {
    d.setUTCDate(d.getUTCDate() - 1);
    if (isBusinessDay(d, holidays)) counted++;
  }
  return format(d);
}

function orspDeadlines(sponsorDeadline, rules, holidays, today = format(new Date())) {
  if (!sponsorDeadline) {
    return { sponsor: null, internal: [], warnings: ['No deadline posted'] };
  }
  const warnings = [];
  const d = parse(sponsorDeadline);
  if (d.getUTCDay() === 0 || d.getUTCDay() === 6) warnings.push('Sponsor deadline falls on a weekend');

  const internal = [rules.fullReview, rules.limitedReview].map((r) => ({
    label: r.label,
    date: businessDaysBefore(sponsorDeadline, r.businessDaysBefore, holidays),
  }));
  if (internal.some((i) => i.date < today)) warnings.push('ORSP deadline passed / contact ORSP');

  return { sponsor: sponsorDeadline, internal, warnings };
}

function isPastOrspDeadline(deadlines, today) {
  const first = deadlines.internal[0];
  return Boolean(first) && first.date < today;
}

function shouldHide(deadlines, rules, today) {
  return rules.hideAfter === 'fullReview' && isPastOrspDeadline(deadlines, today);
}

function formatOrsp(deadlines) {
  if (!deadlines.sponsor) return '';
  const lines = [...deadlines.internal]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((i) => `${i.label}: ${formatDate(i.date)}`);
  lines.push(`Sponsor deadline (5PM ET): ${formatDate(deadlines.sponsor)}`);
  return lines.join('\n');
}

module.exports = { orspDeadlines, formatOrsp, isPastOrspDeadline, shouldHide };
