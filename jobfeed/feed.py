"""Load, normalize, and search a small job feed."""

import json
import re
from datetime import date
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}


def load(path="data/jobs.json"):
    """Read job records from a JSON file."""
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def normalize_city(city):
    """Return a consistently cased city name, applying known aliases."""
    if city is None:
        return ""
    c = " ".join(str(city).split())
    if not c:
        return ""
    return CITY_ALIASES.get(c.casefold(), c.title())


def min_years(experience):
    """Smallest number of years a post accepts; fresher/intern roles are 0."""
    if experience is None:
        return None
    e = str(experience).casefold()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+", e)
    return int(nums[0]) if nums else None


def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job.get("experience"))
    return y is not None and y <= 1


def _canonical_url(url):
    """Ignore common tracking parameters when comparing otherwise equal URLs."""
    if not url:
        return ""
    parts = urlsplit(str(url).strip())
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True)
             if not k.casefold().startswith("utm_") and k.casefold() not in {"fbclid", "gclid"}]
    return urlunsplit((parts.scheme.casefold(), parts.netloc.casefold(),
                       parts.path.rstrip("/"), urlencode(sorted(query)), ""))


def dedupe(jobs):
    """Remove duplicate posts by normalized company/title/city and canonical URL."""
    seen, out = set(), []
    for job in jobs:
        company = " ".join(str(job.get("company", "")).split()).casefold()
        title = " ".join(str(job.get("title", "")).split()).casefold()
        city = normalize_city(job.get("city")).casefold()
        url = _canonical_url(job.get("url"))
        # Prefer a canonical URL when available: distinct openings can share
        # company/title/city, while tracking variants of the same link collapse.
        # Fall back to normalized display fields when a post has no URL.
        key = ("url", url) if url else ("fields", company, title, city)
        if key in seen:
            continue
        seen.add(key)
        out.append(job)
    return out


def fresher_feed(jobs):
    """Return deduplicated fresher jobs with normalized city names."""
    return [dict(job, city=normalize_city(job.get("city")))
            for job in dedupe(jobs) if is_fresher(job)]


def _posted_date(job):
    """Parse an ISO posted date for ordering; missing/invalid dates sort last."""
    try:
        return date.fromisoformat(str(job.get("posted_on", ""))[:10])
    except (TypeError, ValueError):
        return date.min


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Filter jobs by city and role text, sorting newest posts first."""
    records = fresher_feed(jobs) if fresher_only else [
        dict(job, city=normalize_city(job.get("city"))) for job in dedupe(jobs)
    ]
    if city and str(city).strip():
        requested_city = normalize_city(city).casefold()
        records = [job for job in records
                   if normalize_city(job.get("city")).casefold() == requested_city]
    if role_contains and str(role_contains).strip():
        query = str(role_contains).strip().casefold()
        records = [job for job in records
                   if query in str(job.get("title", "")).casefold()]
    return sorted(records, key=_posted_date, reverse=True)
