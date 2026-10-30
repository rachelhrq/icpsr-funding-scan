function checkGrantsGovResponse(json, kind) {
  if (!json) return { ok: false, error: 'Grants.gov: no response' };
  if (json.errorcode !== undefined && json.errorcode !== 0) {
    return { ok: false, error: `Grants.gov error ${json.errorcode}: ${json.msg || 'unknown'}` };
  }
  const data = json.data;
  if (kind === 'search' && !(data && Array.isArray(data.oppHits))) {
    return { ok: false, error: 'Grants.gov search: response missing data.oppHits' };
  }
  if (kind === 'detail' && !(data && (data.synopsis || data.forecast))) {
    return { ok: false, error: 'Grants.gov detail: response missing synopsis/forecast' };
  }
  return { ok: true, error: null };
}

function checkSamResponse(json) {
  if (!json) return { ok: false, error: 'SAM.gov: no response' };
  if (json.error) return { ok: false, error: `SAM.gov error: ${json.error.message || JSON.stringify(json.error)}` };
  if (!Array.isArray(json.opportunitiesData)) return { ok: false, error: 'SAM.gov: response missing opportunitiesData' };
  return { ok: true, error: null };
}

module.exports = { checkGrantsGovResponse, checkSamResponse };
