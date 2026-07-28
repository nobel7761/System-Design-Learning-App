---
id: wv1l9
world: wv1
order: 9
title: "🔧 LAB: Log Analysis with awk and grep"
titleEn: "LAB: Log Analysis with awk and grep"
estMinutes: 45
type: workshop
---

> **🔧 LAB EXAM — Poridhi.io-র সার্ভার ট্রাফিক বিশ্লেষণ (৪৫ মিনিট)**
> ২০ লাইনের একটা access log — কোন endpoint সবচেয়ে বেশি হিট হচ্ছে, কোন client সবচেয়ে বেশি রিকোয়েস্ট পাঠাচ্ছে, কোথায় সবচেয়ে বেশি 500 error হচ্ছে, আর প্রতিটা endpoint কত দ্রুত রেসপন্স দিচ্ছে — সব বের করবে grep আর awk দিয়ে। এটাই আসল DevOps-এর দৈনন্দিন কাজ।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- `grep -c`, `grep -v`, `grep -cE` — count, invert-match, extended regex দিয়ে দ্রুত সার্ভে
- `awk` associative array দিয়ে frequency table — endpoint আর client, দুই দিক থেকেই
- `awk ... | sort -rn` — count দিয়ে "top N" র‍্যাংকিং
- error-filtered aggregation — `$4 == 500 {count[$3]++}`
- `gsub()` দিয়ে ইউনিট (ms) সরিয়ে numeric aggregation — গড় response time
- `tee` দিয়ে বিশ্লেষণের ফলাফল রিপোর্ট ফাইলে সেভ

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
