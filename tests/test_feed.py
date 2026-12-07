from jobfeed.feed import normalize_city, min_years, is_fresher, dedupe, search

def test_city_aliases_ignore_case():
    assert normalize_city("bangalore") == "Bengaluru"
    assert normalize_city("Bangalore") == "Bengaluru"
    assert normalize_city("PUNE") == "Pune"

def test_min_years_takes_the_lowest_number():
    assert min_years("0-2 yrs") == 0
    assert min_years("1-3 years") == 1
    assert min_years("5+ years") == 5

def test_dedupe_ignores_case_and_tracking_params():
    a = {"company": "Acme Labs", "title": "Data Analyst", "city": "Pune", "url": "https://x/1"}
    b = {"company": "Acme Labs", "title": "DATA ANALYST", "city": "pune", "url": "https://x/1?utm_source=feed"}
    assert len(dedupe([a, b])) == 1


def test_distinct_openings_with_same_display_fields_are_kept_when_urls_differ():
    a = {"company": "Acme", "title": "Analyst", "city": "Pune", "url": "https://x/1"}
    b = {"company": "Acme", "title": "Analyst", "city": "Pune", "url": "https://x/2"}
    assert len(dedupe([a, b])) == 2


def test_search_filters_alias_and_sorts_newest_first():
    jobs = [
        {"company": "A", "title": "Data Analyst", "city": "PUNE", "experience": "0-2 yrs", "posted_on": "2026-01-01", "url": "https://x/1"},
        {"company": "B", "title": "Analyst", "city": "Pune", "experience": "2+ years", "posted_on": "2026-03-01", "url": "https://x/2"},
        {"company": "C", "title": "Data Analyst", "city": "Mumbai", "experience": "Fresher", "posted_on": "2026-02-01", "url": "https://x/3"},
    ]
    results = search(jobs, city="Pune", role_contains="ANALYST")
    assert [job["company"] for job in results] == ["A"]
