function classifyAudience(opp, cfg) {
  const reasons = [];
  const types = opp.applicantTypes || [];
  const typeRe = new RegExp(cfg.individualTypePattern, 'i');
  if (types.length && types.every((t) => typeRe.test(t.trim()))) reasons.push('Applicant type is individuals only');
  const hit = cfg.titlePatterns.find((p) => new RegExp(p, 'i').test(opp.title || ''));
  if (hit) reasons.push(`Title suggests an individual award (${hit})`);
  if (reasons.length) return { audience: 'Individual', reasons };

  const identity = [];
  const title = opp.title || '';
  const titleHit = (cfg.identityTitlePatterns || []).find((p) => new RegExp(p, 'i').test(title));
  if (titleHit) identity.push(`Title points to an identity-group or place-based program (${titleHit})`);
  const desc = (opp.description || '').replace(/\s+/g, ' ');
  const descHit = (cfg.identityDescriptionPatterns || []).find((p) => new RegExp(p, 'i').test(desc));
  if (descHit) identity.push('Description limits the program to an identity-group or place-based population');
  return { audience: identity.length ? 'Identity or place-based' : 'Organization', reasons: identity };
}

module.exports = { classifyAudience };
