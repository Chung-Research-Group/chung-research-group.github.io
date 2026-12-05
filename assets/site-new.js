/* Recently added items keep a "New" mark for six months after the date below, and are listed
   first while they keep it. Loaded before the page logic by the homepage and the Software &
   Data page, and by the static renderer. To mark an item, add its name and the date it was
   added to the site. Nothing has to be removed afterwards. */
(function (root) {
  const MONTHS = 6;
  const added = {
    'CMoNet': '2026-12-05',
    'IsoMPD': '2026-12-05',
    'RASPA3-MBX': '2026-12-05'
  };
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
    // Copies of the items with an isNew flag: new items first, the given order kept otherwise.
    mark(items, now) {
      const flagged = items.map(item => ({ ...item, isNew: this.isNew(item.name, now) }));
      return [...flagged.filter(item => item.isNew), ...flagged.filter(item => !item.isNew)];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
