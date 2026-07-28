---
id: wv1l8
world: wv1
order: 8
title: "🔧 LAB: Text Processing with grep, sed, and awk"
titleEn: "LAB: Text Processing with grep, sed, and awk"
estMinutes: 40
type: workshop
---

> **🔧 LAB EXAM — Poridhi.io-র employee ডেটাবেস পরিষ্কার আর বিশ্লেষণ (৪০ মিনিট)**
> একটা বাস্তব সমস্যা: department কলামে কেউ "Engineering" লিখেছে, কেউ "ENGINEERING", কেউ "engineering" — একই জিনিস, ভিন্ন কেস। grep দিয়ে সমস্যাটা খুঁজে বের করা, sed দিয়ে পরিষ্কার করা, তারপর awk দিয়ে আসল প্রশ্নের উত্তর বের করা — তিনটা টুল, এক workflow।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- `grep` (default) বনাম `grep -i` — case sensitivity বাস্তব ডেটায় কেন সমস্যা করে
- `grep -w` — "active" খুঁজতে গিয়ে "inactive"-ও ধরা পড়া বন্ধ করা
- `sed 's/.../.../gI'` — case-insensitive substitution দিয়ে একসাথে তিনটা variant normalize করা, নতুন ফাইলে সেভ
- `awk` — field extraction, একাধিক শর্তের filter, আর associative array + `END` দিয়ে group-by aggregation

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
