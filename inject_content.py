#!/usr/bin/env python3
"""Inject a new article into content-data.json for the unified article template.

Rules (2026-12-21, Said: NEVER delete blogs/articles):
- Existing articles/products are never removed, truncated or reordered.
- New article id is max(existing ids) + 1, so URLs (article.html?id=ai-<id>)
  never collide with or replace an older article.
- Publication date AND time are the real UTC injection time (publishedAt);
  the template shows a time only because this timestamp truly exists.
- Author/source are truthful ("MindWeave Team" / "MindWeave"); no invented
  prices, ratings, sales or stats are written.
- Fields match article.html + assets/article-template.js: localized
  title/excerpt/category/content, icon, image fallback, publishedDate.
"""
import json
import os
import sys
from datetime import datetime, timezone

AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
             "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]


def extract_blog_info(blog_text):
    lines = [ln.strip() for ln in blog_text.strip().split("\n") if ln.strip()]
    title = lines[0].lstrip("#").strip()[:100] if lines else "مقالة جديدة"
    excerpt = " ".join(lines[1:4]).replace("##", "").strip()[:200] if len(lines) > 1 else title
    return title, excerpt, blog_text.strip()


def next_id(items):
    return max((int(i.get("id", 0)) for i in items if str(i.get("id", "")).isdigit()), default=0) + 1


def update_content_data(blog_file, product_file=None):
    content_data_path = "content-data.json"
    if os.path.exists(content_data_path):
        with open(content_data_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = {"lastUpdate": None, "products": [], "blog": []}
    data.setdefault("blog", [])
    data.setdefault("products", [])
    before_blog = len(data["blog"])
    before_products = len(data["products"])

    with open(blog_file, "r", encoding="utf-8") as f:
        blog_content = f.read()
    title, excerpt, full_content = extract_blog_info(blog_content)
    if not full_content:
        raise ValueError("blog file is empty; nothing injected, nothing deleted")

    now = datetime.now(timezone.utc)
    new_blog = {
        "id": next_id(data["blog"]),
        "category": {"ar": "ذكاء اصطناعي", "en": "Artificial Intelligence",
                     "es": "Inteligencia artificial", "fr": "Intelligence artificielle"},
        "icon": "🧠",
        "title": {"ar": title, "en": title},
        "excerpt": {"ar": excerpt, "en": excerpt},
        "date": "%d %s %d" % (now.day, AR_MONTHS[now.month - 1], now.year),
        "publishedDate": now.strftime("%Y-%m-%d"),
        "publishedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "author": "MindWeave Team",
        "source": "MindWeave",
        "image": "assets/og-image.png",
        "content": {"ar": full_content, "en": full_content},
    }
    data["blog"].append(new_blog)  # append only: preserve every existing article and its URL

    if product_file:
        with open(product_file, "r", encoding="utf-8") as f:
            lines = [ln.strip() for ln in f.read().strip().split("\n") if ln.strip()]
        if lines:
            name = lines[0].lstrip("#").strip()[:60]
            desc = " ".join(lines[1:3])[:150] if len(lines) > 1 else name
            data["products"].append({
                "id": next_id(data["products"]),
                "name": {"ar": name, "en": name},
                "description": {"ar": desc, "en": desc},
                "category": {"ar": "منتجات رقمية", "en": "Digital Products"},
                "emoji": "✨",
            })

    assert len(data["blog"]) == before_blog + 1, "article count must only grow"
    assert len(data["products"]) >= before_products, "products must never shrink"
    data["lastUpdate"] = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    with open(content_data_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("Article injected: id=ai-%d title=%s publishedAt=%s" % (new_blog["id"], title, new_blog["publishedAt"]))
    print("Articles: %d -> %d (none deleted)" % (before_blog, len(data["blog"])))


if __name__ == "__main__":
    if len(sys.argv) > 1:
        update_content_data(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
    else:
        print("Usage: python3 inject_content.py <blog_file> [product_file]")
