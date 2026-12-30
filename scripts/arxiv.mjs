import { formatByline } from './publication-authors.mjs';

// arXiv registers its preprint DOIs with DataCite. The journal bibliography
// stays independent, including when a paper first appeared as a preprint.
const prefix = '10.48550/arxiv.';
const idPattern = /^\d{4}\.\d{4,5}$/;
const plain = value => String(value ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const doi = value => plain(value).replace(/^https?:\/\/doi\.org\//i, '').toLowerCase();

export function arxivId(value) {
  const key = doi(value);
  const id = key.slice(prefix.length);
  return key.startsWith(prefix) && idPattern.test(id) ? id : '';
}

function matchesAuthor(author, orcid) {
  const ids = (author.nameIdentifiers || []).filter(i => /^orcid$/i.test(i.nameIdentifierScheme));
  if (ids.length) return ids.some(i => i.nameIdentifier.replace(/^https?:\/\/orcid\.org\//i, '') === orcid);
  return /^chung$/i.test(plain(author.familyName)) && /^yongchul(?: g\.?)?$/i.test(plain(author.givenName));
}

export function dataCitePreprint(record, orcid) {
  const a = record?.attributes;
  const id = arxivId(a?.doi);
  if (!id || a.state !== 'findable' || !a.creators?.some(author => matchesAuthor(author, orcid))) return null;
  const title = plain(a.titles?.[0]?.title);
  const abstract = plain(a.descriptions?.find(d => d.descriptionType === 'Abstract')?.description);
  const date = (a.dates || []).filter(d => d.dateType === 'Submitted')
    .map(d => d.date.slice(0, 10)).sort()[0];
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))
      || /\b(?:has been withdrawn|withdrawn by the authors)\b/i.test(title + ' ' + abstract)) return null;
  const people = a.creators.map(c => {
    const given = plain(c.givenName), family = plain(c.familyName);
    return given && family && c.nameType !== 'Organizational'
      ? { given, family } : { literal: plain(c.name || family || given) };
  });
  const authors = people.map(p => p.literal || [p.given, p.family].join(' ')).join(', ');
  const journalDoi = (a.relatedIdentifiers || [])
    .filter(r => r.relatedIdentifierType === 'DOI' && ['IsVersionOf', 'IsPreprintOf'].includes(r.relationType))
    .map(r => doi(r.relatedIdentifier)).find(d => /^10\.\d{4,9}\/\S+$/.test(d) && !arxivId(d)) || '';
  return {
    id, date, doi: prefix + id, journalDoi, title, authors, displayAuthors: formatByline(people), abstract,
    year: date.slice(0, 4), journal: 'arXiv', meta: ' (' + date + ')'
  };
}

// An ORCID-only query misses records with no creator identifiers. Recheck
// author identity locally and retain the normal Slack approval requirement.
export async function discoverArxiv(orcid, request = fetch) {
  const params = new URLSearchParams({
    prefix: '10.48550', query: 'creators.name:"Chung, Yongchul"', 'page[size]': '100'
  });
  const candidates = new Map();
  for (let page = 1; ; page++) {
    params.set('page[number]', String(page));
    const response = await request('https://api.datacite.org/dois?' + params, {
      headers: { 'user-agent': 'ChungResearchPublicationBot/1.0' },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error('DataCite HTTP ' + response.status);
    const { data, meta } = await response.json();
    if (!Array.isArray(data)) throw new Error('Invalid DataCite response');
    for (const record of data) {
      const candidate = dataCitePreprint(record, orcid);
      if (candidate) candidates.set(candidate.doi, candidate);
    }
    if (!data.length || page >= (meta?.totalPages || 1)) break;
  }
  return candidates;
}

const section = /^const PREPRINTS = (\[[\s\S]*?^\]);/m;

export function readPreprints(feed) {
  const match = String(feed).match(section);
  if (!match && !String(feed).includes('const PREPRINTS')) return [];
  if (!match) throw new Error('Malformed PREPRINTS in feed.js');
  const rows = JSON.parse(match[1]);
  if (rows.some(p => !idPattern.test(p.id)) || new Set(rows.map(r => r.id)).size !== rows.length) {
    throw new Error('Invalid or duplicate arXiv ID in feed.js');
  }
  return rows;
}

function writePreprints(feed, rows) {
  if (!section.test(feed)) throw new Error('Missing PREPRINTS in feed.js');
  const lines = rows.map(p => '  ' + JSON.stringify(p).replaceAll('<', '\\u003c'));
  return feed.replace(section, () => 'const PREPRINTS = [\n' + lines.join(',\n') + '\n];');
}

export function insertPreprint(feed, candidate, publications, normalizeTitle) {
  const rows = readPreprints(feed);
  const { id, title, authors, date, topics } = candidate;
  if (!id || arxivId(candidate.doi) !== id) throw new Error('Unverified arXiv candidate');
  if (rows.some(p => p.id === id)) return feed;
  const match = Object.values(publications).find(p => normalizeTitle(p.title) === normalizeTitle(title));
  const journalDoi = candidate.journalDoi || match?.doi || '';
  const afterNo = Math.max(0, ...[...feed.matchAll(/^\s*F\('(\d+)'/gm)].map(m => Number(m[1])));
  rows.push({ id, title, authors: candidate.displayAuthors || authors,
    fullAuthors: authors, date, afterNo, topics, journalDoi });
  rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return writePreprints(feed, rows);
}

export function linkJournal(feed, candidate, normalizeTitle) {
  const rows = readPreprints(feed);
  const match = rows.find(p => !p.journalDoi && (
    p.id === candidate.preprintId || normalizeTitle(p.title) === normalizeTitle(candidate.title)
  ));
  if (!match) return feed;
  match.journalDoi = doi(candidate.doi);
  return writePreprints(feed, rows);
}
