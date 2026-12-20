const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 2026-12-20 -> "20 Dec 2026" */
export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${months[m - 1]} ${y}`;
};

/** Full ISO timestamp with a timezone, for metadata and JSON-LD. */
export const isoTimestamp = (iso: string) => `${iso}T00:00:00Z`;

/** "Yassine El Haddad and Saad El Haddad" */
export const joinNames = (names: string[]) => names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
