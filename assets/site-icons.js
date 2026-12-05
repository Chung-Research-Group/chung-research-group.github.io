/* Chooses an icon from images/icons/ (scripts/generate-site-icons.py) for a publication or a
   news item. The first rule that matches is used. Loaded before the page logic by the homepage,
   the Publications page and the News page, and by the static renderer. */
(function (root) {
  const publicationRules = [
    ['images/icons/topic-review.svg', /\bReview\b/],
    ['images/icons/topic-energy.svg', /Battery|Electrochem|Electrolyte|Supercapacitor/],
    ['images/icons/topic-machine-learning.svg', /Machine Learning|Language Model/],
    ['images/icons/topic-data.svg', /Data Curation|Infrastructure/],
    ['images/icons/topic-reaction.svg', /Catalysis|Reaction|Conversion/],
    ['images/icons/topic-adsorption.svg', /Adsorption|Capture|Separation|Storage|Adsorber|Membrane|Upgrading|Sweetening|Nanofiltration|Distillation|Chiller/]
  ];
  const newsRules = [
    ['images/icons/news-award.svg', /\b(award|prize|won|fellowship|scholarship|challenge)\b/i],
    ['images/icons/news-people.svg', /\b(joins?|joined|defended|graduates?|graduated|visiting|welcome)\b/i],
    ['images/icons/news-media.svg', /\b(quoted|featured|interview|highlighted|press)\b/i],
    ['images/icons/news-paper.svg', /\b(papers?|published|article|review)\b/i]
  ];
  // What each icon stands for, shown when a reader points at, taps or focuses it.
  const meanings = {
    'images/icons/topic-review.svg': 'Review article',
    'images/icons/topic-energy.svg': 'Battery and electrochemistry paper',
    'images/icons/topic-machine-learning.svg': 'Machine learning paper',
    'images/icons/topic-data.svg': 'Data curation and infrastructure paper',
    'images/icons/topic-reaction.svg': 'Reaction and catalysis paper',
    'images/icons/topic-adsorption.svg': 'Adsorption and separation paper',
    'images/icons/topic-simulation.svg': 'Molecular simulation and theory paper',
    'images/icons/news-award.svg': 'Award news',
    'images/icons/news-people.svg': 'Group member news',
    'images/icons/news-media.svg': 'Media and announcements',
    'images/icons/news-paper.svg': 'New paper news'
  };
  const first = (rules, text, fallback) => (rules.find(([, pattern]) => pattern.test(text)) || [fallback])[0];
  root.MTAP_ICONS = {
    publication(publication) {
      return first(publicationRules, ((publication && publication.topics) || []).join(' | '), 'images/icons/topic-simulation.svg');
    },
    news(item) {
      return first(newsRules, ((item && item.parts) || []).map(part => part.t).join(''), 'images/icons/news-media.svg');
    },
    publicationTip(publication) {
      return meanings[this.publication(publication)];
    },
    newsTip(item) {
      return meanings[this.news(item)];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
