# FirstStep — Early-Career Job Feed

> A small, polished job discovery experience backed by a searchable Python feed.

![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white) ![Vanilla JavaScript](https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?logo=javascript&logoColor=222) ![Dataset](https://img.shields.io/badge/Data-325%20fictional%20posts-6752D8)

FirstStep turns the supplied sample dataset into a fresher-friendly feed with two interfaces: a responsive static website and a lightweight JSON search API. The listings are fictional, as stated in the task materials.

## Live frontend

**Deployed on Vercel:** [firststep-job-feed.vercel.app/web](https://firststep-job-feed.vercel.app/web/)

The live URL serves the static frontend and its bundled sample data. The Python API is the separate backend in `jobfeed/api.py`; run it locally using the command below. The demo page’s **View details** buttons open an in-site preview for fictional records instead of navigating to placeholder `jobs.example.com` URLs.

## Interface preview

![FirstStep interface preview](docs/firststep-preview.svg)

## How it fits together

Both experiences use the same `data/jobs.json` source. The Python module handles normalization, deduplication, fresher eligibility, filtering, and ordering. The static page applies the corresponding feed rules in the browser and needs no frontend build step.

![FirstStep architecture diagram](docs/architecture.svg)

## What it does

- Recognizes fresher eligibility from experience ranges by their lower bound, including `0-2 yrs` and `1-3 years`.
- Normalizes city spelling and aliases such as Bangalore → Bengaluru and Gurgaon → Gurugram.
- Deduplicates case-insensitive and tracking-parameter variants while retaining separate listings with different URLs.
- Searches by city and title in the Python API; searches by keyword and city in the frontend.
- Opens an accessible in-site role preview from each sample job card.
- Sorts API results newest first and shows a clear empty state when the page has no matching roles.
- Provides a mobile-first layout, keyboard shortcut (`⌘/Ctrl + K`), accessible labels, and reduced-motion support.

## Run the website locally

From the repository root, start a static server:

```bash
python -m http.server 8080
```

Open [http://localhost:8080](http://localhost:8080). The root page opens the interface at `/web/`; the page loads the dataset from `/data/jobs.json`.

## Run the search API

Requires Python 3.9 or newer. From the repository root:

```bash
python -m jobfeed.api
```

The API listens at `http://127.0.0.1:8000` by default. Set `HOST` or `PORT` to configure the included server for a local environment. Example request:

```bash
curl 'http://127.0.0.1:8000/jobs?city=Pune&q=analyst'
```

### `GET /jobs` parameters

| Parameter | Meaning | Default |
|---|---|---|
| `city` | Exact city match after normalization | Any city |
| `q` | Case-insensitive substring in the job title | Any title |
| `fresher_only` | Include only jobs accepting 0 or 1 years when `true`; pass `false` for all experience levels | `true` |

Responses are JSON arrays, normalized and sorted newest first. Invalid `fresher_only` values return `400`; unknown paths return `404`.

## Deployment

The frontend is deployed at the Vercel URL above. It is a static site and loads `data/jobs.json` directly. The Python API is a separate service; the included standard-library server is intended for local review, while public API hosting requires a Python-capable runtime. The repository root `index.html` forwards visitors to `/web/` and supports GitHub Pages project URLs. To publish it with GitHub Pages, choose **Deploy from a branch** and select the `main` branch with the `/ (root)` folder.

## Run the tests

Install pytest if needed, then run:

```bash
python -m pytest -q
```

The suite includes the supplied regression cases and additional coverage for search filters, sorting, and distinct listings sharing display fields.

## Project layout

```text
data/jobs.json       fictional source data
jobfeed/feed.py      normalization, feed rules, and search
jobfeed/api.py       GET /jobs JSON endpoint
web/                 responsive static interface
tests/               feed regression tests
docs/                README preview diagrams
```

## Task notes

`NOTES.md` summarizes the original bugs and the changes made, within the task's 10-line limit. `ISSUE.md` contains the supplied task brief.
