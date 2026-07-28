---
id: wv1l5
world: wv1
order: 5
title: "🔧 LAB: Bulk File Editing with sed"
titleEn: "LAB: Bulk File Editing with sed"
estMinutes: 35
type: workshop
---

> **🔧 LAB EXAM — Poridhi.io-র production release, নিজে হাতে (৩৫ মিনিট)**
> sed লেসনে যা শিখেছিলে, আজ একটা আসল রিলিজের গল্পে: staging থেকে production, debug লগ বন্ধ, একাধিক ফাইলে একসাথে, আর একটা reusable script।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- `sed`, `sed -i`, `sed -i.bak` — আগের লেসনের concept, আজ হাতে-কলমে
- একাধিক ফাইলে একসাথে (`*.conf` glob) সেই একই বদল
- `sed -i -f script.sed` — নিয়ম আলাদা ফাইলে রেখে পুনর্ব্যবহার

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
