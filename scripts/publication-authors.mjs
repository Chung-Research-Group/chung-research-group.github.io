// Format only the public byline. Keep the structured names for identity
// matching, review, full-name search and citation exports.
export function formatByline(people, marks = []) {
  return people.map(({ literal, family, given }, index) => {
    const name = literal || [family, initials(given)].filter(Boolean).join(', ');
    return name ? name + (marks[index] || '') : '';
  }).filter(Boolean).join(', ');
}

function initials(given = '') {
  return given.trim().normalize('NFC').split(/[-‐‑]/u).map(part =>
    part.split(/[\s.]+/u).map(word => {
      const initial = word.match(/\p{L}\p{M}*/u)?.[0];
      return initial ? initial.toUpperCase() + '.' : '';
    }).join('')
  ).filter(Boolean).join('-');
}
