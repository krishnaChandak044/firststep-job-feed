Experience parsing used the largest range number, excluding eligible 0–2 and 1–3 year roles.
City aliases and duplicate handling were case-sensitive; tracking variants of one URL could appear twice.
Parsing now uses range lower bounds; city names and duplicate identities are normalized.
Added `search` with city/title filtering, fresher filtering, and newest-first ordering.
Added a dependency-free `GET /jobs` endpoint with query validation and HOST/PORT configuration.
Built a mobile-first frontend with filters, empty state, and in-site previews for fictional job cards.
Added tests for search results and distinct listings while keeping the supplied tests unchanged.
No dataset entries were removed; the job records are fictional as stated on the task page.
Both frontend and backend run locally; the frontend is ready for static hosting.
