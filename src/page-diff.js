function hashText(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(16).padStart(8, '0') + s.length.toString(16);
}

function detectChange(previousHash, pageText) {
  const hash = hashText(pageText.replace(/\s+/g, ' ').trim());
  return { changed: previousHash !== null && previousHash !== hash, hash };
}

module.exports = { detectChange };
