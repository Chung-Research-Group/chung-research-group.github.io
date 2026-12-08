/* Recently added items keep a "New" mark for six months after the date below, and are listed
   first while they keep it, in the order of this list. Loaded before the page logic by the
   homepage and the Software & Data page, and by the static renderer. To mark an item, add its
   name and the date it was added to the site. Nothing has to be removed afterwards. */
(function (root) {
  const MONTHS = 6;
  const added = {
    'MixIsoBench': '2026-12-09',
    'RASPA3-MBX': '2026-12-05',
    'IsoMPD': '2026-12-05',
    'CMoNet': '2026-12-05'
  };
  const rank = Object.keys(added);
  const expiry = (date) => {
    const end = new Date(date + 'T00:00:00Z');
    end.setUTCMonth(end.getUTCMonth() + MONTHS);
    return end;
  };
  root.MTAP_NEW = {
    months: MONTHS,
    isNew(name, now) {
      const date = added[name];
      return !!date && (now || new Date()) < expiry(date);
    },
    // Copies of the items with an isNew flag: new items first, in the order of the list above;
    // the given order is kept for the others.
    mark(items, now) {
      const flagged = items.map(item => ({ ...item, isNew: this.isNew(item.name, now) }));
      const fresh = flagged.filter(item => item.isNew).sort((a, b) => rank.indexOf(a.name) - rank.indexOf(b.name));
      return [...fresh, ...flagged.filter(item => !item.isNew)];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
