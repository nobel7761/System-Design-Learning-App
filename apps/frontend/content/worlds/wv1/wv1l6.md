---
id: wv1l6
world: wv1
order: 6
title: "🔧 LAB: Pattern Matching with Regular Expressions"
titleEn: "LAB: Pattern Matching with Regular Expressions"
estMinutes: 35
type: workshop
---

> **🔧 LAB EXAM — Poridhi.io-র user-data audit (৩৫ মিনিট)**
> anchor (`^`/`$`), character class (`[...]`), quantifier (`+`/`{n}`), alternation (`|`) — সবগুলো আজ একসাথে, real ডেটার উপর। grep, sed, awk — তিনটাতেই একই regex-ভাষা কাজে লাগবে।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- `grep -E` দিয়ে anchor/class/quantifier/alternation — সবগুলো একসাথে ব্যবহার
- `sed -E` দিয়ে capture group (`()`) আর backreference (`\1 \2`) দিয়ে date পুনর্বিন্যাস
- `awk` -এ `~` আর `!~` — field-ভিত্তিক regex ম্যাচিং

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
