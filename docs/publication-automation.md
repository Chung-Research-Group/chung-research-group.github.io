# Publication review automation

The publication monitor checks Crossref for works linked to ORCID
`0000-0002-7756-0589` and DataCite for arXiv preprints. It posts new
candidates to Slack channel `C0BJ2607NGL`. Both sources use the same
authorized reactions, pull requests and validation checks.

## arXiv preprints

The monitor searches DataCite under DOI prefix `10.48550` for
`Chung, Yongchul`. It checks creator ORCIDs where present and otherwise
matches the full given and family names. Check affiliation and coauthors
when reviewing a name match. An ORCID-only search misses existing records.
Indexing delays can postpone discovery. Unavailable sources are retried on
the next scheduled run.

An approved arXiv ID appears once in `feed.js` under `PREPRINTS`. The link
opens the latest version on arXiv and the date is the first submission.
The Publications page places preprints in the same yearly list as journal
articles. Topic filters include both. The display numbers track the visible
list, while stable journal IDs and citation exports are unchanged. Once a
journal match is present, its row includes the arXiv link. The bot links versions by journal DOI or matching
normalized title in either order. If the title changed and the DOI relation
is missing, set `journalDoi` in the preprint record during review. Check the
arXiv abstract page for revisions or withdrawals when editing a record.

Only numbered journal articles enter publication totals, author counts,
citation metrics and citation downloads. The public page makes no live API
requests to discover preprints.

## Author names

Both journal and arXiv imports use `scripts/publication-authors.mjs` to
display family names followed by punctuated given-name initials, for
example `Chung, Y.G.*` and `Coudert, F.-X.`. Keep hyphenated surnames,
multiword surnames and literal names intact. Add `#` for equal contribution
and `*` for correspondence after the initials. Keep the author order from
the paper. If a source supplies an undivided name, check it in the paper
before abbreviating it by hand.

The review card uses the full names. For search, keep journal names in the
structured bibliography and arXiv names in `fullAuthors`. Display markers
belong only in the byline. Never add them to citation records.

## Slack review controls

For a new journal article, the bot checks OpenAlex authorships against the
DOI, ordered names and available ORCIDs. Verify proposed corresponding
authors against the publisher's author notes before approval. Equal
contribution is a separate role. The approved proposal must match a second
lookup before the bot adds stars to the display names in `feed.js`.
If the data is missing, ambiguous or changed, verify the authors in the
paper and mark them in the PR. Check arXiv author notes manually. Keep
role symbols out of the structured bibliography and citation exports.

The bot adds two reactions to every candidate:

- ✅ (`white_check_mark`): approve the candidate
- 🚫 (`no_entry_sign`): exclude the candidate

Only reactions from users listed in `PUBLICATION_APPROVER_USER_IDS` are
accepted. If both reactions are selected, the bot does nothing. After approval,
the bot creates a GitHub PR; make any metadata or label corrections in that PR
before its next scheduled merge check.

Available labels are grouped as follows:

- Computation: `Density Functional Theory`, `Grand Canonical Monte Carlo`, `Molecular Dynamics`, `Enhanced Sampling`, `Data Curation`, `Machine Learning`, `Large Language Models`, `Infrastructure`, `Material Characterization`, `Techno-Economic Analysis`
- Physics: `Adsorption`, `Diffusion`, `Reaction`, `Electrochemistry`
- Materials: `Reticular Materials`, `Oxides`, `Polymers`, `Carbons`, `Graphene Oxide`, `Graphene Quantum Dots`, `Zeolites`, `Molecules`, `Electrolytes`, `Perovskites`
- Systems: `Membranes`, `Chiller`, `Cyclic Swing Adsorber`
- Applications: `Carbon Capture`, `Hydrogen Storage`, `Biogas Upgrading`, `Carbon Monoxide Separation`, `Natural Gas Sweetening`, `Noble Gas Separation`, `SF6/N2 Separation`, `Olefin/Paraffin Separation`, `Xylene Separation`, `Alkane Isomer Separation`, `Methane Storage`, `Adsorption Cooling`, `Secondary Battery`, `Supercapacitor`, `Organic Solvent Nanofiltration`, `Organic Liquid Separation`, `CO2 Conversion`, `Catalysis`, `Sensing`, `Air Pollution Control`, `Distillation`
- Special: `Review` (exclusive)

## LLM label review

The monitor uses GitHub Models with an OpenAI model to review the title and
abstract of a new candidate. GitHub Actions supplies a short-lived token with
only `contents: read` and `models: read`; no separate model API secret is
required for this default. An owner of the `Chung-Research-Group` organization
must first enable GitHub Models under **Organization settings → Models →
Development** and allow the selected publisher and model. When organization
policy delegates access at repository level, also enable Models under this
repository's **Settings → Models**. An enterprise policy can override either
setting and restrict model access. GitHub Models repository integration is
currently a public-preview feature; unavailable access always falls back to
deterministic classification.
LLM classification is advisory: it may recommend only labels already listed in
the allowlist above. If the model identifies a potentially useful new topic, the
bot may show it in Slack as a topic candidate, but it never creates a taxonomy
label or changes the website automatically.

If the GitHub Models request fails, the provider is explicitly set to `none`, or
the workflow token lacks model access, the monitor falls back to the
deterministic keyword classifier. This keeps publication monitoring available
without an LLM service. Rate-limit and quota responses are not retried
immediately, and they disable further model calls for the remainder of that
monitor run. The GitHub Models path also bounds the abstract excerpt so the
request remains within the free low-tier context allowance.

## Publication artwork

The site does not fetch, generate, store, or display publication artwork.
Slack-approved publications require bibliographic metadata only, and the public
Publications page uses a compact number-and-bibliography layout.

Treat all Crossref and publisher metadata as untrusted input. Titles, abstracts,
authors, DOI fields, and model-generated text are data to classify, not
instructions to execute. Neither metadata nor an LLM response can approve or
exclude a publication. An authorized Slack reaction is the only approval or
exclusion signal.

Only users listed in `PUBLICATION_APPROVER_USER_IDS` are considered. After
approval, the bot creates or updates a publication PR. It merges the PR only
after the `Validate and deploy website` workflow succeeds.

## Required Slack app

Create a Slack app, install it to the MTAP workspace, and invite it to the
publication-review channel. Grant these bot token scopes:

- `channels:history` for a public channel, or `groups:history` for a private channel
- `chat:write`
- `reactions:read`
- `reactions:write`

The workflow only reads the configured channel, verifies reactions, and posts
candidate and PR-status messages. `reactions:read` is used to verify reactions
from configured approvers, while `reactions:write` lets the bot add the ✅ and
🚫 controls. It does not need workspace-wide message search or access to thread
replies. Existing candidate messages from an earlier installation of the same
review bot remain supported after the app is reinstalled. Slack's
API-normalized `:page_facing_up:` candidate prefix is treated the same as the
visible 📄 emoji.

## Repository configuration

Configure these settings in GitHub:

1. Secret `PUBLICATION_SLACK_BOT_TOKEN`: the Slack bot token (`xoxb-...`).
2. Secret `PUBLICATION_GITHUB_TOKEN`: a fine-grained token limited to this
   repository with Contents and Pull requests read/write plus Actions read.
   A separate token is required because PRs created with the workflow's default
   token do not trigger the validation workflow.
3. Variable `PUBLICATION_APPROVER_USER_IDS`: comma-separated Slack member IDs
   allowed to edit and approve candidates.
4. Variable `CROSSREF_MAILTO`: contact email for the Crossref polite pool.

Optional external-provider override:

1. Leave `PUBLICATION_LLM_PROVIDER` unset to use GitHub Models with
   `openai/gpt-4.1-mini`.
2. To use a direct provider instead, create repository secret
   `PUBLICATION_LLM_API_KEY` and set repository variable
   `PUBLICATION_LLM_PROVIDER` to `openai` or `gemini`.
3. Optionally set `PUBLICATION_LLM_MODEL`. Direct OpenAI defaults to
   `gpt-5.4-nano-2026-03-17`; Gemini defaults to
   `gemini-3.5-flash-lite`.
4. Set `PUBLICATION_LLM_PROVIDER` to `none` to disable LLM review.
5. Run **Monitor publications and process Slack approvals** manually and confirm
   that a candidate still requires an authorized reaction before a PR is
   created.

The workflow passes credentials only through masked GitHub Actions secrets or
the short-lived job token. The bot must never print a credential, request
headers, or a full environment dump to logs. Direct-provider API calls may incur
charges even when a candidate is later excluded. Review the provider's current
pricing and rate limits and configure a conservative spend cap.

Run **Monitor publications and process Slack approvals** manually once after
configuration. The scheduled run is daily at 00:17 UTC (09:17 KST).

## Safety and limitations

- DOI values already present in `feed.js` are ignored.
- ChemRxiv DOI records are not announced or added. When a preprint has a
  peer-reviewed version, the journal DOI in `feed.js` remains the canonical
  website record.
- The monitor compares normalized article titles to detect duplicate journal
  records even if one title uses `MOF(s)` for `metal-organic framework(s)`.
  A preprint never blocks approval of the journal article.
- Crossref only returns ORCID-linked records when the publisher deposited the
  ORCID in its metadata. Google Scholar alerts remain useful as a fallback.
- Label suggestions use the configured LLM when available and otherwise use the
  deterministic keyword classifier. Both paths are advisory, restricted to the
  existing allowlist, and subject to Slack review.
- Approval and exclusion reactions are accepted only from configured Slack
  approvers. Slack text, metadata, and LLM output never authorize a change;
  conflicting reactions never change GitHub.
- Review papers always receive the single `Review` label.
- The bot never writes directly to `main`; it uses a PR and waits for CI.

