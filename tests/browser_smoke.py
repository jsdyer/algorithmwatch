"""Local browser regression checks. Run after scripts/build.py with Playwright and Chromium."""
import csv
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright, expect

DIST = Path(__file__).resolve().parents[1] / 'dist'

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def check(browser, root, width, data):
    records = data['records']
    page = browser.new_page(viewport=dict(width=width, height=850))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body='', content_type='application/javascript'))
    linked = [r for r in records if r.get('assessment')]
    target = linked[-1] if linked else records[-1]
    page.goto(root+'#'+target['id'])
    loc = page.locator
    expect(loc('#detail')).to_contain_text(target['id'])
    assert loc('#detail .record-bar a').get_attribute('href') == '#'+target['id']
    if linked:
        assert loc('#detail a[href$=".pdf"]').first.get_attribute('href') == target['assessment']['evidence']
    loc('a[href="#sources"]').click()
    assert page.url.endswith('#'+target['id'])
    loc('#reset').click()
    def check_iris(group):
        expect(loc('#pupil')).to_have_text(f'{len(group):,}')
        segments = loc('#segments circle').evaluate_all(
            "els => els.map(el => parseFloat(el.getAttribute('stroke-dasharray')))")
        labels = loc('#chart button span').all_text_contents()
        assert len(segments) == len(labels) > 0
        assert abs(sum(segments) - (100 if group else 0)) < 1e-6
        for label, share in zip(labels, segments):
            total = sum((r.get('status') or 'Not reported') == label for r in group)
            assert abs(share - 100*total/(len(group) or 1)) < 1e-6

    check_iris(records)
    loc('#chart button').first.click()
    check_iris(records)
    status = loc('#status').input_value()
    count = sum((r.get('status') or 'Not reported') == status for r in records)
    expect(loc('#count')).to_have_text(f'{count:,}')
    with page.expect_download() as dl:
        loc('#export').click()
    with open(dl.value.path(), encoding='utf-8', newline='') as f:
        rows = list(csv.DictReader(f))
        assert len(rows)==count and all((r['status'] or 'Not reported')==status for r in rows)
    loc('#chart button').first.click()
    expect(loc('#status')).to_have_value('')
    loc('#next').click()
    first = loc('#results button').first
    expect(first).to_have_attribute('aria-current', 'true')
    loc('#previous').click()
    loc('#results button').nth(2).click()
    expect(loc('#detail h2')).to_have_text(loc('#results button strong').nth(2).inner_text())
    if width<760:
        assert loc('#detail').bounding_box()['y'] < 240
        loc('.up').click()
    loc('#query').fill('nothing_matches_a69fd')
    assert loc('#export').is_disabled()
    check_iris([])
    loc('#assessed').click()
    expect(loc('#count')).to_have_text(f'{len(linked):,}')
    loc('#reset').click()
    loc('#pi').click()
    expect(loc('#personal')).to_have_value('Yes')
    check_iris([r for r in records if r.get('personal') == 'Yes'])
    loc('#examples button').first.click()
    assert loc('#query').input_value() and loc('#results button').count()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    by_id = {r['id']: r for r in records}
    for pair in data['comparisons']:
        ids = [item['id'] for item in pair['records']]
        slug = pair['slug']
        loc(f'[data-pair="{slug}"]').focus()
        page.keyboard.press('Enter')
        expect(loc('#question')).to_have_text(pair['question'])
        expect(loc('#picker [aria-pressed=true]')).to_have_text(pair['label'])
        assert loc('#share').get_attribute('href') == '#compare-' + slug
        assert loc('#takeaway a').get_attribute('href') == pair['url']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        for i, key in enumerate(ids):
            entry = loc('#stories article').nth(i)
            assert entry.locator('.reported strong').all_text_contents() == [
                by_id[key].get(k, 'Not reported') for k in ('personal', 'notice')]
            assert entry.locator('a').get_attribute('href') == '#' + key
            entry.locator('a').click()
            expect(loc('#detail')).to_contain_text(key)
            if by_id[key].get('assessment'):
                expect(loc('#detail a[href$=".pdf"]')).to_have_attribute('href', by_id[key]['assessment']['evidence'])
        loc('#both').click()
        expect(loc('#count')).to_have_text('2')
        check_iris([by_id[key] for key in ids])
        with page.expect_download() as dl:
            loc('#export').click()
        with open(dl.value.path(), encoding='utf-8', newline='') as f:
            rows = list(csv.DictReader(f))
            assert {r['id'] for r in rows} == set(ids)
            assert all(r['notice'] == by_id[r['id']].get('notice', '') for r in rows)
        loc('#remove-pair').click()
        expect(loc('#count')).to_have_text(f'{len(records):,}')
        page.goto(root + '#compare-' + slug)
        expect(loc('#compare')).to_be_focused()
        expect(loc('#picker [aria-pressed=true]')).to_have_text(pair['label'])
    page.goto(root + '#compare-no-longer-published')
    expect(loc('#unavailable-link')).to_contain_text('unavailable')
    loc('#reset').click()
    expect(loc('#unavailable-link')).to_have_count(0)
    check_iris(records)
    assert not errors, errors
    page.close()

if __name__ == '__main__':
    data = json.loads((DIST/'register.json').read_text())
    with ThreadingHTTPServer(('127.0.0.1',0), partial(Handler,directory=str(DIST))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (1280,390,320):
            check(browser,f'http://127.0.0.1:{server.server_port}/',width,data)
        browser.close()
        server.shutdown()
    print('Reviewed comparisons, record links, status chart, results, CSV, filters and mobile navigation passed.')
