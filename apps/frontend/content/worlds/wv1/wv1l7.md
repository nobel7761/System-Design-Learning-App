---
id: wv1l7
world: wv1
order: 7
title: "🔧 LAB: Linux Pipes and I/O Redirection"
titleEn: "LAB: Linux Pipes and I/O Redirection"
estMinutes: 40
type: workshop
---

> **🔧 LAB EXAM — Poridhi.io-র সার্ভার লগ বিশ্লেষণ (৪০ মিনিট)**
> stdout, stderr, stdin — তিনটা আলাদা স্ট্রিম। `>`/`>>` দিয়ে redirect, `<` দিয়ে input, `2>`/`2>&1`/`/dev/null` দিয়ে error handle, আর `|` দিয়ে চেইন — আজ সবগুলো একসাথে, real লগ ডেটার উপর।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- `>` (overwrite) বনাম `>>` (append) — একই কমান্ড দুইবার চালিয়ে নিজের চোখে প্রমাণ
- `<` — input redirection, filename argument ছাড়াই একটা ফাইলকে stdin বানানো
- `2>`, `2>&1`, `/dev/null` — stderr আলাদাভাবে ফাইলে, stdout-এর সাথে মিলিয়ে, অথবা একদম discard
- `grep | wc`, `awk | sort | uniq -c | sort -rn`, `grep | sort | uniq | wc` — মাল্টি-স্টেজ pipe chain
- `tee` — pipe ভেঙে না দিয়েই মাঝপথে ফাইলে সেভ

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
