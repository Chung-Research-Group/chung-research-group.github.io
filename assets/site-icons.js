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
    'images/icons/topic-review.svg': 'review article',
    'images/icons/topic-energy.svg': 'energy storage and electrochemistry',
    'images/icons/topic-machine-learning.svg': 'machine learning',
    'images/icons/topic-data.svg': 'data and research infrastructure',
    'images/icons/topic-reaction.svg': 'reaction and catalysis',
    'images/icons/topic-adsorption.svg': 'adsorption, separation and storage',
    'images/icons/topic-simulation.svg': 'molecular simulation and theory',
    'images/icons/news-award.svg': 'award or fellowship',
    'images/icons/news-people.svg': 'group members',
    'images/icons/news-media.svg': 'media and announcements',
    'images/icons/news-paper.svg': 'new publication'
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
      return 'Icon: ' + meanings[this.publication(publication)] + '. It shows the main topic of the paper, chosen from its labels.';
    },
    newsTip(item) {
      return 'Icon: ' + meanings[this.news(item)] + '. It shows the kind of news, chosen from the text of the item.';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
