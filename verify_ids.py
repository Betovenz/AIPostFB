from bs4 import BeautifulSoup
import re

with open('web/index.html', 'r', encoding='utf-8') as f:
    html = f.read()

soup = BeautifulSoup(html, 'html.parser')

with open('web/index.backup.html', 'r', encoding='utf-8') as f:
    backup_html = f.read()

backup_js_match = re.search(r'<script>(.*?)</script>\s*</body>', backup_html, re.DOTALL)
backup_js = backup_js_match.group(1)
needed_backup_ids = sorted(list(set(re.findall(r"getElementById\(['\"]([^'\"]+)['\"]\)", backup_js))))

with open('web/video-studio.js', 'r', encoding='utf-8') as f:
    video_js = f.read()
needed_video_ids = sorted(list(set(re.findall(r"getElementById\(['\"]([^'\"]+)['\"]\)", video_js))))

all_needed_ids = sorted(list(set(needed_backup_ids + needed_video_ids)))

present_ids = set([el['id'] for el in soup.find_all(id=True)])

missing = [x for x in all_needed_ids if x not in present_ids]
print(f"Total needed IDs: {len(all_needed_ids)}")
print(f"Present in web/index.html: {len(all_needed_ids) - len(missing)}")
print(f"Missing count: {len(missing)}")
if missing:
    print("Missing IDs:", missing)
else:
    print("ALL NEEDED IDS ARE 100% PRESENT! PERFECT!")
