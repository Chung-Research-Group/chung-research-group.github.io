import { expect, test } from '@playwright/test';
import vm from 'node:vm';

for (const javaScriptEnabled of [true, false]) {
  test.describe(`tool guidance with JavaScript ${javaScriptEnabled ? 'enabled' : 'disabled'}`, () => {
    test.use({ javaScriptEnabled, viewport: { width: 390, height: 844 } });
    test('all six tool pages display their getting-started guidance', async ({ page }) => {
      for (const name of ['AIM', 'CoRE MOF Database', 'GWP-estimator', 'MOFClassifier', 'PACMAN', 'SESAMI-APP']) {
        await page.goto('/' + encodeURIComponent(name + '.dc.html'));
        const section = page.locator('main > .tool-start');
        await expect(section.getByRole('heading', { name: 'Get started' })).toBeVisible();
        await expect(section.locator('dt')).toHaveText(['Input', 'Output', 'Environment', 'First step']);
        await expect(section.getByRole('link')).toBeVisible();
      }
    });
  });
}

test('member and publication filters support keyboard input and report their state', async ({ page }) => {
  await page.goto('/People.dc.html');
  const chip = page.getByRole('button', { name: /Machine learning & data/ });
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('image-slot')).toHaveCount(0);
  await expect(page.locator('#m-baek img')).toHaveAttribute('alt', 'Baek, Mingyu');
  await expect(page.getByRole('heading', { name: /^Visitors/ })).toHaveCount(0);
  await page.goto('/Publications.dc.html');
  const toggle = page.getByRole('button', { name: 'Expand Physics' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Collapse Physics' })).toHaveAttribute('aria-expanded', 'true');
  const adsorption = page.getByRole('button', { name: /^Adsorption ×/ });
  await adsorption.focus();
  await page.keyboard.press('Space');
  await expect(adsorption).toHaveAttribute('aria-pressed', 'true');
});

for (const javaScriptEnabled of [true, false]) {
  test.describe(`member cards with JavaScript ${javaScriptEnabled ? 'enabled' : 'disabled'}`, () => {
    test.use({ javaScriptEnabled });
    test('long education details stay within the cards on narrow screens', async ({ page }) => {
      for (const width of [320, 390, 768]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/People.dc.html');
        await expect(page.locator('.member-card').first()).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
        const overflowing = await page.locator('.member-card').evaluateAll(cards => cards.flatMap(card => {
          const bounds = card.getBoundingClientRect();
          return [...card.querySelectorAll('.member-education')].filter(line => {
            const rect = line.getBoundingClientRect();
            return rect.left < bounds.left - 1 || rect.right > bounds.right + 1;
          }).map(line => line.textContent);
        }));
        expect(overflowing, `education overflow at ${width}px`).toEqual([]);
      }
    });
  });
}

test.describe('static content without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('publication, member, software and recruiting information remain readable', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('.mof-poster')).toBeVisible();
    await expect(page.locator('.resource-card')).toHaveCount(10);
    await expect(page.getByRole('button', { name: /rotation/ })).toHaveCount(0);
    await page.goto('/Software%20%26%20Data.dc.html');
    await expect(page.locator('.tool-tile')).toHaveCount(10);
    await expect(page.locator('.tool-tile', { hasText: 'CoRE MOF Database' }).locator('.tool-tile-desc')).toHaveText(/curated experimental MOF database/);
    await page.goto('/Publications.dc.html');
    await expect(page.getByRole('heading', { name: 'Publications.' })).toBeVisible();
    await expect(page.getByRole('link', { name: /MOFClassifier: A Machine Learning Approach/i })).toBeVisible();
    await expect(page.locator('main a[href^="https://doi.org/"]')).not.toHaveCount(0);
    await page.goto('/People.dc.html');
    await expect(page.getByRole('heading', { name: 'Baek, Mingyu' })).toBeVisible();
    await expect(page.locator('#a-taekgi')).toContainText('LG Electronics');
    await expect(page.locator('#a-pengyu')).toContainText('M.S. in Chemical Engineering');
    await expect(page.locator('#a-thong')).toContainText('M.S. in Chemical Engineering');
    await expect(page.locator('#m-yoon details.member-pubs summary')).toHaveText(/^\d+ publications · \d+ as \(co-\)first author$/);
    await expect(page.locator('#m-yoon details.member-pubs li a').first()).toHaveAttribute('href', /^https:\/\//);
    await page.goto('/News.dc.html');
    await expect(page.getByRole('link', { name: /Chemistry World’s article/ })).toBeVisible();
    await page.goto('/SESAMI-APP.dc.html');
    await expect(page.getByRole('link', { name: 'Source code & local setup' })).toBeVisible();
    await page.goto('/Join%20Us.dc.html');
    await expect(page.getByRole('heading', { name: 'Postdoctoral researchers Open', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Graduate students Open', exact: true })).toBeVisible();
    await expect(page.getByText('Fall 2027 · 2 positions · PhD only', { exact: true })).toBeVisible();
    await expect(page.getByText('No openings at this time.', { exact: true })).toHaveCount(1);
  });
});

const pages = [
  'index.html', 'News.dc.html', 'People.dc.html',
  'Software%20%26%20Data.dc.html', 'Publications.dc.html', 'Join%20Us.dc.html',
  'AIM.dc.html', 'CoRE%20MOF%20Database.dc.html', 'GWP-estimator.dc.html',
  'MOFClassifier.dc.html', 'PACMAN.dc.html', 'SESAMI-APP.dc.html',
  'Statistics.dc.html'
];

for (const width of [1440, 390]) {
  test(`all pages use available width without horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      await page.goto('/' + path);
      await expect(page.locator('main')).toBeVisible();
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(1);
      const guidance = page.locator('.tool-start');
      if (await guidance.count()) {
        const unused = await guidance.evaluate(section => {
          const main = section.parentElement, style = getComputedStyle(main);
          return main.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - section.offsetWidth;
        });
        expect(Math.abs(unused), path + ' unused guidance width').toBeLessThanOrEqual(2);
      }
    }
  });
}

const mofOptions = [
  [0, 'Cu-BTC', 'cu-btc'], [1, 'CALF-20', 'calf-20'],
  [2, 'Mg-MOF-74', 'mg-mof-74'], [3, 'NU-1000', 'nu-1000'],
  [4, 'MOF-177', 'mof-177'], [5, 'NU-100', 'nu-100']
];

for (const [index, name, slug] of mofOptions) {
  test(`pore-facing hero randomly loads ${name} with a matching static fallback`, async ({ page, request }) => {
    await page.addInitScript(selected => {
      crypto.getRandomValues = values => { values[0] = Math.floor((selected + .5) / 6 * 4294967296); return values; };
    }, index);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    const figure = page.locator('[data-mof-viewer]');
    await expect(figure).toHaveAttribute('data-selected-mof', slug);
    await expect(figure).toHaveAttribute('data-mof-ready', 'true');
    const publication = (await (await request.get('/data/mof-publications.json')).json())[slug];
    await expect(figure.locator('[data-mof-name]')).toHaveText(`${name} (${publication.journal}, ${publication.year})`);
    await expect(figure.locator('[data-mof-name]')).toHaveAttribute('href', publication.url);
    await expect(figure.locator('[data-mof-name]')).toHaveAttribute('title', publication.title);
    await expect(figure.locator('.mof-poster')).toHaveAttribute('src', `images/mofs/${slug}.svg`);
    await expect(figure.locator('.mof-poster')).toHaveAttribute('alt', `${name} crystal structure shown as a pore-facing ${slug === 'calf-20' ? 'periodic supercell' : 'unit cell'}.`);
    await expect(figure.locator('canvas')).toBeVisible();
    await expect(figure.getByRole('button', { name: 'Resume rotation' })).toHaveAttribute('aria-pressed', 'true');
    expect((await request.get(`/images/mofs/${slug}.svg`)).ok()).toBe(true);
    expect(await figure.locator('canvas').evaluate(canvas => {
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      return pixels.some((value, i) => i % 4 === 3 && value > 0);
    })).toBe(true);
    await expect(figure.locator('a')).toHaveCount(1);
    await expect(figure.locator('select')).toHaveCount(0);
    await expect(figure).not.toContainText(/CIF|Source|omitted/);
  });
}

test('MOF motion pauses and resumes while the initial pore view remains until motion starts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
  const figure = page.locator('[data-mof-viewer]'), canvas = figure.locator('canvas');
  await expect(figure).toHaveAttribute('data-mof-ready', 'true');
  const image = () => canvas.evaluate(node => node.toDataURL());
  const initial = await image();
  await page.waitForTimeout(250);
  expect(await image()).toBe(initial);
  await figure.getByRole('button', { name: 'Resume rotation' }).click();
  await expect(figure.getByRole('button', { name: 'Pause rotation' })).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(image).not.toBe(initial);
  await figure.getByRole('button', { name: 'Pause rotation' }).click();
  const paused = await image();
  await page.waitForTimeout(250);
  expect(await image()).toBe(paused);
});

test('a browser without Canvas retains the pore-facing SVG and hides motion controls', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/index.html');
  const figure = page.locator('[data-mof-viewer]');
  await expect(figure.locator('.mof-poster')).toBeVisible();
  await expect(figure.getByRole('button', { name: /rotation/ })).toBeHidden();
});

for (const width of [1440, 1280, 1024, 840, 390, 320]) {
  test(`polished hero preserves readable copy and pore graphics at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    await expect(page.locator('[data-mof-viewer]')).toHaveAttribute('data-mof-ready', 'true');
    const geometry = await page.evaluate(() => {
      const copy = document.querySelector('.hero-copy'), purpose = copy.querySelector('.hero-purpose');
      const textRange = document.createRange(); textRange.selectNodeContents(purpose);
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        lines: textRange.getClientRects().length,
        font: parseFloat(getComputedStyle(purpose).fontSize),
        copy: copy.getBoundingClientRect().toJSON(),
        figure: document.querySelector('.mof-figure').getBoundingClientRect().toJSON(),
        stage: document.querySelector('.mof-stage').getBoundingClientRect().toJSON(),
        weight: getComputedStyle(document.querySelector('.home-hero-intro')).fontWeight
      };
    });
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.stage.height-geometry.stage.width)).toBeLessThanOrEqual(1);
    expect(geometry.font).toBeGreaterThanOrEqual(28);
    expect(Number(geometry.weight)).toBeGreaterThanOrEqual(600);
    if (width > 840) {
      expect(geometry.lines).toBe(1);
      expect(geometry.figure.left).toBeGreaterThan(geometry.copy.right);
    } else expect(geometry.figure.top).toBeGreaterThanOrEqual(geometry.copy.bottom);
  });
}

test('the headline alternates every six seconds and supports pause and reduced motion', async ({ page }) => {
  await page.clock.install();
  await page.goto('/index.html');
  await expect(page.locator('.hero-term.is-active')).toHaveText('Agentic computing');
  await page.clock.fastForward(6100);
  await expect(page.locator('.hero-term.is-active')).toHaveText('Superintelligence');
  await page.getByRole('button', { name: 'Pause headline' }).click();
  await page.clock.fastForward(6100);
  await expect(page.locator('.hero-term.is-active')).toHaveText('Superintelligence');
  await page.getByRole('button', { name: 'Resume headline' }).click();
  await page.clock.fastForward(6100);
  await expect(page.locator('.hero-term.is-active')).toHaveText('Agentic computing');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.hero-words-toggle')).toBeHidden();
  await page.clock.fastForward(6100);
  await expect(page.locator('.hero-term.is-active')).toHaveText('Agentic computing');
  await expect(page.locator('.hero-words-toggle')).toBeHidden();
});

function comparePublicText(left, right) {
  const leftKey = String(left).normalize('NFKD').toLowerCase();
  const rightKey = String(right).normalize('NFKD').toLowerCase();
  if (leftKey < rightKey) return -1;
  if (leftKey > rightKey) return 1;
  return String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0;
}

async function readFeedPublications(request) {
  const response = await request.get('/feed.js');
  expect(response.ok()).toBe(true);
  const sandbox = Object.create(null);
  sandbox.window = Object.create(null);
  const context = vm.createContext(sandbox, {
    name: 'browser-test:feed.js',
    codeGeneration: { strings: false, wasm: false }
  });
  new vm.Script(await response.text(), { filename: 'feed.js' })
    .runInContext(context, { timeout: 1_000 });
  return JSON.parse(JSON.stringify(sandbox.window.MTAP_FEED.PUBS));
}

function deriveFeedPublicationFacts(publications, currentYear = new Date().getUTCFullYear()) {
  const yearCounts = new Map();
  const journals = new Map();
  let reviews = 0;
  for (const publication of publications) {
    const year = Number(publication.year);
    yearCounts.set(year, (yearCounts.get(year) || 0) + 1);
    if (publication.topics.includes('Review')) reviews += 1;
    const journal = String(publication.journal).normalize('NFC').replace(/\s+/g, ' ').trim();
    const key = journal.toLocaleLowerCase('en-US').replace(/^the\s+/, '');
    const entry = journals.get(key) || { labels: new Map(), count: 0 };
    entry.labels.set(journal, (entry.labels.get(journal) || 0) + 1);
    entry.count += 1;
    journals.set(key, entry);
  }
  const firstPublicationYear = Math.min(...yearCounts.keys());
  const firstYear = Math.min(firstPublicationYear, currentYear);
  const lastPublicationYear = Math.max(...yearCounts.keys());
  const lastYear = Math.max(lastPublicationYear, currentYear);
  const byYear = [];
  for (let year = firstYear; year <= lastYear; year += 1) {
    byYear.push({ year, count: yearCounts.get(year) || 0, partial: year === currentYear });
  }
  const journalGroups = [...journals.values()]
    .map(entry => ({
      name: [...entry.labels.entries()]
        .sort((left, right) => right[1] - left[1] || comparePublicText(left[0], right[0]))[0][0],
      count: entry.count
    }))
    .sort((left, right) => right.count - left.count || comparePublicText(left.name, right.name));
  return {
    total: publications.length,
    reviews,
    articles: publications.length - reviews,
    firstYear,
    lastPublicationYear,
    currentYear,
    lastYear,
    byYear,
    journalGroups
  };
}

test.beforeEach(async ({ page }) => {
  // Leave local assets on Chromium's native network path. Intercepting every
  // local request through Playwright can occasionally stall larger fixture
  // responses on Windows and makes the metadata test flaky.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1(?::\d+)?\/|unpkg\.com\/)/, route => route.abort());
});

test('all public pages render without Korean text', async ({ page }) => {
  for (const path of pages) {
    await page.goto(`/${path}`, { waitUntil: 'load' });
    const visibleText = await page.locator('body').innerText();
    expect(visibleText, `${path} contains Korean text`).not.toMatch(/[가-힣]/);
  }
});

test('publications use the static metadata snapshot without external API fan-out', async ({ page }) => {
  const externalMetadataRequests = [];
  page.on('request', request => {
    if (/api\.crossref\.org|api\.semanticscholar\.org|api\.openalex\.org|serpapi\.com/i.test(request.url())) {
      externalMetadataRequests.push(request.url());
    }
  });

  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  const status = page.locator('[data-publication-metadata-status]');
  await expect(status).toBeVisible();
  await expect(status).toContainText(/updated/i, { timeout: 30_000 });
  await expect(page.getByText('Publications · 논문', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Citations (Google Scholar)', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Citations (OpenAlex)', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Citations (Semantic Scholar)', { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-publication-enrichment]').first()).toBeVisible();
  expect(externalMetadataRequests).toEqual([]);
});

test('publication citation exports are linked and served as complete files', async ({ page, request }) => {
  const publicationCount = (await readFeedPublications(request)).length;
  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  await expect(page.getByRole('link', { name: 'Download BibTeX file of all publications' })).toHaveAttribute('href', 'exports/publications/publications.bib');
  await expect(page.getByRole('link', { name: 'Download CFF file of all publications' })).toHaveAttribute('href', 'exports/publications/CITATION.cff');

  const [bibtexResponse, cffResponse] = await Promise.all([
    request.get('/exports/publications/publications.bib'),
    request.get('/exports/publications/CITATION.cff')
  ]);
  expect(bibtexResponse.ok()).toBe(true);
  expect(cffResponse.ok()).toBe(true);
  const [bibtexText, cffText] = await Promise.all([
    bibtexResponse.text(),
    cffResponse.text()
  ]);
  const bibtexCount = (bibtexText.match(/^@article\{/gm) ?? []).length;
  const cffCount = (cffText.match(/^  - type: "article"$/gm) ?? []).length;
  expect(bibtexCount).toBeGreaterThan(0);
  expect(cffCount).toBe(bibtexCount);
  expect(bibtexCount).toBe(publicationCount);
  await expect(page.locator('[data-publication-no]')).toHaveCount(bibtexCount);
});

test('publication cards fail closed without per-publication JCR display authorization', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/publication-jcr-bands.json');
  expect(snapshotResponse.ok()).toBe(true);
  const snapshot = await snapshotResponse.json();
  expect(snapshot.schemaVersion).toBe(1);
  expect(snapshot.status).toBe('unavailable');
  expect(snapshot.displayAuthorized).toBe(false);
  expect(snapshot.coveredPublications).toBe(0);
  expect(snapshot.bandsByDoi).toEqual({});
  expect(JSON.stringify(snapshot)).not.toMatch(
    /rankingsByDoi|jcrYear|categor(?:y|ies)|categoryTotal|jifPercentile|impactFactor|"(?:rank|quartile|jif)"\s*:/i
  );

  const responsePromise = page.waitForResponse(
    response => response.url().includes('/data/publication-jcr-bands.json')
  );
  await page.goto('/Publications.dc.html');
  await responsePromise;
  await expect(page.locator('[data-publication-no]').first()).toBeVisible();
  await expect(page.locator('[data-publication-jcr-band]')).toHaveCount(0);
});

test('publication card renders only an authorized derived previous-year JCR band', async ({ page, request }) => {
  const publications = await readFeedPublications(request);
  const bandCases = [
    ['top1', 'Top 1%'],
    ['top5', 'Top 5%'],
    ['top10', 'Top 10%'],
    ['otherQ1', 'Q1'],
    ['q2', 'Q2'],
    ['q3', 'Q3'],
    ['q4', 'Q4']
  ];
  const targets = publications.slice(0, bandCases.length);
  const bandsByDoi = Object.fromEntries(
    targets.map((publication, index) => [
      String(publication.doi).toLowerCase(),
      bandCases[index][0]
    ])
  );
  await page.route('**/data/publication-jcr-bands.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      schemaVersion: 1,
      status: 'partial',
      displayAuthorized: true,
      publicationTotal: publications.length,
      coveredPublications: targets.length,
      yearBasis: 'Previous-year JCR: publication year Y uses JCR year Y-1.',
      bandsByDoi,
      reason: `Partial coverage: ${targets.length} of ${publications.length} catalogue publications have an exact previous-year JCR band authorized for public per-publication display.`
    })
  }));

  await page.goto('/Publications.dc.html');
  for (const [index, target] of targets.entries()) {
    const [bandId, label] = bandCases[index];
    const targetCard = page.locator(`[data-publication-no="${target.no}"]`);
    const badge = targetCard.locator('[data-publication-jcr-band]');
    await expect(badge).toHaveCount(1);
    await expect(badge).toHaveText(`JCR ${label}`);
    await expect(badge).toHaveAttribute('data-jcr-band', bandId);
    await expect(badge).toHaveAttribute(
      'title',
      /publication year Y evaluated with JCR year Y−1/
    );
    await expect(targetCard).not.toContainText(/jifPercentile|categoryTotal|quartile/i);
  }
  await expect(page.locator('[data-publication-jcr-band]')).toHaveCount(bandCases.length);
});

test('publication aggregates stay on the Statistics page rather than the publication header', async ({ page }) => {
  await page.route('**/data/publication-metadata.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      schemaVersion: 3,
      snapshotUpdatedAt: '2026-07-30T00:00:00.000Z',
      sources: {
        googleScholar: {
          status: 'ok',
          reason: null,
          matched: 0,
          freshMatched: 0,
          profileId: 'q-UUrywAAAAJ',
          provider: 'SerpApi Google Scholar Author API',
          contentUpdatedAt: '2026-07-30T00:00:00.000Z'
        },
        openAlex: { status: 'ok', reason: null, matched: 0, contentUpdatedAt: null },
        semanticScholar: { status: 'ok', reason: null, matched: 0, contentUpdatedAt: null }
      },
      totals: {
        publications: 0,
        googleScholarCitations: 9876,
        openAlexCitations: 0,
        semanticScholarCitations: 0
      },
      googleScholar: {
        profileId: 'q-UUrywAAAAJ',
        citations: { all: 9876, since: 6000 }
      },
      publications: {}
    })
  }));

  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  await expect(page.getByText('Citations (Google Scholar)', { exact: true })).toHaveCount(0);
  await expect(page.getByText('9,876', { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-publication-metadata-status]')).toContainText('updated');
});

test('publication cards prefer per-paper Google Scholar and retain source fallbacks', async ({ page }) => {
  await page.route('**/data/publication-metadata.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      schemaVersion: 3,
      snapshotUpdatedAt: '2026-07-30T00:00:00.000Z',
      sources: {
        googleScholar: {
          status: 'ok',
          reason: null,
          matched: 1,
          freshMatched: 1,
          profileId: 'q-UUrywAAAAJ',
          provider: 'SerpApi Google Scholar Author API',
          contentUpdatedAt: '2026-07-30T00:00:00.000Z'
        },
        openAlex: { status: 'ok', reason: null, matched: 2, contentUpdatedAt: null },
        semanticScholar: { status: 'ok', reason: null, matched: 0, contentUpdatedAt: null }
      },
      totals: {
        publications: 2,
        googleScholarCitations: 9876,
        openAlexCitations: 110,
        semanticScholarCitations: 0
      },
      googleScholar: {
        profileId: 'q-UUrywAAAAJ',
        citations: { all: 9876, since: 6000 }
      },
      publications: {
        '10.1002/ijch.70028': {
          googleScholar: {
            title: 'Hunting Structural Demons in Digital Reticular Chemistry: Lessons from Metal-Organic Frameworks',
            citationId: 'q-UUrywAAAAJ:paper-72',
            citationCount: 77,
            matchedBy: 'feed-title'
          },
          sourceFreshness: {
            googleScholar: {
              status: 'fresh',
              reason: null,
              contentUpdatedAt: '2026-07-30T00:00:00.000Z'
            }
          },
          openAlex: { citationCount: 70 },
          fields: [],
          keywords: []
        },
        '10.1063/5.0307954': {
          openAlex: { citationCount: 40 },
          fields: [],
          keywords: []
        }
      }
    })
  }));

  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  await expect(page.locator('[data-publication-no="72"]')).toContainText('Cited by 77 · Google Scholar');
  await expect(page.locator('[data-publication-no="71"]')).toContainText('Cited by 40 · OpenAlex');
});

test('metadata is searchable while automatic subject tags remain hidden', async ({ page }) => {
  await page.route('**/data/publication-metadata.json*', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ schemaVersion: 3, snapshotUpdatedAt: '2026-09-07T00:00:00Z',
      publications: { '10.1002/ijch.70028': { fields: ['Medicine'], keywords: ['unique-search-term'], openAlex: { citationCount: 17 } } } })
  }));
  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  await expect(page.locator('[data-publication-no="72"]')).toContainText('Cited by 17');
  await expect(page.locator('[data-metadata-term]')).toHaveCount(0);
  await page.getByPlaceholder(/Search publications/).fill('unique-search-term');
  await expect(page.locator('[data-publication-no]')).toHaveCount(1);
  await expect(page.locator('[data-publication-no="72"]')).toBeVisible();
  await page.getByPlaceholder(/Search publications/).fill('MOFClassifier');
  await expect(page.locator('[data-publication-no]')).not.toContainText('Cited by 17');
});

test('publication badges follow the DOI through filtering and ignore late writes to old hosts', async ({ page, request }) => {
  // Provider-shaped mocks exercise DOM mutation and asynchronous responses;
  // citation counts themselves are owned by the external services.
  const mockProvider = (selector, initializer) => `
    ${initializer} = () => {
      document.querySelectorAll('${selector}').forEach(host => {
        if (host.dataset.requested) return;
        host.dataset.requested = 'true';
        const doi = host.dataset.doi;
        setTimeout(() => {
          const badge = document.createElement('span');
          badge.dataset.renderedDoi = doi;
          badge.textContent = 'Metric';
          host.append(badge);
        }, 60);
      });
    };
  `;
  await page.route('https://embed.altmetric.com/assets/embed.js', route => route.fulfill({
    contentType: 'application/javascript', body: mockProvider('.altmetric-embed', 'window._altmetric_embed_init')
  }));
  await page.route('https://badge.dimensions.ai/static/ai/badge.js', route => route.fulfill({
    contentType: 'application/javascript', body: 'window.__dimensions_embed = {};\n' + mockProvider('.__dimensions_badge_embed__', 'window.__dimensions_embed.addBadges')
  }));
  const feed = await readFeedPublications(request);
  await page.goto('/Publications.dc.html');
  await expect(page.locator('publication-metrics')).toHaveCount(feed.length);
  await expect(page.locator('publication-metrics [data-rendered-doi]')).toHaveCount(feed.length * 2);
  const matching = () => page.locator('[data-publication-no]').evaluateAll(rows => rows.map(row => ({
    no: row.dataset.publicationNo,
    doi: row.querySelector('publication-metrics').dataset.doi,
    badges: [...row.querySelectorAll('[data-rendered-doi]')].map(b => b.dataset.renderedDoi)
  })));
  for (const row of await matching()) {
    const doi = feed.find(p => String(p.no) === row.no).doi;
    expect(row.doi).toBe(doi);
    expect(row.badges).toEqual([doi, doi]);
  }
  await page.evaluate(() => {
    window.oldBadgeHosts = [...document.querySelector('publication-metrics').children];
    window.lateBadgeWriteDone = false;
    setTimeout(() => {
      for (const host of window.oldBadgeHosts) host.append(document.createTextNode('Stale response'));
      window.lateBadgeWriteDone = true;
    }, 400);
  });
  const target = feed[1];
  await page.getByPlaceholder(/Search publications/).fill(target.title);
  await expect(page.locator('[data-publication-no]')).toHaveCount(1);
  await expect(page.locator('publication-metrics [data-rendered-doi]')).toHaveCount(2);
  await expect.poll(() => page.evaluate(() => window.lateBadgeWriteDone)).toBe(true);
  expect(await matching()).toEqual([{ no: String(target.no), doi: target.doi, badges: [target.doi, target.doi] }]);
  expect(await page.evaluate(() => window.oldBadgeHosts.every(host => !host.isConnected))).toBe(true);
  await expect(page.locator('publication-metrics')).not.toContainText('Stale response');
  await page.getByPlaceholder(/Search publications/).fill('');
  await expect(page.locator('publication-metrics [data-rendered-doi]')).toHaveCount(feed.length * 2);
  for (const row of await matching()) expect(row.badges).toEqual([row.doi, row.doi]);
});

test('publications remain usable when the metadata snapshot is unavailable', async ({ page }) => {
  await page.route('**/data/publication-metadata.json*', route => route.fulfill({
    status: 404,
    contentType: 'application/json',
    body: '{}'
  }));

  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  await expect(page.locator('[data-publication-no]').first()).toBeVisible();
  await expect(page.locator('[data-publication-metadata-status]')).toContainText('temporarily unavailable');
  await expect(page.getByText('Citations (Google Scholar)', { exact: true })).toHaveCount(0);
  const publicationSearch = page.getByPlaceholder(/Search publications/);
  await publicationSearch.fill('PACMAN');
  await expect(page.getByText(/PACMAN: A Robust Partial Atomic Charge/)).toBeVisible();
});

test('publication rows keep a compact number-and-bibliography layout without artwork', async ({ page, request }) => {
  const publicationCount = (await readFeedPublications(request)).length;
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/Publications.dc.html', { waitUntil: 'load' });

  const publications = page.locator('[data-publication-no]');
  const firstRow = publications.first();
  await expect(firstRow).toBeVisible();
  await expect(publications).toHaveCount(publicationCount);
  await expect(page.locator('[data-publication-visual]')).toHaveCount(0);
  await expect(page.locator('[data-publication-visual-image]')).toHaveCount(0);
  expect(await firstRow.evaluate((row) =>
    [...row.children].map((child) => child.className)
  )).toEqual(['publication-number', 'publication-bibliography']);
  expect(await firstRow.evaluate((row) =>
    getComputedStyle(row).gridTemplateColumns.split(' ').length
  )).toBe(2);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(firstRow).toBeVisible();
  expect(await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth
  )).toBe(true);
  expect(await firstRow.evaluate((row) =>
    getComputedStyle(row).gridTemplateColumns.split(' ').length
  )).toBe(2);
});

test('publication cards show every author without et al abbreviations', async ({ page, request }) => {
  const publications = await readFeedPublications(request);
  await page.goto('/Publications.dc.html');

  const publicationRows = page.locator('[data-publication-no]');
  await expect(publicationRows).toHaveCount(publications.length);
  await expect(publicationRows.filter({ hasText: /\bet al\./i })).toHaveCount(0);

  await expect(page.locator('[data-publication-no="60"]')).toContainText('Huang, J.');
  await expect(page.locator('[data-publication-no="60"]')).toContainText('Kulik, H.J.');
  await expect(page.locator('[data-publication-no="60"]')).toContainText('Snurr, R.Q.');
  await expect(page.locator('[data-publication-no="60"]')).toContainText('Chung, Y.G.*');
  const langmuir = page.locator('[data-publication-no="73"] .publication-bibliography');
  await expect(langmuir).toContainText('Lee, S., Lee, T., Jo, A., Yu, J., Kim, I.S.*, Chung, Y.G.*, Ahn, S.*');
  expect((await langmuir.innerText()).match(/\*/g)).toHaveLength(3);
  await expect(page.locator('[data-publication-no="45"]')).toContainText('Jeong, S.');
  await expect(page.locator('[data-publication-no="36"]')).toContainText('Choe, Y.');
});

test('publication bylines use initials but remain searchable by full name', async ({ page }) => {
  await page.goto('/Publications.dc.html');
  const search = page.getByPlaceholder(/Search publications/);
  await search.fill('In soo Kim');
  await expect(page.locator('[data-publication-no="73"]')).toContainText('Kim, I.S.*');
  await search.fill('Chen, Yu');
  await expect(page.locator('[data-publication-no="51"]')).toContainText('Chen, Y.#');
  for (const [id, full, initials] of [
    ['2612.18801', 'Tyler R. Josephson', 'Chung, Y.G.*, Josephson, T.R.'],
    ['2612.07458', 'Juhwan Noh', 'Yoon, S., Noh, J., Chung, Y.G.*']
  ]) {
    await search.fill(full);
    const row = page.locator(`[data-preprint-id="${id}"]`);
    // After journal publication the arXiv link moves onto the journal row.
    const link = page.locator(`main a[href="https://arxiv.org/abs/${id}"]`);
    await expect(link).toBeVisible();
    if (await row.count()) {
      await expect(row).toContainText(initials);
      await expect(row).not.toContainText(full);
    }
  }
});

test('every published page has metadata and renders its heading', async ({ page }) => {
  test.setTimeout(90_000);
  for (const route of pages) {
    // This test reuses one page across every route. Wait for each page's local
    // runtime and assets to finish loading before navigating again so a later
    // navigation cannot cancel the previous document's boot sequence.
    const response = await page.goto(`/${route}`, { waitUntil: 'load' });
    expect(response?.ok(), route).toBeTruthy();
    await expect(page.locator('html')).toHaveAttribute('lang', /en/);
    await expect(page).toHaveTitle(/Chung Research Group/);
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('arXiv records appear once, with any matching journal article', async ({ page }) => {
  await page.goto('/Publications.dc.html');
  await expect(page.locator('[data-publication-no]').first()).toBeVisible();
  const { PUBS, PREPRINTS } = await page.evaluate(() => window.MTAP_FEED);
  await expect(page.getByRole('heading', { name: 'arXiv Preprints' })).toHaveCount(0);
  const standalone = PREPRINTS.filter(r => !PUBS.some(p => p.doi.toLowerCase() === r.journalDoi?.toLowerCase()));
  await expect(page.locator('.publication-row')).toHaveCount(PUBS.length + standalone.length);
  for (const p of standalone) {
    const row = page.locator(`[data-publication-year="${p.date.slice(0, 4)}"] .publication-row[data-preprint-id="${p.id}"]`);
    await expect(row.locator('.publication-bibliography > p').first()).toHaveCSS('text-wrap', 'wrap');
    await expect(row.locator('.publication-number img')).toBeVisible();
    await expect(row).toContainText('arXiv:' + p.id);
  }
  const links = page.locator('main a[href^="https://arxiv.org/abs/"]');
  await expect(links).toHaveCount(PREPRINTS.length);
  await expect(page.locator('[data-publication-no]')).toHaveCount(PUBS.length);
  for (const { id, journalDoi } of PREPRINTS) {
    const article = journalDoi && PUBS.find(p => p.doi.toLowerCase() === journalDoi.toLowerCase());
    const row = article ? `[data-publication-no="${article.no}"]` : `.publication-row[data-preprint-id="${id}"]`;
    await expect(page.locator(`${row} a[href="https://arxiv.org/abs/${id}"]`)).toBeVisible();
  }
  const linked = PREPRINTS.find(p => p.journalDoi);
  await page.getByPlaceholder(/Search publications/).fill(linked.id);
  await expect(page.locator('[data-publication-no]')).toHaveCount(1);
  await expect(page.locator('[data-preprint-id]')).toHaveCount(0);
  await expect(links).toHaveText('arXiv:' + linked.id);
});

test('preprint-only results support search and topic filters independently of journal counts', async ({ page }) => {
  await page.route('**/feed.js*', async route => {
    const response = await route.fetch();
    const record = { id: '2612.18801', title: 'Fixture for preprint search', authors: 'Example Author', date: '2026-12-11', topics: ['Adsorption'], journalDoi: '' };
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.MTAP_FEED.PREPRINTS = ' + JSON.stringify([record]) + ';' });
  });
  await page.goto('/Publications.dc.html');
  const preprints = page.locator('[data-publication-year="2026"] .publication-row[data-preprint-id]');
  await expect(preprints).toHaveCount(1);
  await expect(page.locator('[data-publication-year="2026"] [data-publication-no]').first()).toBeVisible();
  await page.getByPlaceholder(/Search publications/).fill('Fixture for preprint search');
  await expect(page.locator('[data-publication-no]')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('1 publication found');
  await expect(preprints.getByRole('link', { name: 'Fixture for preprint search' })).toHaveAttribute('href', 'https://arxiv.org/abs/2612.18801');
  await page.getByRole('button', { name: 'Expand Computation' }).click();
  await expect(preprints).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('No publications');
  await page.getByRole('button', { name: 'Expand Physics' }).click();
  await page.getByRole('button', { name: /^Adsorption ×/ }).click();
  await expect(preprints).toContainText('Example Author');
  await expect(page.getByRole('status')).toHaveText('1 publication found');
});

test('publication topic filters and search work', async ({ page, request }) => {
  const publications = await readFeedPublications(request);
  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  const adsorptionCount = publications.filter(p => p.topics.includes('Adsorption')).length
    + await page.locator('[data-preprint-id] .publication-tag').filter({ hasText: /^Adsorption$/ }).count();
  await expect(page.locator('.publication-filter-group')).toHaveCount(6);
  const computationGroup = page.locator('[data-filter-group="Computation"]');
  const physicsGroup = page.locator('[data-filter-group="Physics"]');
  const applicationGroup = page.locator('[data-filter-group="Applications"]');
  const reviewGroup = page.locator('[data-filter-group="Review"]');

  // Every major category starts collapsed, so the list opens on the papers.
  await expect(page.locator('.publication-filter-group button[aria-expanded="true"]')).toHaveCount(0);
  await expect(page.locator('.publication-filter-items > button')).toHaveCount(0);
  await expect(page.getByText(/^Machine Learning\s*×/)).toHaveCount(0);
  await expect(page.getByText(/^Reticular Materials\s*×/)).toHaveCount(0);
  await computationGroup.getByRole('button', { name: 'Expand Computation' }).click();
  const computationLabels = computationGroup.locator('.publication-filter-items > button');
  await expect(computationLabels.first()).toContainText('Grand Canonical Monte Carlo × 27');

  // Major categories can be expanded and selected as aggregate filters.
  await physicsGroup.getByRole('button', { name: 'Expand Physics' }).click();
  await expect(page.getByText(/^Machine Learning\s*×/)).toHaveCount(0);
  await expect(physicsGroup.getByRole('button', { name: `Adsorption × ${adsorptionCount}`, exact: true })).toBeVisible();
  await expect(page.getByText(/publications found/)).toBeVisible();
  await physicsGroup.getByRole('button', { name: 'Collapse Physics' }).click();

  // A major category opens all of its middle and detailed categories at once.
  await applicationGroup.getByRole('button', { name: 'Expand Applications' }).click();
  await expect(applicationGroup.locator('.publication-filter-section-title')).toHaveText(['−Separation', '−Catalysis', '−Energy Storage', '−Other']);
  await expect(applicationGroup.getByText(/^Xylene Isomer\s*×\s*1$/)).toBeVisible();
  await expect(applicationGroup.getByText(/^Hydrogen\s*×\s*4$/)).toBeVisible();
  const separationSection = applicationGroup.locator('[data-filter-section="Separation"]');
  await separationSection.getByRole('button', { name: 'Collapse Separation' }).click();
  await expect(applicationGroup.getByText(/^Xylene Isomer\s*×/)).toHaveCount(0);
  await separationSection.getByRole('button', { name: 'Expand Separation' }).click();
  await expect(applicationGroup.getByText(/^Xylene Isomer\s*×\s*1$/)).toBeVisible();
  await expect(applicationGroup.getByText(/^Catalysis\s*×/)).toHaveCount(0);
  await expect(page.getByText(/publications found/)).toBeVisible();
  await separationSection.getByRole('button', { name: 'Collapse Separation' }).click();

  // Review has no redundant Review × 6 label; its topic filters appear on expand.
  await expect(reviewGroup.getByText(/^Review\s*×/)).toHaveCount(0);
  await reviewGroup.getByRole('button', { name: 'Expand Review' }).click();
  await expect(reviewGroup.getByText(/^Applications\s*×\s*2$/)).toBeVisible();

  await computationGroup.getByRole('button', { name: 'Expand Computation' }).click();
  const dft = page.getByText(/^Density Functional Theory\s*×/).first();
  await expect(dft).toBeVisible();
  const scholarLink = page.getByTitle('Google Scholar');
  const publicationSearch = page.getByPlaceholder(/Search publications/);
  await expect(scholarLink.locator('xpath=following-sibling::input')).toHaveCount(1);
  await dft.click();
  await expect(page.getByText(/publications found/)).toBeVisible();
  await dft.click();
  await publicationSearch.fill('PACMAN');
  await expect(page.getByText(/PACMAN: A Robust Partial Atomic Charge/)).toBeVisible();
});

test('homepage shows three latest publications and three news items', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'load' });
  await expect(page.getByText('Latest publications', { exact: true })).toBeVisible();
  await expect(page.locator('[data-home-publication]')).toHaveCount(3);
  await expect(page.locator('[data-home-news]')).toHaveCount(3);
  await expect(page.locator('[data-home-publication] publication-metrics')).toHaveCount(3);
  await expect(page.getByRole('button', { name: /rotation/i })).toHaveCount(1);
});

test('research interests appear only in the professor profile', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: 'Research Interests', exact: true })).toHaveCount(0);
  await expect(page.locator('[data-screen-label="Research"]')).toHaveCount(0);
  await page.goto('/People.dc.html', { waitUntil: 'load' });
  await expect(page.locator('[data-professor-interests] li')).toHaveText(['Computation', 'Artificial Intelligence', 'Materials', 'Chemical Separation']);
});

test('graduate program data is rendered without duplicate education text', async ({ page }) => {
  await page.goto('/People.dc.html', { waitUntil: 'load' });
  await expect(page.locator('#a-taekgi')).toContainText('B.S./M.S. Program in Chemical Engineering');
  await expect(page.getByText("Master's Program, Graduate School of Data Science", { exact: true })).toBeVisible();
  await expect(page.getByText('Graduate School of Data Science, Pusan National University 데이터사이언스 전문대학원')).toHaveCount(0);
});


test('Fall 2027 graduate openings are PhD only and postdoctoral recruiting is open', async ({ page }) => {
  await page.goto('/Join%20Us.dc.html', { waitUntil: 'load' });
  const graduate = page.getByRole('heading', { level: 4, name: 'Graduate students Open', exact: true });
  await expect(graduate).toBeVisible();
  await expect(graduate.locator('..').getByText('Fall 2027 · 2 positions · PhD only', { exact: true })).toBeVisible();
  const interns = page.getByRole('heading', { level: 4, name: 'Undergraduate interns Closed', exact: true });
  await expect(interns).toBeVisible();
  await expect(interns.locator('..').getByText('No openings at this time.', { exact: true })).toBeVisible();
  const postdocHeading = page.getByRole('heading', { level: 4, name: 'Postdoctoral researchers Open', exact: true });
  await expect(postdocHeading).toBeVisible();
  const postdocOpening = postdocHeading.locator('..');
  await expect(postdocOpening).toContainText('experimental or computational research');
  await expect(postdocOpening).toContainText('PhD less than two years before applying');
  await expect(page.getByText(/To apply, email Prof\. Chung/)).toBeVisible();
  await expect(page.getByText('2 Busandaehak-ro 63beon-gil, Geumjeong-gu, Busan', { exact: true })).toBeVisible();
  await expect(page.getByText('Student office · Engineering Building 7, Room 302', { exact: true })).toBeVisible();
  const professorOfficeAddress = page.getByText("Professor's office · Engineering Building 7 Annex, Room 201", { exact: true });
  await expect(professorOfficeAddress).toBeVisible();
  await expect(professorOfficeAddress.locator('xpath=ancestor::a')).toHaveCount(0);
  await expect(page.getByText("Professor's office · +82 51 510 3757", { exact: true })).toBeVisible();
  await expect(page.getByText('Student office · +82 51 510 3082', { exact: true })).toBeVisible();
  await expect(page.getByText('drygchung AT pusan DOT ac DOT kr').first()).toBeVisible();
  await expect(page.getByText('Email Prof. Chung', { exact: true })).toBeVisible();
  await expect(page.locator('[data-prof-email]')).toHaveCount(2);
  await expect(page.locator('[data-prof-email]').first()).toHaveAttribute('href', /^mailto:/);
});


test('quantum language, Baek focus, and audited review taxonomy are rendered', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'load' });
  await expect(page.getByText(/quantum and atomistic simulations/)).toBeVisible();
  for (const keyword of ['quantum and atomistic simulations', 'statistical mechanics', 'curated data', 'superintelligence']) {
    await expect(page.locator('.home-hero-intro')).toContainText(keyword);
  }
  await page.goto('/People.dc.html', { waitUntil: 'load' });
  const baek = page.locator('#m-baek');
  await expect(baek.getByText('Machine learning & data', { exact: true })).toBeVisible();
  await expect(baek.getByText('Atomistic modeling', { exact: true })).toHaveCount(0);

  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  await page.getByPlaceholder(/Search publications/).fill('Surface area determination');
  const jpcc = page.locator('[data-publication-no="19"]');
  await expect(jpcc).toBeVisible();
  await expect(jpcc.getByText('Review', { exact: true })).toHaveCount(0);
  await expect(jpcc.getByText('Grand Canonical Monte Carlo', { exact: true })).toBeVisible();
  await expect(jpcc.getByText('Reticular Materials', { exact: true })).toBeVisible();
  await expect(jpcc.getByText('Carbons', { exact: true })).toBeVisible();
});

test('lab statistics render from the local snapshot and remain usable through tablet and 320px widths', async ({ page, request }) => {
  const externalDataRequests = [];
  page.on('request', webRequest => {
    if (/api\.crossref\.org|api\.semanticscholar\.org|api\.openalex\.org|serpapi\.com|scholar\.google\.com/i.test(webRequest.url())) {
      externalDataRequests.push(webRequest.url());
    }
  });
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  expect(snapshotResponse.ok()).toBe(true);
  const snapshot = await snapshotResponse.json();
  const expectedFacts = deriveFeedPublicationFacts(await readFeedPublications(request));
  expect(snapshot.publications.total).toBe(expectedFacts.total);
  expect(snapshot.publications.articles).toBe(expectedFacts.articles);
  expect(snapshot.publications.reviews).toBe(expectedFacts.reviews);
  expect(snapshot.publications.firstYear).toBe(expectedFacts.firstYear);
  expect(snapshot.publications.lastPublicationYear).toBe(expectedFacts.lastPublicationYear);
  expect(snapshot.publications.lastYear).toBe(expectedFacts.lastYear);
  expect(snapshot.publications.currentYearPartial).toBe(true);
  expect(snapshot.publications.byYear).toEqual(expectedFacts.byYear);
  expect(snapshot.journals.groups).toEqual(expectedFacts.journalGroups);

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  await expect(page.getByRole('heading', { level: 1, name: /Lab Statistics/ })).toBeVisible();
  const summaryCards = page.locator('.statistics-summary-card');
  await expect(summaryCards).toHaveCount(3);
  await expect(summaryCards.nth(0)).toContainText(snapshot.publications.total.toLocaleString('en-US'));
  await expect(summaryCards.nth(2)).toContainText(snapshot.team.total.toLocaleString('en-US'));
  await expect(page.locator('[data-publications-by-year] .statistics-bar-row')).toHaveCount(snapshot.publications.byYear.length);
  const currentYearRow = page.locator('[data-publications-by-year] .statistics-bar-row')
    .filter({ hasText: String(expectedFacts.currentYear) });
  await expect(currentYearRow).toContainText('YTD');
  const journalHighlights = expectedFacts.journalGroups.filter(group => group.count >= 2);
  const expectedHighlights = journalHighlights.length
    ? journalHighlights
    : expectedFacts.journalGroups.slice(0, 10);
  await expect(page.locator(
    '[data-journal-distribution] [data-journal-highlights] .statistics-journal-row'
  )).toHaveCount(expectedHighlights.length);
  await expect(page.locator('[data-research-footprint] .statistics-bar-row')).toHaveCount(snapshot.researchAreas.groups.length);
  await expect(page.locator('[data-citation-source-card]')).toHaveCount(snapshot.citations.sources.length);
  for (const source of snapshot.citations.sources) {
    const annualTotal = source.countsByYear.reduce((sum, point) => sum + point.count, 0);
    const sourceCard = page.locator('[data-citation-source-card]').filter({ hasText: source.label });
    await expect(sourceCard.locator('.statistics-source-status')).toHaveAttribute('data-status', source.status);
    await expect(sourceCard).toContainText(source.provider);
    if (source.countsByYear.length) {
      expect(source.history.annualTotal).toBe(annualTotal);
      expect(source.history.reconciliationDelta).toBe(source.total - annualTotal);
      expect(source.cumulativeCountsByYear.at(-1).count).toBe(annualTotal);
      await expect(sourceCard.locator('.statistics-source-history')).toHaveAttribute(
        'data-history-status',
        source.history.status
      );
    } else {
      expect(source.history.status).toBe('unavailable');
      await expect(sourceCard).toContainText('provider supplied no annual series');
    }
  }
  for (const source of snapshot.citations.sources.filter(source =>
    source.total !== null
      && source.matched !== null
      && source.matched < source.publicationTotal
  )) {
    const sourceCard = page.locator('[data-citation-source-card]').filter({ hasText: source.label });
    await expect(sourceCard.locator('[data-status]')).toHaveAttribute('data-status', 'partial');
    await expect(sourceCard).toContainText('Partial coverage');
    await expect(sourceCard).toContainText('displayed total covers matched records only');
  }
  await expect(page.locator('[data-coauthor-network] .statistics-network-node')).toHaveCount(snapshot.coauthors.nodes.length);
  await expect(page.locator('[data-coauthor-network] .statistics-network-line')).toHaveCount(snapshot.coauthors.edges.length);
  await expect(page.locator('[data-team-composition] .statistics-bar-row')).toHaveCount(snapshot.team.groups.length);

  const sourceWithHistory = snapshot.citations.sources.find(source => source.countsByYear.length > 0);
  expect(sourceWithHistory).toBeTruthy();
  await page.selectOption('#citation-source-select', sourceWithHistory.id);
  await expect(page.getByRole('heading', { level: 3, name: 'Annual citation history' })).toBeVisible();
  await expect(page.locator('[data-citation-trend] .statistics-bar-row').first()).toBeVisible();
  await page.selectOption('#citation-mode-select', 'cumulative');
  await expect(page.getByRole('heading', { level: 3, name: 'Cumulative citation history' })).toBeVisible();
  const cumulativeRows = page.locator('[data-citation-trend] .statistics-bar-row');
  await expect(cumulativeRows).toHaveCount(sourceWithHistory.cumulativeCountsByYear.length);
  await expect(cumulativeRows.last().locator('.statistics-bar-value')).toHaveText(
    sourceWithHistory.history.annualTotal.toLocaleString('en-US')
  );
  await expect(page.locator('[data-citation-history-note]')).toHaveAttribute(
    'data-history-status',
    sourceWithHistory.history.status
  );
  if (sourceWithHistory.history.unassignedCount > 0) {
    await expect(page.locator('[data-citation-history-note]')).toContainText(
      `${sourceWithHistory.history.unassignedCount.toLocaleString('en-US')} citation`
    );
    await expect(page.locator('[data-citation-history-note]')).toContainText(
      'not placed into any annual or cumulative chart year'
    );
  }
  await page.getByText('View publication counts as a table', { exact: true }).click();
  const publicationTable = page.getByRole('table', { name: 'Annual publication counts' });
  await expect(publicationTable).toBeVisible();
  await expect(publicationTable.getByRole('row', {
    name: new RegExp(`^${expectedFacts.currentYear}\\s+YTD\\s+`)
  })).toBeVisible();

  const topCollaborators = page.locator('[data-top-collaborators]');
  for (const width of [768, 601, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(topCollaborators).toBeVisible();
    await expect(topCollaborators.locator('.statistics-collaborator-row').first()).toBeVisible();
    expect(await topCollaborators.locator('.statistics-collaborator-row').count()).toBeLessThanOrEqual(8);
    await expect(page.locator('[data-coauthor-network] .statistics-network-canvas')).toBeHidden();
    await expect(page.locator('[data-coauthor-network] .statistics-network-legend')).toBeHidden();
    await expect(page.locator('[data-coauthor-network] .statistics-network-label').first()).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    ).toBeLessThanOrEqual(0);
  }
  expect(externalDataRequests).toEqual([]);
});

test('statistics bar values appear on hover and keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });

  for (const selector of [
    '[data-publications-by-year] .statistics-bar-row',
    '[data-journal-distribution] .statistics-bar-row',
    '[data-research-footprint] .statistics-bar-row',
    '[data-citation-trend] .statistics-bar-row',
    '[data-team-composition] .statistics-bar-row'
  ]) {
    const row = page.locator(selector).first();
    await expect(row).toBeVisible();
    await expect(row).toHaveAttribute('tabindex', '0');
  }

  const row = page.locator('[data-publications-by-year] .statistics-bar-row').first();
  const value = row.locator('.statistics-bar-value');
  await expect(value).not.toHaveText('');
  expect(await value.evaluate((node) => getComputedStyle(node).opacity)).toBe('0');

  await row.hover();
  await expect.poll(
    () => value.evaluate((node) => getComputedStyle(node).opacity)
  ).toBe('1');

  await page.mouse.move(0, 0);
  await expect.poll(
    () => value.evaluate((node) => getComputedStyle(node).opacity)
  ).toBe('0');
  await row.focus();
  await expect.poll(
    () => value.evaluate((node) => getComputedStyle(node).opacity)
  ).toBe('1');
});

test.describe('touch statistics values', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 }
  });

  test('bar values remain visible without hover on touch screens', async ({ page }) => {
    await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
    for (const selector of [
      '[data-publications-by-year] .statistics-bar-row',
      '[data-journal-distribution] .statistics-bar-row',
      '[data-research-footprint] .statistics-bar-row',
      '[data-citation-trend] .statistics-bar-row',
      '[data-team-composition] .statistics-bar-row',
      '[data-top-collaborators] .statistics-bar-row'
    ]) {
      const row = page.locator(selector).first();
      await expect(row).toBeVisible();
      await expect(row).toHaveAttribute('tabindex', '0');
      expect(
        await row.locator('.statistics-bar-value').evaluate(node => getComputedStyle(node).opacity)
      ).toBe('1');
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    ).toBeLessThanOrEqual(0);
  });
});

test('coauthor network uses stable bounded force-directed coordinates instead of fixed rings', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  expect(snapshotResponse.ok()).toBe(true);
  const snapshot = await snapshotResponse.json();

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  const network = page.locator('[data-coauthor-network] .statistics-network-canvas');
  await expect(network).toBeVisible();
  await expect(network).toHaveAttribute('viewBox', '0 0 1000 680');
  await expect(network).toHaveAttribute('data-force-layout', 'deterministic-force-v1');
  const networkBox = await network.boundingBox();
  const sectionBox = await page.locator('[data-coauthor-network]').boundingBox();
  expect(networkBox).toBeTruthy();
  expect(sectionBox).toBeTruthy();
  expect(networkBox.width).toBeLessThanOrEqual(770);
  expect(Math.abs(
    (networkBox.x + networkBox.width / 2) - (sectionBox.x + sectionBox.width / 2)
  )).toBeLessThanOrEqual(2);

  const readCoordinates = () => page.locator(
    '[data-coauthor-network] .statistics-network-node-group'
  ).evaluateAll(groups => groups.map(group => ({
    id: group.getAttribute('data-node-id'),
    x: Number(group.getAttribute('data-node-x')),
    y: Number(group.getAttribute('data-node-y')),
    radius: Number(group.getAttribute('data-node-radius')),
    labelY: Number(group.getAttribute('data-label-y')),
    focal: group.getAttribute('data-focal') === 'true'
  })));

  const firstCoordinates = await readCoordinates();
  expect(firstCoordinates).toHaveLength(snapshot.coauthors.nodes.length);
  const focal = firstCoordinates.find(node => node.focal);
  expect(focal).toMatchObject({ x: 500, y: 340 });

  for (const node of firstCoordinates) {
    expect(node.x - 77).toBeGreaterThanOrEqual(0);
    expect(node.x + 77).toBeLessThanOrEqual(1000);
    expect(node.y - node.radius).toBeGreaterThanOrEqual(0);
    expect(node.y + node.radius).toBeLessThanOrEqual(680);
    expect(node.y + node.labelY).toBeGreaterThanOrEqual(0);
    expect(node.y + node.labelY + 18).toBeLessThanOrEqual(680);
  }
  const collaboratorRadii = firstCoordinates
    .filter(node => !node.focal)
    .map(node => Math.hypot(node.x - focal.x, node.y - focal.y));
  expect(new Set(collaboratorRadii.map(radius => Math.round(radius))).size).toBeGreaterThan(2);
  expect(
    collaboratorRadii.every(radius =>
      Math.abs(radius - 170) < 0.5 || Math.abs(radius - 280) < 0.5
    )
  ).toBe(false);

  const edgeCoordinates = await page.locator(
    '[data-coauthor-network] .statistics-network-line'
  ).evaluateAll(lines => lines.map(line =>
    ['x1', 'y1', 'x2', 'y2'].map(attribute => Number(line.getAttribute(attribute)))
  ));
  expect(edgeCoordinates).toHaveLength(snapshot.coauthors.edges.length);
  for (const coordinates of edgeCoordinates) {
    expect(coordinates.every(Number.isFinite)).toBe(true);
    expect(coordinates[0]).toBeGreaterThanOrEqual(0);
    expect(coordinates[0]).toBeLessThanOrEqual(1000);
    expect(coordinates[1]).toBeGreaterThanOrEqual(0);
    expect(coordinates[1]).toBeLessThanOrEqual(680);
    expect(coordinates[2]).toBeGreaterThanOrEqual(0);
    expect(coordinates[2]).toBeLessThanOrEqual(1000);
    expect(coordinates[3]).toBeGreaterThanOrEqual(0);
    expect(coordinates[3]).toBeLessThanOrEqual(680);
  }

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator(
    '[data-coauthor-network] .statistics-network-node-group'
  )).toHaveCount(firstCoordinates.length);
  expect(await readCoordinates()).toEqual(firstCoordinates);

  await page.setViewportSize({ width: 320, height: 900 });
  await expect(network).toBeHidden();
  await expect(page.locator('[data-coauthor-network] [data-top-collaborators]')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  ).toBeLessThanOrEqual(0);
});

test('lab statistics disclose an unassigned provider-year delta without moving it into a chart year', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  expect(snapshotResponse.ok()).toBe(true);
  const snapshot = await snapshotResponse.json();
  const openAlex = snapshot.citations.sources.find(source => source.id === 'openAlex');
  expect(openAlex).toBeTruthy();
  openAlex.total = 5700;
  openAlex.countsByYear = [
    { year: 2024, count: 2800 },
    { year: 2025, count: 2899 }
  ];
  openAlex.cumulativeCountsByYear = [
    { year: 2024, count: 2800 },
    { year: 2025, count: 5699 }
  ];
  openAlex.history = {
    status: 'partial',
    annualTotal: 5699,
    reportedTotal: 5700,
    reconciliationDelta: 1,
    unassignedCount: 1,
    excessAnnualCount: 0,
    reason: 'provider-total-includes-citations-without-assigned-year'
  };

  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }));
  await page.goto('/Statistics.dc.html', { waitUntil: 'domcontentloaded' });
  await page.selectOption('#citation-source-select', 'openAlex');

  const openAlexCard = page.locator('[data-citation-source-card]').filter({ hasText: 'OpenAlex' });
  await expect(openAlexCard.locator('.statistics-source-total')).toHaveText('5,700');
  await expect(openAlexCard.locator('.statistics-source-history')).toContainText(
    '5,699 of 5,700 citations assigned to a year; 1 unassigned'
  );

  await page.selectOption('#citation-mode-select', 'annual');
  const annualValues = await page.locator(
    '[data-citation-trend] .statistics-bar-value'
  ).allTextContents();
  expect(annualValues).toEqual(['2,800', '2,899']);

  await page.selectOption('#citation-mode-select', 'cumulative');
  const cumulativeValues = await page.locator(
    '[data-citation-trend] .statistics-bar-value'
  ).allTextContents();
  expect(cumulativeValues).toEqual(['2,800', '5,699']);
  await expect(page.locator('[data-citation-history-note]')).toContainText(
    '1 citation has no provider-assigned year'
  );
  await expect(page.locator('[data-citation-history-note]')).toContainText(
    'not placed into any annual or cumulative chart year'
  );
});

test('lab statistics keep YTD on the declared partial year when a future publication is present', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  expect(snapshotResponse.ok()).toBe(true);
  const snapshot = await snapshotResponse.json();
  const reportingPoint = snapshot.publications.byYear.find(point => point.partial === true);
  expect(reportingPoint).toBeTruthy();
  const reportingYear = reportingPoint.year;
  const futureYear = Math.max(
    reportingYear + 1,
    ...snapshot.publications.byYear.map(point => point.year + 1)
  );
  snapshot.publications.byYear.push({ year: futureYear, count: 1, partial: false });
  snapshot.publications.lastPublicationYear = futureYear;
  snapshot.publications.lastYear = futureYear;
  delete snapshot.publications.currentYear;

  const sourceWithHistory = snapshot.citations.sources.find(source => source.countsByYear.length > 0);
  expect(sourceWithHistory).toBeTruthy();
  sourceWithHistory.countsByYear = [
    ...sourceWithHistory.countsByYear.filter(point => point.year !== futureYear),
    { year: futureYear, count: 1 }
  ];

  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }));
  await page.goto('/Statistics.dc.html', { waitUntil: 'domcontentloaded' });

  await expect(page.locator(
    `[data-publications-by-year] .statistics-bar-row[aria-label^="${reportingYear} YTD:"]`
  )).toHaveCount(1);
  const futurePublicationRow = page.locator(
    `[data-publications-by-year] .statistics-bar-row[aria-label^="${futureYear}:"]`
  );
  await expect(futurePublicationRow).toBeVisible();
  await expect(futurePublicationRow).not.toContainText('YTD');

  await page.selectOption('#citation-source-select', sourceWithHistory.id);
  await expect(page.locator(
    `[data-citation-trend] .statistics-bar-row[aria-label^="${reportingYear} YTD:"]`
  )).toHaveCount(1);
  const futureCitationRow = page.locator(
    `[data-citation-trend] .statistics-bar-row[aria-label^="${futureYear}:"]`
  );
  await expect(futureCitationRow).toBeVisible();
  await expect(futureCitationRow).not.toContainText('YTD');
});

test('lab statistics expose journal, coauthor, h-index, and impact-factor evidence transparently', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  expect(snapshotResponse.ok()).toBe(true);
  const snapshot = await snapshotResponse.json();
  const expectedFacts = deriveFeedPublicationFacts(await readFeedPublications(request));

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });

  const journalSection = page.locator('[data-journal-distribution]');
  await expect(journalSection).toContainText(`${snapshot.journals.distinctCount.toLocaleString('en-US')} distinct journals`);
  const recurringJournals = expectedFacts.journalGroups.filter(group => group.count >= 2);
  const expectedHighlights = recurringJournals.length
    ? recurringJournals
    : expectedFacts.journalGroups.slice(0, 10);
  const journalBars = journalSection.locator(
    '[data-journal-highlights] .statistics-journal-row'
  );
  await expect(journalBars).toHaveCount(expectedHighlights.length);
  if (expectedHighlights.length < expectedFacts.journalGroups.length) {
    expect(await journalBars.count()).toBeLessThan(expectedFacts.journalGroups.length);
  }
  await journalSection.getByText('View journal counts as a table', { exact: true }).click();
  const journalTable = page.getByRole('table', { name: 'Publications by journal' });
  await expect(journalTable).toBeVisible();
  const journalRows = journalTable.locator('[role="rowgroup"]').nth(1).getByRole('row');
  await expect(journalRows).toHaveCount(expectedFacts.journalGroups.length);
  const renderedJournals = await journalRows.evaluateAll(rows => rows.map(row => {
    const cells = row.querySelectorAll('[role="rowheader"],[role="cell"]');
    return { name: cells[0].textContent.trim(), count: Number(cells[1].textContent.trim()) };
  }));
  expect(renderedJournals.sort((left, right) => comparePublicText(left.name, right.name))).toEqual(
    [...expectedFacts.journalGroups].sort((left, right) => comparePublicText(left.name, right.name))
  );

  const networkSection = page.locator('[data-coauthor-network]');
  const networkSvg = networkSection.getByRole('img', {
    name: 'Selected coauthor network from the public publication catalog'
  });
  await expect(networkSvg).toBeVisible();
  await expect(networkSection).toContainText(`Showing ${snapshot.coauthors.displayedAuthors.toLocaleString('en-US')} of ${snapshot.coauthors.totalAuthors.toLocaleString('en-US')}`);
  await expect(networkSection).toContainText(/not citation impact/i);
  await networkSection.getByText('View the displayed coauthor network as tables', { exact: true }).click();
  const authorTable = page.getByRole('table', { name: 'Authors displayed in the coauthor network' });
  const edgeTable = page.getByRole('table', { name: 'Displayed coauthorship links' });
  await expect(authorTable).toBeVisible();
  await expect(authorTable.locator('[role="rowgroup"]').nth(1).getByRole('row')).toHaveCount(snapshot.coauthors.nodes.length);
  await expect(edgeTable.locator('[role="rowgroup"]').nth(1).getByRole('row')).toHaveCount(snapshot.coauthors.edges.length);

  const hIndexCard = page.locator('[data-h-index-status]');
  if (['ok', 'stale', 'partial'].includes(snapshot.metrics.hIndex.status)) {
    await expect(hIndexCard).toHaveAttribute('data-h-index-status', snapshot.metrics.hIndex.status);
    await expect(hIndexCard.locator('.statistics-metric-value')).toHaveText(snapshot.metrics.hIndex.value.toLocaleString('en-US'));
    await expect(hIndexCard).toContainText(snapshot.metrics.hIndex.source);
    await expect(hIndexCard).toContainText(snapshot.metrics.hIndex.provider);
    await expect(hIndexCard).toContainText(snapshot.metrics.hIndex.method);
    if (snapshot.metrics.hIndex.matched !== null) {
      await expect(hIndexCard).toContainText(
        `${snapshot.metrics.hIndex.matched.toLocaleString('en-US')} of ${snapshot.metrics.hIndex.publicationTotal.toLocaleString('en-US')}`
      );
    }
  } else {
    await expect(hIndexCard).toHaveAttribute('data-h-index-status', 'unavailable');
    await expect(hIndexCard.locator('.statistics-metric-value')).toHaveText('\u2014');
    await expect(hIndexCard).toContainText(/does not include a verified h-index value/i);
    await expect(hIndexCard).toContainText(snapshot.metrics.hIndex.reason);
  }

  const impactFactorCard = page.locator('[data-impact-factor-status]');
  await expect(impactFactorCard).toHaveAttribute('data-impact-factor-status', snapshot.impactFactors.status);
  if (['ok', 'partial'].includes(snapshot.impactFactors.status)) {
    await expect(impactFactorCard.locator('.statistics-metric-value')).toHaveText(
      snapshot.impactFactors.total.toLocaleString('en-US', { maximumFractionDigits: 2 })
    );
    await expect(impactFactorCard).toContainText(snapshot.impactFactors.source);
    await expect(impactFactorCard).toContainText(snapshot.impactFactors.edition);
    await expect(impactFactorCard).toContainText(
      `${snapshot.impactFactors.coveredPublications.toLocaleString('en-US')} of ${snapshot.impactFactors.publicationTotal.toLocaleString('en-US')}`
    );
  } else {
    await expect(impactFactorCard.locator('.statistics-metric-value')).toHaveText('\u2014');
    await expect(impactFactorCard).toContainText(snapshot.impactFactors.reason);
    await expect(impactFactorCard).toContainText(/not counted as zero/i);
  }
});

test('lab statistics render a verified Google Scholar h-index when the snapshot provides one', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  const snapshot = await snapshotResponse.json();
  snapshot.metrics.hIndex = {
    status: 'ok',
    value: 37,
    since: 24,
    sinceYear: 2021,
    source: 'Google Scholar',
    provider: 'Google Scholar author profile',
    reason: null,
    updatedAt: '2026-07-30T00:00:00.000Z',
    matched: null,
    publicationTotal: snapshot.publications.total,
    method: 'Reported by the Google Scholar author profile.',
    profileUrl: 'https://scholar.google.com/citations?user=q-UUrywAAAAJ&hl=en'
  };
  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }));

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  const card = page.locator('[data-h-index-status]');
  await expect(card).toHaveAttribute('data-h-index-status', 'ok');
  await expect(card.locator('.statistics-metric-value')).toHaveText('37');
  await expect(card).toContainText('since 2021: 24');
  await expect(card).toContainText('Reported by the Google Scholar author profile.');
  await expect(card.getByRole('link', { name: 'Open Google Scholar profile' })).toHaveAttribute('href', snapshot.metrics.hIndex.profileUrl);
});

test('lab statistics keep a stale h-index visible with its source and method', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  const snapshot = await snapshotResponse.json();
  snapshot.metrics.hIndex = {
    status: 'stale',
    value: 37,
    since: 24,
    sinceYear: 2021,
    source: 'Google Scholar',
    provider: 'Legacy manual Google Scholar profile snapshot',
    reason: 'The latest provider refresh was unavailable.',
    updatedAt: '2026-06-15T00:00:00.000Z',
    matched: null,
    publicationTotal: snapshot.publications.total,
    method: 'Reported by the Google Scholar author profile.',
    profileUrl: 'https://scholar.google.com/citations?user=q-UUrywAAAAJ&hl=en'
  };
  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }));

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  const card = page.locator('[data-h-index-status]');
  await expect(card).toHaveAttribute('data-h-index-status', 'stale');
  await expect(card.locator('.statistics-metric-value')).toHaveText('37');
  await expect(card.locator('.statistics-metric-status')).toContainText('Using last available snapshot');
  await expect(card).toContainText('Google Scholar');
  await expect(card).toContainText('Legacy manual Google Scholar profile snapshot');
  await expect(card).toContainText('Reported by the Google Scholar author profile.');
  await expect(card).toContainText('The latest provider refresh was unavailable.');
});

test('lab statistics label a partial OpenAlex catalogue h-index and its coverage', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  const snapshot = await snapshotResponse.json();
  snapshot.metrics.hIndex = {
    status: 'partial',
    value: 31,
    since: null,
    sinceYear: null,
    source: 'OpenAlex',
    provider: 'OpenAlex API',
    reason: 'One catalogue publication did not have a usable OpenAlex citation count.',
    updatedAt: '2026-07-30T00:00:00.000Z',
    matched: snapshot.publications.total - 1,
    publicationTotal: snapshot.publications.total,
    method: 'Derived from per-publication OpenAlex citation counts for the curated DOI catalogue.'
  };
  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }));

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  const card = page.locator('[data-h-index-status]');
  await expect(card).toHaveAttribute('data-h-index-status', 'partial');
  await expect(card.locator('.statistics-metric-value')).toHaveText('31');
  await expect(card.locator('.statistics-metric-status')).toContainText('Partial coverage');
  await expect(card).toContainText('OpenAlex');
  await expect(card).toContainText('curated DOI catalogue');
  await expect(card).toContainText(
    `${(snapshot.publications.total - 1).toLocaleString('en-US')} of ${snapshot.publications.total.toLocaleString('en-US')}`
  );
});

test('lab statistics show licensed aggregate JIF provenance without raw records', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  const snapshot = await snapshotResponse.json();
  snapshot.impactFactors = {
    status: 'partial',
    metric: 'Journal Impact Factor',
    total: 123.45,
    coveredPublications: snapshot.publications.total - 1,
    publicationTotal: snapshot.publications.total,
    source: 'Clarivate Journal Citation Reports',
    edition: '2025 JCR edition',
    licenseConfirmed: true,
    aggregatePublicationAuthorized: true,
    updatedAt: '2026-07-30T00:00:00.000Z',
    reason: 'One catalogue publication has no licensed JIF match.'
  };
  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }));

  await page.goto('/Statistics.dc.html', { waitUntil: 'domcontentloaded' });
  const card = page.locator('[data-impact-factor-status]');
  await expect(card).toHaveAttribute('data-impact-factor-status', 'partial');
  await expect(card.locator('.statistics-metric-value')).toHaveText('123.45');
  await expect(card).toContainText(
    `${(snapshot.publications.total - 1).toLocaleString('en-US')} of ${snapshot.publications.total.toLocaleString('en-US')}`
  );
  const provenance = card.locator('[data-impact-factor-provenance]');
  await expect(provenance).toContainText('Metric: Journal Impact Factor');
  await expect(provenance).toContainText('Source: Clarivate Journal Citation Reports');
  await expect(provenance).toContainText('Edition: 2025 JCR edition');
  await expect(provenance).toContainText(/aggregate publication display authorized/i);
  await expect(card).toContainText(/Formula: sum the licensed journal-level JIF/i);
  await expect(card).toContainText(/Missing matches are excluded, not counted as zero/i);
  await expect(card).toContainText(/not a measure of an individual article's or researcher's quality/i);
  expect(JSON.stringify(snapshot.impactFactors)).not.toMatch(/factorsByDoi|10\.\d{4,9}\//i);
});

test('lab statistics fail closed when previous-year JCR standing is not authorized', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  const snapshot = await snapshotResponse.json();

  expect(snapshot.journalStanding.status).toBe('unavailable');
  expect(snapshot.journalStanding.bands).toEqual([]);
  expect(snapshot.journalStanding.aggregateRankingDisplayAuthorized).toBe(false);
  expect(JSON.stringify(snapshot.journalStanding)).not.toMatch(
    /10\.\d{4,9}\/|rankingsByDoi|jcrYear|categoryTotal|jifPercentile/i
  );

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  const section = page.locator('[data-journal-standing]');
  await expect(section).toHaveAttribute('data-journal-standing-status', 'unavailable');
  await expect(section.locator('[data-journal-standing-bars]')).toHaveCount(0);
  await expect(section.locator('[data-journal-standing-unavailable]')).toContainText(
    snapshot.journalStanding.reason
  );
  await expect(section).toContainText(/publication-year or current JCR percentiles and quartiles cannot replace unavailable year/i);
});

test('lab statistics render authorized exclusive previous-year JCR standing bands', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  const snapshot = await snapshotResponse.json();
  const publicationTotal = snapshot.publications.total;
  const coveredPublications = 7;
  snapshot.journalStanding = {
    status: 'partial',
    publicationTotal,
    coveredPublications,
    unavailablePublications: publicationTotal - coveredPublications,
    bands: [
      { id: 'top1', label: 'Top 1%', count: 1 },
      { id: 'top5', label: 'Top 5%', count: 1 },
      { id: 'top10', label: 'Top 10%', count: 1 },
      { id: 'otherQ1', label: 'Other Q1', count: 1 },
      { id: 'q2', label: 'Q2', count: 1 },
      { id: 'q3', label: 'Q3', count: 1 },
      { id: 'q4', label: 'Q4', count: 1 },
      {
        id: 'unavailable',
        label: 'Unavailable',
        count: publicationTotal - coveredPublications
      }
    ],
    source: 'Clarivate Journal Citation Reports',
    edition: 'Historical JCR data through 2025',
    licenseConfirmed: true,
    aggregatePublicationAuthorized: true,
    aggregateRankingDisplayAuthorized: true,
    updatedAt: '2026-07-30T00:00:00.000Z',
    authorizationReference: 'Public aggregate permission 2026-001',
    authorizationDate: '2026-07-29',
    yearBasis: 'Previous-year JCR: publication year Y uses JCR year Y-1.',
    reason: `Partial coverage: ${coveredPublications} of ${publicationTotal} catalogue publications have an authorized previous-year JCR ranking; ${publicationTotal - coveredPublications} are unavailable and no publication-year or current JCR data are substituted.`
  };
  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }));

  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  const section = page.locator('[data-journal-standing]');
  await expect(section).toHaveAttribute('data-journal-standing-status', 'partial');
  await expect(section.getByRole('heading', { level: 2 })).toContainText('Previous-year JCR standing');
  await expect(section).toContainText('a 2026 publication uses 2025 JCR');
  await expect(section).toContainText('a 2025 publication uses 2024 JCR');
  const rows = section.locator('[data-journal-standing-bars] .statistics-bar-row');
  await expect(rows).toHaveCount(8);
  await expect(rows.filter({ hasText: 'Top 1%' })).toContainText('1');
  await expect(rows.filter({ hasText: 'Q4' })).toContainText('1');
  await expect(rows.filter({ hasText: 'Unavailable' })).toContainText(
    (publicationTotal - coveredPublications).toLocaleString('en-US')
  );
  await expect(section).toContainText(`${coveredPublications} of ${publicationTotal}`);
  const provenance = section.locator('[data-journal-standing-provenance]');
  await expect(provenance).toContainText('Source: Clarivate Journal Citation Reports');
  await expect(provenance).toContainText('Edition: Historical JCR data through 2025');
  await expect(provenance).toContainText('permission reference Public aggregate permission 2026-001');
  await expect(provenance).toContainText(/publication year Y uses JCR year Y-1/i);
  await expect(section).toContainText(/Exclusive bands:/);
  await expect(section).toContainText(/highest supplied JIF percentile across JCR categories/i);
  await expect(section).toContainText(/JCR data matching publication year Y.*are never substituted/i);
  expect(JSON.stringify(snapshot.journalStanding)).not.toMatch(
    /10\.\d{4,9}\/|rankingsByDoi|jcrYear|categoryTotal|jifPercentile/i
  );
});

test('lab statistics explain unavailable annual history and fail safely without a snapshot', async ({ page, request }) => {
  const snapshotResponse = await request.get('/data/lab-statistics.json');
  const snapshot = await snapshotResponse.json();
  const googleScholar = snapshot.citations.sources.find(source => source.id === 'googleScholar');
  expect(googleScholar).toBeTruthy();
  googleScholar.status = 'unavailable';
  googleScholar.total = null;
  googleScholar.reason = 'The citation provider is temporarily unavailable.';
  googleScholar.countsByYear = [];
  googleScholar.cumulativeCountsByYear = [];
  googleScholar.history = {
    status: 'unavailable',
    annualTotal: null,
    reportedTotal: null,
    reconciliationDelta: null,
    unassignedCount: null,
    excessAnnualCount: null,
    reason: 'provider-year-history-unavailable'
  };

  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(snapshot)
  }), { times: 1 });
  await page.goto('/Statistics.dc.html', { waitUntil: 'load' });
  const googleScholarCard = page.locator('[data-citation-source-card]')
    .filter({ hasText: googleScholar.label });
  await expect(googleScholarCard.locator('.statistics-source-total')).toHaveText('\u2014');
  await expect(googleScholarCard.locator('.statistics-source-total')).not.toHaveText('0');
  await expect(googleScholarCard).toContainText(googleScholar.provider);
  await expect(googleScholarCard).toContainText(googleScholar.reason);
  await page.selectOption('#citation-source-select', 'googleScholar');
  await expect(page.getByText(/Annual and cumulative history are unavailable for Google Scholar/)).toBeVisible();

  await page.route('**/data/lab-statistics.json*', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: '{}'
  }));
  await page.reload({ waitUntil: 'load' });
  await expect(page.getByRole('alert')).toContainText('Statistics are temporarily unavailable.');
  await expect(page.locator('.statistics-summary-grid')).toHaveCount(0);
});

// The usual order of the tools, and the order while the tools added in December 2026
// keep the New mark (six months; see assets/site-new.js): three on 2026-12-05 and
// MixIsoBench on 2026-12-09. Tests that depend on the order fix the clock, so they
// do not change when the mark expires.
const softwareOrder = ['CoRE MOF Database', 'PACMAN', 'MOFClassifier', 'CMoNet', 'IsoMPD', 'GWP Estimator', 'RASPA3-MBX', 'AIM', 'MixIsoBench', 'SESAMI-APP'];
const recentSoftware = ['MixIsoBench', 'RASPA3-MBX', 'IsoMPD', 'CMoNet'];
const softwareNames = [...recentSoftware, ...softwareOrder.filter(name => !recentSoftware.includes(name))];
const whileNew = new Date('2026-12-10T00:00:00Z');
const homeName = (name) => (name === 'CoRE MOF Database' ? 'CoRE MOF' : name);

test('homepage icons load as decoration and software tiles describe themselves on hover', async ({ page }) => {
  await page.clock.setFixedTime(whileNew);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/index.html');
  await expect(page.locator('nav.nav a img')).toHaveCount(5);
  await expect(page.locator('[data-home-publication] img.home-row-icon')).toHaveCount(3);
  await expect(page.locator('[data-home-news] img.home-row-icon')).toHaveCount(3);
  // Each row icon names its meaning on hover, tap or pointer focus.
  const tipsOf = selector => page.locator(selector).evaluateAll(tips => tips.map(tip => tip.dataset.tip));
  const homeTips = [...await tipsOf('[data-home-publication] .home-row-tip'), ...await tipsOf('[data-home-news] .home-row-tip')];
  expect(homeTips).toHaveLength(6);
  const paperMeanings = ['Review', 'Battery and electrochemistry', 'Machine learning', 'Data curation and infrastructure', 'Reaction and catalysis', 'Adsorption and separation', 'Molecular simulation and theory'];
  const newsMeanings = ['Award', 'Group members', 'Media and announcements', 'Publication'];
  for (const tip of homeTips.slice(0, 3)) expect(paperMeanings).toContain(tip);
  for (const tip of homeTips.slice(3)) expect(newsMeanings).toContain(tip);
  const homeTip = page.locator('[data-home-news] .home-row-tip').first();
  await homeTip.scrollIntoViewIfNeeded();
  await homeTip.hover();
  expect(await homeTip.evaluate(element => getComputedStyle(element, '::after').content)).toBe(JSON.stringify(homeTips[3]));
  await page.mouse.move(0, 0);
  await expect(page.locator('footer img[src="images/icons/mascot.svg"]')).toHaveCount(1);
  await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += 400) {
      scrollTo(0, y);
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    scrollTo(0, 0);
  });
  const icons = page.locator('img[src^="images/icons/"]');
  await expect.poll(() => icons.evaluateAll(images => images
    .filter(image => !image.complete || !image.naturalWidth)
    .map(image => image.getAttribute('src')))).toEqual([]);
  expect(await icons.evaluateAll(images => images.filter(image => image.getAttribute('alt') !== '').length)).toBe(0);

  await expect(page.locator('.resource-card strong')).toHaveText(softwareNames.map(homeName));
  const tile = page.locator('.resource-card', { hasText: 'IsoMPD' });
  const description = tile.locator('.resource-tip');
  await expect(description).toHaveText('Predict isotherms from MPDs');
  await expect(description).toHaveCSS('opacity', '0');
  await tile.hover();
  await expect(description).toHaveCSS('opacity', '1');
});

test('software tiles fit one screen and reveal descriptions on hover and keyboard focus', async ({ page }) => {
  await page.clock.setFixedTime(whileNew);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/Software%20%26%20Data.dc.html');
  const tiles = page.locator('.tool-tile');
  await expect(tiles).toHaveCount(10);
  await expect(page.locator('h2.tool-tile-name')).toHaveText(softwareNames);
  const last = await tiles.last().boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(900);
  // Two rows of five tiles, and every description fits its tile.
  const rows = await tiles.evaluateAll(cards => cards.reduce((counts, card) => {
    const top = Math.round(card.getBoundingClientRect().top);
    counts[top] = (counts[top] || 0) + 1;
    return counts;
  }, {}));
  expect(Object.values(rows)).toEqual([5, 5]);
  expect(await page.locator('.tool-tile-back').evaluateAll(backs => backs.filter(back => back.scrollHeight - back.clientHeight > 1).length)).toBe(0);
  await expect(tiles.filter({ hasText: 'MixIsoBench' })).toHaveAttribute('href', 'https://chung-research-group.github.io/MixIsoBench/');

  const tile = tiles.filter({ hasText: 'PACMAN' });
  const front = tile.locator('.tool-tile-front'), back = tile.locator('.tool-tile-back');
  await expect(back).toHaveCSS('opacity', '0');
  await tile.hover();
  await expect(back).toHaveCSS('opacity', '1');
  await expect(front).toHaveCSS('opacity', '0');
  await expect(back).toContainText('partial atomic charges');
  const tileBox = await tile.boundingBox(), backBox = await back.boundingBox();
  expect(await back.evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
  expect(backBox.height).toBeLessThanOrEqual(tileBox.height + 1);
  await page.mouse.move(0, 0);
  await expect(back).toHaveCSS('opacity', '0');

  await tile.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(tile).toBeFocused();
  await expect(back).toHaveCSS('opacity', '1');
  await expect(tiles.filter({ hasText: 'RASPA3-MBX' })).toHaveAttribute('href', 'https://github.com/Chung-Research-Group/RASPA3-MBX');
});

test('IsoMPD links separately to the web app and source on desktop and mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/Software%20%26%20Data.dc.html');
  const appLink = page.getByRole('link', { name: 'Open the IsoMPD web app', exact: true });
  const sourceLink = page.locator('.tool-tile', { hasText: 'IsoMPD' });
  await expect(appLink).toBeVisible();
  await expect(appLink).toHaveAttribute('href', 'https://chung-research-group.github.io/IsoMPD/');
  await expect(sourceLink).toHaveAttribute('href', 'https://github.com/Chung-Research-Group/IsoMPD');
  expect(await appLink.evaluate(link => link.parentElement.matches('.tool-tile-shell--app') && link.parentElement.querySelector('.tool-tile') !== null && link.parentElement.closest('a') === null)).toBe(true);
  await sourceLink.hover();
  await expect(sourceLink.locator('.tool-tile-link')).toHaveText(/Source code on GitHub/);
  await appLink.focus();
  await expect(appLink).toBeFocused();

  await page.setViewportSize({ width: 390, height: 844 });
  await appLink.scrollIntoViewIfNeeded();
  await expect(appLink).toBeInViewport();
  await expect(sourceLink.locator('.tool-tile-back')).toHaveCSS('opacity', '1');
  const description = await sourceLink.locator('.tool-tile-back').boundingBox();
  const app = await appLink.boundingBox();
  expect(description.y + description.height).toBeLessThanOrEqual(app.y + 1);
});

test('software descriptions stay visible on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/Software%20%26%20Data.dc.html');
  const descriptions = page.locator('.tool-tile-desc');
  await expect(descriptions).toHaveCount(10);
  for (const index of [0, 4, 9]) {
    await descriptions.nth(index).scrollIntoViewIfNeeded();
    await expect(descriptions.nth(index)).toBeVisible();
    await expect(page.locator('.tool-tile-back').nth(index)).toHaveCSS('opacity', '1');
  }
  await expect(page.locator('.tool-hint')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('member cards sit several to a row and report each member\'s publication record', async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/People.dc.html', { waitUntil: 'load' });
  const cards = page.locator('.member-card');
  await expect(cards).toHaveCount(6);
  const tops = await cards.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)));
  const perRow = tops.reduce((rows, top) => rows.set(top, (rows.get(top) || 0) + 1), new Map());
  expect(Math.max(...perRow.values())).toBeGreaterThanOrEqual(3);

  const bibliography = (await (await request.get('/data/publication-bibliography.json')).json()).publications;
  const feed = await readFeedPublications(request);
  const authored = (family, given) => feed.filter(publication => (bibliography[String(publication.doi).toLowerCase()]?.authors || [])
    .some(author => author.family === family && author.given === given));
  const yoon = authored('Yoon', 'Sunghyun');
  expect(yoon.length).toBeGreaterThan(0);
  const record = page.locator('#m-yoon details.member-pubs');
  await expect(record.locator('summary')).toHaveText(new RegExp(`^${yoon.length} publications · \\d+ as \\(co-\\)first author$`));
  await expect(record.locator('li')).toHaveCount(yoon.length);
  await expect(record.locator('li a').first()).toHaveText(yoon[0].title);
  await expect(record.locator('li').first()).toBeHidden();
  await record.locator('summary').click();
  await expect(record.locator('li').first()).toBeVisible();

  for (const [id, family, given] of [['#m-shin', 'Shin', 'Changdon'], ['#m-saibani', 'Saibani', 'Rasa']]) {
    await expect(page.locator(`${id} details.member-pubs`)).toHaveCount(authored(family, given).length ? 1 : 0);
  }
  const taekgi = page.locator('#a-taekgi');
  await expect(page.locator('.member-card#m-lee')).toHaveCount(0);
  await expect(taekgi.locator('#m-lee')).toHaveText('Taekgi Lee');
  await expect(taekgi).toContainText('LG Electronics');
  const leePapers = authored('Lee', 'Taekgi').length;
  await expect(taekgi.locator('.alumni-pubs')).toHaveText('· ' + leePapers + ' publications');
  for (const [id, formerId, name, family, given] of [
    ['#a-pengyu', '#m-zhao', 'Pengyu Zhao', 'Zhao', 'Pengyu'],
    ['#a-thong', '#m-thong', 'Siah Thong', 'Siah', 'Thong']
  ]) {
    await expect(page.locator('.member-card' + formerId)).toHaveCount(0);
    const alumnus = page.locator(id);
    await expect(alumnus.locator(formerId)).toHaveText(name);
    await expect(alumnus).toContainText('M.S. in Chemical Engineering');
    await expect(alumnus).not.toContainText('—');
    const count = authored(family, given).length;
    if (count) await expect(alumnus.locator('.alumni-pubs')).toHaveText('· ' + count + (count === 1 ? ' publication' : ' publications'));
    else await expect(alumnus.locator('.alumni-pubs')).toHaveCount(0);
  }
  await expect(page.locator('#a-guobin .alumni-pubs')).toHaveText(new RegExp(`^· ${authored('Zhao', 'Guobin').length} publications$`));
  await expect(page.locator('#a-anjali .alumni-pubs')).toHaveText(/^· \d+ publications?$/);
});

test('publication rows carry a decorative topic icon in the number column', async ({ page, request }) => {
  const feed = await readFeedPublications(request);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  const icons = page.locator('[data-publication-no] > .publication-number > .publication-number-icon > img');
  await expect(icons).toHaveCount(feed.length);
  const sources = await icons.evaluateAll(images => images.map(image => [image.getAttribute('src'), image.getAttribute('alt')]));
  for (const [source, alt] of sources) {
    expect(source).toMatch(/^images\/icons\/topic-[a-z-]+\.svg$/);
    expect(alt).toBe('');
  }
  const review = feed.find(publication => (publication.topics || []).includes('Review'));
  await expect(page.locator(`[data-publication-no="${review.no}"] .publication-number img`)).toHaveAttribute('src', 'images/icons/topic-review.svg');
  const first = page.locator('[data-publication-no]').first();
  await first.scrollIntoViewIfNeeded();
  await expect.poll(() => first.locator('.publication-number img').evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(first.locator('.publication-number > span').first()).toHaveText(feed[0].no);

  // The icon says what it stands for on hover, tap or pointer focus.
  const reviewIcon = page.locator(`[data-publication-no="${review.no}"] .publication-number-icon`);
  await expect(reviewIcon).toHaveAttribute('data-tip', 'Review');
  await expect(reviewIcon).toHaveAttribute('tabindex', '-1');
  await reviewIcon.scrollIntoViewIfNeeded();
  await reviewIcon.hover();
  expect(await reviewIcon.evaluate(element => getComputedStyle(element, '::after').content)).toBe('"Review"');
  const battery = feed.find(publication => (publication.topics || []).includes('Secondary Battery'));
  await expect(page.locator(`[data-publication-no="${battery.no}"] .publication-number-icon`)).toHaveAttribute('data-tip', 'Battery and electrochemistry');
});

test('publication rows show every citation source and the normalized indicators with metric icons', async ({ page }) => {
  await page.route('**/data/publication-metadata.json*', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ schemaVersion: 3, snapshotUpdatedAt: '2026-09-07T00:00:00Z',
      publications: {
        '10.1002/ijch.70028': {
          openAlex: { citationCount: 1240, fwci: 4.346, citationPercentile: 0.962 },
          semanticScholar: { citationCount: 1017, influentialCitationCount: 3 },
          fields: [], keywords: []
        },
        '10.1063/5.0307954': {
          googleScholar: { citationCount: 12 },
          openAlex: { citationCount: 9, fwci: 0.5, citationPercentile: 0.4 },
          semanticScholar: { citationCount: 8, influentialCitationCount: 0 },
          fields: [], keywords: []
        },
        '10.1021/jacs.5c10126': {
          openAlex: { citationCount: 0, fwci: 0, citationPercentile: 0 },
          fields: [], keywords: []
        }
      } })
  }));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/Publications.dc.html', { waitUntil: 'load' });
  const metrics = (no) => page.locator(`[data-publication-no="${no}"] [data-publication-enrichment] .publication-metric`);
  const kinds = (no) => metrics(no).evaluateAll(chips => chips.map(chip => [
    chip.dataset.publicationMetric,
    chip.querySelector('img').getAttribute('src'),
    chip.querySelector('img').getAttribute('alt'),
    chip.textContent.replace(/\s+/g, ' ').trim()
  ]));

  await expect(metrics('72')).toHaveCount(4);
  expect(await kinds('72')).toEqual([
    ['citations', 'images/icons/metric-citations.svg', '', 'Cited by 1,240 · OpenAlex1,017 · Semantic Scholar'],
    ['fwci', 'images/icons/metric-fwci.svg', '', 'FWCI 4.35'],
    ['percentile', 'images/icons/metric-percentile.svg', '', 'Top 5% cited'],
    ['influential', 'images/icons/metric-influential.svg', '', '3 highly influential']
  ]);
  await expect(page.locator('[data-publication-no="72"] .publication-metric-alt')).toHaveText(['1,017 · Semantic Scholar']);
  await expect(page.locator('[data-publication-no="72"] [data-publication-metric="percentile"]')).toHaveAttribute('data-tip', /^This paper: percentile 96\.2\. OpenAlex ranks/);

  // Google Scholar leads when it has a count; a value below the top decile and
  // a zero influential count add no badge.
  await expect(metrics('71')).toHaveCount(2);
  await expect(page.locator('[data-publication-no="71"] .publication-metric-text > span')).toHaveText(['Cited by 12 · Google Scholar', '9 · OpenAlex', '8 · Semantic Scholar']);
  await expect(page.locator('[data-publication-no="71"] [data-publication-metric="fwci"]')).toHaveText('FWCI 0.50');

  // An uncited paper keeps its count and shows no normalized indicator.
  await expect(metrics('63')).toHaveCount(1);
  await expect(metrics('63')).toHaveText('Cited by 0 · OpenAlex');

  const legend = page.locator('[data-publication-metric-legend] img');
  await expect(legend).toHaveCount(4);

  // The header counts both badge indicators over the whole list.
  const summary = page.locator('[data-publication-metric-summary]');
  await expect(summary.locator('[data-publication-summary="percentile"] .publication-metric-text > span')).toHaveText([
    'Top 1% × 0', 'Top 5% × 1', 'Top 10% × 0', 'papers · OpenAlex citation percentile'
  ]);
  await expect(summary.locator('[data-publication-summary="influential"] .publication-metric-text > span')).toHaveText([
    '3 highly influential citations in 1 paper', 'Semantic Scholar'
  ]);
  await page.getByPlaceholder(/Search publications/).fill('MOFClassifier');
  await expect(page.locator('[data-publication-no]')).toHaveCount(1);
  await expect(summary.locator('[data-publication-summary="percentile"]')).toContainText('Top 5% × 1');
  await page.getByPlaceholder(/Search publications/).fill('');
  const chip = metrics('72').nth(1).locator('img');
  await chip.scrollIntoViewIfNeeded();
  await expect.poll(() => chip.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);

  // Pointing at an indicator explains how it is calculated; the row chips
  // take pointer focus only, the header and the note also take keyboard focus.
  const tip = (locator) => locator.evaluate(element => {
    const style = getComputedStyle(element, '::after');
    const box = element.getBoundingClientRect();
    return { content: style.content, width: parseFloat(style.width), left: box.left };
  });
  const fwciChip = page.locator('[data-publication-no="72"] [data-publication-metric="fwci"]');
  expect((await tip(fwciChip)).content).toBe('none');
  await fwciChip.hover();
  expect((await tip(fwciChip)).content).toContain('citations received ÷ citations expected');
  await page.mouse.move(0, 0);
  const influentialChip = page.locator('[data-publication-no="72"] [data-publication-metric="influential"]');
  await expect(influentialChip).toHaveAttribute('tabindex', '-1');
  await influentialChip.click();
  expect((await tip(influentialChip)).content).toContain('Semantic Scholar machine-learning model');
  const summaryBands = summary.locator('[data-publication-summary="percentile"]');
  await summaryBands.focus();
  expect((await tip(summaryBands)).content).toContain('Each paper is counted once.');
  await expect(page.locator('[data-publication-metric-legend] .site-tip[tabindex="0"]')).toHaveCount(4);
  await expect(page.locator('[data-publication-enrichment] [title], [data-publication-metric-summary] [title], [data-publication-metric-legend] [title]')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await influentialChip.scrollIntoViewIfNeeded();
  await influentialChip.click();
  expect((await tip(influentialChip)).content).toContain('Semantic Scholar machine-learning model');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('news rows carry a category icon that explains itself', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/News.dc.html', { waitUntil: 'load' });
  const rows = page.locator('[data-news-item]');
  const total = await page.evaluate(() => window.MTAP_FEED.NEWS.length);
  await expect(rows).toHaveCount(total);
  const icons = await rows.locator('.news-icon').evaluateAll(wrappers => wrappers.map(wrapper => {
    const image = wrapper.querySelector('img');
    return [image.getAttribute('src'), image.getAttribute('alt'), wrapper.dataset.tip, wrapper.getAttribute('tabindex')];
  }));
  expect(icons).toHaveLength(total);
  for (const [source, alt, tip, tabindex] of icons) {
    expect(source).toMatch(/^images\/icons\/news-(award|people|media|paper)\.svg$/);
    expect(alt).toBe('');
    expect(tip).toBe({
      'images/icons/news-award.svg': 'Award',
      'images/icons/news-people.svg': 'Group members',
      'images/icons/news-media.svg': 'Media and announcements',
      'images/icons/news-paper.svg': 'Publication'
    }[source]);
    expect(tabindex).toBe('-1');
  }
  expect(new Set(icons.map(([source]) => source)).size).toBeGreaterThan(2);

  // Each year lists its number of items, and the counts add up.
  const counts = await page.locator('.news-year-count').allTextContents();
  expect(counts.every(text => /^\d+ items?$/.test(text))).toBe(true);
  expect(counts.reduce((sum, text) => sum + parseInt(text, 10), 0)).toBe(total);

  // The longest month name stays on one line, with room to spare for other fonts.
  const dates = await page.locator('.news-date').evaluateAll(elements => elements.map(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const style = getComputedStyle(element);
    return {
      text: element.textContent.trim(),
      lines: Math.round(element.getBoundingClientRect().height / parseFloat(style.lineHeight)),
      slack: element.getBoundingClientRect().width - range.getBoundingClientRect().width,
      nowrap: style.whiteSpace
    };
  }));
  expect(dates.some(date => date.text === 'September')).toBe(true);
  for (const date of dates) {
    expect(date.lines).toBe(1);
    expect(date.nowrap).toBe('nowrap');
    expect(date.slack).toBeGreaterThan(12);
  }

  const award = page.locator('.news-icon:has(img[src$="news-award.svg"])').first();
  await award.scrollIntoViewIfNeeded();
  await expect.poll(() => award.locator('img').evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  expect(await award.evaluate(element => getComputedStyle(element, '::after').content)).toBe('none');
  await award.hover();
  expect(await award.evaluate(element => getComputedStyle(element, '::after').content)).toBe('"Award"');

  await page.setViewportSize({ width: 390, height: 844 });
  await award.click();
  expect(await award.evaluate(element => getComputedStyle(element, '::after').content)).toBe('"Award"');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('homepage ends with one Group Activities photo for each year, newest first', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/index.html', { waitUntil: 'load' });
  const section = page.locator('[data-screen-label="Group activities"]');
  await expect(section.getByRole('heading', { name: 'Group Activities' })).toBeVisible();
  await expect(section.locator('.home-section-heading img')).toHaveAttribute('src', 'images/icons/section-activities.svg');
  await expect(section.getByRole('link', { name: 'Meet the group →' })).toHaveAttribute('href', 'People.dc.html');
  // It is the last section of the page, after News.
  // News and the latest publications come right after the hero, above Software & data; Group Activities is last.
  expect(await page.locator('main [data-screen-label]').evaluateAll(sections => sections.map(s => s.dataset.screenLabel))).toEqual(['Hero', 'News', 'Latest publications', 'Software and data', 'Group activities']);

  const photos = section.locator('[data-home-activity]');
  const years = await photos.evaluateAll(figures => figures.map(figure => figure.dataset.homeActivity));
  expect(years).toEqual(['2026', '2025']);
  expect([...years].sort().reverse()).toEqual(years);
  expect(new Set(years).size).toBe(years.length);
  await expect(photos.locator('figcaption strong')).toHaveText(years);
  await expect(photos.locator('figcaption span')).toHaveText(['Master\'s defense', 'KIChE Fall Meeting · Jeju']);
  for (const alt of await photos.locator('img').evaluateAll(images => images.map(image => image.getAttribute('alt')))) {
    expect(alt).toMatch(/group members/);
  }
  const image = photos.first().locator('img');
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth > 0)).toBe(true);
  // The reserved box matches the file, so the page does not shift when it loads.
  const box = await image.evaluate(element => ({ ratio: element.clientWidth / element.clientHeight, natural: element.naturalWidth / element.naturalHeight }));
  expect(Math.abs(box.ratio - box.natural)).toBeLessThan(0.02);

  // Side by side on a wide screen, stacked on a phone.
  const tops = () => photos.evaluateAll(figures => figures.map(figure => Math.round(figure.getBoundingClientRect().top)));
  expect(new Set(await tops()).size).toBe(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await image.scrollIntoViewIfNeeded();
  expect(new Set(await tops()).size).toBe(2);
  expect(await image.evaluate(element => element.clientWidth)).toBeGreaterThan(300);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a software tile in the upper row shows its description above the tiles of the lower row', async ({ page }) => {
  // The ten tiles form two rows of five, so a description of the
  // upper row falls on the lower row.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/index.html', { waitUntil: 'load' });
  const cards = page.locator('.resource-card');
  await expect(cards).toHaveCount(10);
  expect(await cards.evaluateAll(tiles => new Set(tiles.map(tile => Math.round(tile.getBoundingClientRect().top))).size)).toBe(2);
  const upper = cards.nth(2);
  await upper.scrollIntoViewIfNeeded();
  expect(await upper.evaluate(card => getComputedStyle(card).zIndex)).toBe('auto');
  for (const reveal of [() => upper.hover(), () => upper.focus()]) {
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement?.blur());
    await reveal();
    await expect(upper.locator('.resource-tip')).toHaveCSS('opacity', '1');
    const state = await upper.evaluate(card => {
      const tip = card.querySelector('.resource-tip').getBoundingClientRect();
      const later = [...document.querySelectorAll('.resource-card')].filter(other =>
        other !== card && (card.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING));
      const covered = later.filter(other => {
        const box = other.getBoundingClientRect();
        return box.left < tip.right && box.right > tip.left && box.top < tip.bottom && box.bottom > tip.top;
      });
      return {
        overlapsLaterTile: covered.length > 0,
        zIndex: Number(getComputedStyle(card).zIndex),
        laterZ: covered.map(other => getComputedStyle(other).zIndex)
      };
    });
    expect(state.overlapsLaterTile).toBe(true);
    expect(state.zIndex).toBeGreaterThan(0);
    expect(state.laterZ.every(z => z === 'auto')).toBe(true);
  }
});

test('recently added tools carry a New mark in the top right corner of their tile', async ({ page }) => {
  await page.clock.setFixedTime(whileNew);
  const recent = recentSoftware;
  for (const [url, tile, name] of [['/index.html', '.resource-card', 'strong'], ['/Software%20%26%20Data.dc.html', '.tool-tile', 'h2']]) {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(url, { waitUntil: 'load' });
      await expect(page.locator(tile)).toHaveCount(10);
      const marks = page.locator(`${tile} .site-new`);
      await expect(marks).toHaveText(recent.map(() => 'New'));
      const placed = await marks.evaluateAll((elements, [tileSelector, nameSelector]) => elements.map(mark => {
        const card = mark.closest(tileSelector);
        const box = mark.getBoundingClientRect();
        const frame = card.getBoundingClientRect();
        return {
          name: card.querySelector(nameSelector).textContent.trim(),
          right: frame.right - box.right,
          top: box.top - frame.top,
          left: box.left - frame.left,
          half: frame.width / 2
        };
      }), [tile, name]);
      expect(placed.map(mark => mark.name)).toEqual(recent);
      // The marked tiles are the first tiles.
      expect(await page.locator(tile).evaluateAll((cards, nameSelector) =>
        cards.slice(0, 4).map(card => card.querySelector(nameSelector).textContent.trim()), name)).toEqual(recent.map(homeName));
      expect(await page.locator(tile).evaluateAll(cards => cards.map(card => !!card.querySelector('.site-new')))).toEqual(
        softwareNames.map(tool => recent.includes(tool)));
      for (const mark of placed) {
        expect(mark.right).toBeGreaterThanOrEqual(0);
        expect(mark.right).toBeLessThan(12);
        expect(mark.top).toBeGreaterThanOrEqual(0);
        expect(mark.top).toBeLessThan(12);
        expect(mark.left).toBeGreaterThan(mark.half);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  }
  // On the Software & Data page the mark stays visible when the tile turns to its description.
  await page.setViewportSize({ width: 1440, height: 900 });
  const flipped = page.locator('.tool-tile', { has: page.locator('.site-new') }).first();
  await flipped.hover();
  await expect(flipped.locator('.tool-tile-back')).toHaveCSS('opacity', '1');
  await expect(flipped.locator('.site-new')).toBeVisible();
  expect(await flipped.locator('.site-new').evaluate(mark => Number(getComputedStyle(mark).zIndex))).toBeGreaterThan(0);
});

test('the New mark and the new-first order end six months after a tool was added', async ({ page }) => {
  const pages = [['/index.html', '.resource-card', 'strong', homeName], ['/Software%20%26%20Data.dc.html', '.tool-tile', 'h2', name => name]];
  const names = (tile, name) => page.locator(tile).evaluateAll((cards, nameSelector) =>
    cards.map(card => card.querySelector(nameSelector).textContent.trim()), name);

  // The last day of the six months for the tools added on 2026-12-05: all still marked and first.
  await page.clock.setFixedTime(new Date('2027-06-04T23:59:59Z'));
  for (const [url, tile, name, label] of pages) {
    await page.goto(url, { waitUntil: 'load' });
    await expect(page.locator(`${tile} .site-new`)).toHaveCount(4);
    expect(await names(tile, name)).toEqual(softwareNames.map(label));
  }

  // Six months to the day: those three return to their usual places; MixIsoBench keeps its mark.
  await page.clock.setFixedTime(new Date('2027-06-05T00:00:00Z'));
  const later = ['MixIsoBench', ...softwareOrder.filter(tool => tool !== 'MixIsoBench')];
  for (const [url, tile, name, label] of pages) {
    await page.goto(url, { waitUntil: 'load' });
    await expect(page.locator(`${tile} .site-new`)).toHaveCount(1);
    expect(await names(tile, name)).toEqual(later.map(label));
  }

  // Six months after 2026-12-09: no mark, and every tool is in its usual place.
  await page.clock.setFixedTime(new Date('2027-06-09T00:00:00Z'));
  for (const [url, tile, name, label] of pages) {
    await page.goto(url, { waitUntil: 'load' });
    await expect(page.locator(tile)).toHaveCount(10);
    await expect(page.locator(`${tile} .site-new`)).toHaveCount(0);
    expect(await names(tile, name)).toEqual(softwareOrder.map(label));
  }
});

const heroGuests = [
  ['Gases', [
    ['h2', 'Hydrogen', 'Hydrogen (H₂)'],
    ['n2', 'Nitrogen', 'Nitrogen (N₂)'],
    ['o2', 'Oxygen', 'Oxygen (O₂)'],
    ['co2', 'Carbon dioxide', 'Carbon dioxide (CO₂)'],
    ['h2o', 'Water', 'Water (H₂O)'],
    ['ch4', 'Methane', 'Methane (CH₄)']
  ]],
  ['Fluorinated & ions', [
    ['sf6', 'Sulfur hexafluoride', 'Sulfur hexafluoride (SF₆)'],
    ['cfc', 'CFC-12', 'CFC-12 (CCl₂F₂)'],
    ['pfoa', 'PFOA', 'PFOA (perfluorooctanoic acid)'],
    ['plasma-ion', 'Plasma ion', 'Plasma ion (CF₃⁺)'],
    ['lithium', 'Hydrated lithium ion', 'Hydrated lithium ion (Li⁺ with its water shell)']
  ]]
];

test('hero lists the guest molecules in two labelled groups and names each one', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html', { waitUntil: 'load' });
  const gallery = page.locator('.hero-guests');
  await expect(gallery).toHaveAttribute('role', 'group');
  await expect(gallery).toHaveAttribute('aria-label', 'Molecules and ions we study');
  await expect(gallery.locator('.hero-guest-label')).toHaveText(heroGuests.map(([label]) => label));

  const found = await gallery.locator('.hero-guest-group').evaluateAll(groups => groups.map(group =>
    [...group.querySelectorAll('.hero-guest')].map(guest => {
      const image = guest.querySelector('img');
      return {
        src: image.getAttribute('src'), alt: image.getAttribute('alt'), size: `${image.getAttribute('width')}x${image.getAttribute('height')}`,
        role: guest.getAttribute('role'), label: guest.getAttribute('aria-label'), tip: guest.dataset.tip, tabindex: guest.getAttribute('tabindex'),
        tipClass: guest.classList.contains('site-tip') && guest.classList.contains('site-tip-self')
      };
    })));
  expect(found).toEqual(heroGuests.map(([, guests]) => guests.map(([slug, label, tip]) => ({
    src: `images/icons/molecule-${slug}.svg`, alt: '', size: '48x48', role: 'img', label, tip, tabindex: '-1', tipClass: true
  }))));
  const guests = gallery.locator('.hero-guest');
  await expect(guests).toHaveCount(11);
  await expect.poll(() => guests.locator('img').evaluateAll(images => images
    .filter(image => !image.complete || !image.naturalWidth)
    .map(image => image.getAttribute('src')))).toEqual([]);

  // Wide screen: one line for each group, the label at the left, 48 px molecules, clear of the pore figure.
  const layout = () => page.evaluate(() => {
    const figure = document.querySelector('.mof-figure').getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      figureLeft: figure.left, figureTop: figure.top,
      groups: [...document.querySelectorAll('.hero-guest-group')].map(group => {
        const label = group.querySelector('.hero-guest-label').getBoundingClientRect();
        const boxes = [...group.querySelectorAll('.hero-guest img')].map(image => image.getBoundingClientRect());
        return {
          labelRight: label.right, labelBottom: label.bottom, labelTop: label.top,
          lines: new Set(boxes.map(box => Math.round(box.top))).size,
          left: Math.min(...boxes.map(box => box.left)), right: Math.max(...boxes.map(box => box.right)),
          top: Math.min(...boxes.map(box => box.top)), bottom: Math.max(...boxes.map(box => box.bottom)),
          width: boxes[0].width, height: boxes[0].height
        };
      })
    };
  });
  const wide = await layout();
  expect(wide.overflow).toBeLessThanOrEqual(0);
  for (const group of wide.groups) {
    expect(group.lines).toBe(1);
    expect(group.left).toBeGreaterThanOrEqual(group.labelRight);
    expect(group.right).toBeLessThan(wide.figureLeft);
    expect(Math.abs(group.width - group.height)).toBeLessThan(0.5);
  }
  // The molecules of the three groups start at the same x position.
  expect(Math.max(...wide.groups.map(group => group.left)) - Math.min(...wide.groups.map(group => group.left))).toBeLessThan(1);
  expect(wide.groups[0].bottom).toBeLessThanOrEqual(wide.groups[1].top);

  // A narrow desktop window keeps one line for each group at full size.
  await page.setViewportSize({ width: 880, height: 900 });
  const narrow = await layout();
  expect(narrow.overflow).toBeLessThanOrEqual(0);
  for (const group of narrow.groups) {
    expect(group.lines).toBe(1);
    expect(group.left).toBeGreaterThanOrEqual(group.labelRight);
    expect(group.right).toBeLessThan(narrow.figureLeft);
    expect(group.width).toBe(wide.groups[0].width);
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // The name shows on hover.
  const lithium = gallery.locator('.hero-guest[aria-label="Hydrated lithium ion"]');
  expect(await lithium.evaluate(element => getComputedStyle(element, '::after').content)).toBe('none');
  await lithium.hover();
  expect(await lithium.evaluate(element => getComputedStyle(element, '::after').content)).toBe(JSON.stringify(heroGuests[1][1][4][2]));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.mouse.move(0, 0);

  // Phone: the label is above its molecules, the molecules are 40 px, and a tap shows the name.
  await page.setViewportSize({ width: 390, height: 844 });
  const phone = await layout();
  expect(phone.overflow).toBeLessThanOrEqual(0);
  for (const group of phone.groups) {
    expect(group.top).toBeGreaterThanOrEqual(group.labelBottom);
    expect(group.lines).toBeLessThanOrEqual(2);
    expect(group.right).toBeLessThanOrEqual(390);
    expect(group.bottom).toBeLessThanOrEqual(phone.figureTop);
  }
  const pfoa = gallery.locator('.hero-guest[aria-label="PFOA"]');
  await pfoa.scrollIntoViewIfNeeded();
  await pfoa.click();
  expect(await pfoa.evaluate(element => getComputedStyle(element, '::after').content)).toBe(JSON.stringify('PFOA (perfluorooctanoic acid)'));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

for (const file of ['index.html', 'News.dc.html', 'Publications.dc.html']) {
  test(`navigation of ${file} stays inside a narrow desktop window`, async ({ page }) => {
    const measure = () => page.evaluate(() => {
      const nav = document.querySelector('nav.nav');
      const links = [...nav.querySelectorAll('a')].map(link => link.getBoundingClientRect());
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        right: Math.max(...links.map(box => box.right)),
        width: document.documentElement.clientWidth,
        lines: new Set(links.map(box => Math.round(box.top + box.height / 2))).size
      };
    });
    await page.setViewportSize({ width: 860, height: 800 });
    await page.goto(`/${file}`, { waitUntil: 'load' });
    await expect(page.locator('nav.nav a.btn-primary')).toBeVisible();
    const narrow = await measure();
    expect(narrow.overflow).toBeLessThanOrEqual(0);
    expect(narrow.right).toBeLessThanOrEqual(narrow.width);
    // The last link moves to a second line when the links do not fit beside the group name.
    expect(narrow.lines).toBeLessThanOrEqual(2);
    await page.setViewportSize({ width: 1280, height: 800 });
    const wide = await measure();
    expect(wide.overflow).toBeLessThanOrEqual(0);
    expect(wide.right).toBeLessThanOrEqual(wide.width);
    expect(wide.lines).toBe(1);
  });
}

test('a link to a group member stops below the two-line navigation on a narrow desktop window', async ({ page }) => {
  await page.setViewportSize({ width: 860, height: 800 });
  await page.goto('/People.dc.html', { waitUntil: 'load' });
  await expect(page.locator('#p-chung')).toBeVisible();
  // A browser moves to a link target the same way as scrollIntoView, with the scroll margin.
  const gap = await page.evaluate(() => {
    // Targets with at least one more screen of page below them, so the page can scroll that far.
    const targets = [...document.querySelectorAll('main [id]')].filter(element => {
      const top = element.getBoundingClientRect().top + scrollY;
      return element.getClientRects().length && top > 400 && top + innerHeight < document.documentElement.scrollHeight;
    });
    const target = targets[targets.length - 1];
    document.documentElement.style.scrollBehavior = 'auto';
    target.scrollIntoView({ block: 'start' });
    const nav = document.querySelector('nav.nav').getBoundingClientRect();
    return { count: targets.length, scrolled: scrollY, navHeight: nav.height, clear: target.getBoundingClientRect().top - nav.bottom };
  });
  expect(gap.count).toBeGreaterThan(0);
  expect(gap.scrolled).toBeGreaterThan(0);
  expect(gap.clear).toBeGreaterThanOrEqual(0);
});

test('homepage puts the statement under the headline and news beside the latest publications', async ({ page }) => {
  for (const [width, columns] of [[1440, 2], [1024, 1], [390, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html', { waitUntil: 'load' });
    await expect(page.locator('.hero-copy > .home-hero-intro')).toHaveCount(1);
    const layout = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const news = box('.home-updates [data-screen-label="News"]'), pubs = box('.home-updates [data-screen-label="Latest publications"]');
      const heading = [...document.querySelectorAll('.home-section-heading')].map(header => {
        const title = header.querySelector('h2').getBoundingClientRect(), link = header.querySelector(':scope > a').getBoundingClientRect();
        return Math.round(link.top) >= Math.round(title.bottom) ? 0 : Math.abs((title.top + title.bottom) / 2 - (link.top + link.bottom) / 2);
      });
      return {
        intro: box('.home-hero-intro'), h1: box('.home-hero h1'), guests: box('.hero-guests'),
        news, pubs, software: box('[data-screen-label="Software and data"]'), heading,
        overflow: document.documentElement.scrollWidth - innerWidth
      };
    });
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.intro.top).toBeGreaterThanOrEqual(layout.h1.bottom);
    expect(layout.intro.bottom).toBeLessThanOrEqual(layout.guests.top);
    if (columns === 2) {
      expect(Math.abs(layout.news.top - layout.pubs.top)).toBeLessThan(1);
      expect(layout.pubs.left).toBeGreaterThan(layout.news.right);
    } else {
      expect(layout.pubs.top).toBeGreaterThanOrEqual(layout.news.bottom);
    }
    expect(layout.software.top).toBeGreaterThanOrEqual(Math.max(layout.news.bottom, layout.pubs.bottom));
    // Each "All ..." link sits on the line of its heading, or on its own line below it on a phone.
    for (const offset of layout.heading) expect(offset).toBeLessThan(2);
  }
});

test('pages keep at most 1440 px of content on a wide screen, centred, with the navigation aligned to it', async ({ page }) => {
  for (const file of ['index.html', 'News.dc.html', 'People.dc.html', 'Publications.dc.html', 'Software%20%26%20Data.dc.html']) {
    const spans = [];
    for (const width of [1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${file}`, { waitUntil: 'load' });
      const box = await page.evaluate(() => {
        const links = [...document.querySelectorAll('nav.nav a')].map(link => link.getBoundingClientRect());
        const heading = document.querySelector('main h1').getBoundingClientRect();
        return {
          left: Math.min(...links.map(link => link.left)), right: Math.max(...links.map(link => link.right)),
          heading: heading.left, width: document.documentElement.clientWidth,
          overflow: document.documentElement.scrollWidth - innerWidth
        };
      });
      expect(box.overflow).toBeLessThanOrEqual(0);
      // Centred: the same margin on both sides, and the page heading starts at the left edge of the navigation.
      expect(Math.abs(box.left - (box.width - box.right))).toBeLessThan(3);
      expect(Math.abs(box.heading - box.left)).toBeLessThan(3);
      spans.push(box.right - box.left);
    }
    // The content does not grow past the maximum width.
    expect(Math.abs(spans[0] - spans[1])).toBeLessThan(2);
    expect(spans[0]).toBeLessThan(1920 * 0.8);
  }
});
