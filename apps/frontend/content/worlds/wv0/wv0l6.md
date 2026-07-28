---
id: wv0l6
world: wv0
order: 6
title: "User Account Management in Linux"
titleEn: "LAB: User Account Management in Linux"
estMinutes: 30
type: workshop
---

> **🔧 LAB EXAM — একজন user-এর প্রথম দিন থেকে সুপারপাওয়ার পর্যন্ত (৩০ মিনিট)**
> user বানাও, password দাও, তার ঘর আর shell বদলাও, sudo group-এ ঢুকিয়ে দাও — তারপর নিজেই সেই user হয়ে দেখো কী কাজ করে, কী করে না। শেষে lock/unlock আর বিদায়।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- `su - <user>` — নিজের identity বদলে সেই user হয়ে যাওয়া; `exit` দিয়ে ফিরে আসা
- `login <user>` — আরেকভাবে login করা; account lock থাকলে ঠিক `Login incorrect` দেখাবে
- টার্মিনালের prompt এখন থেকে **সত্যিই বদলাবে** — `root@lab:~#` থেকে `joker@lab:~$`, ঠিক কে এখন কমান্ড চালাচ্ছে সেটা বোঝাতে
- `sudo` এখন **সত্যিই যাচাই করে** — sudo group-এ না থাকলে `sudo` চালানোই যাবে না

## 📖 একটা ফাঁদ আগেই জেনে রাখো

`su - <user>` করার আগে সেই user-এর home directory তৈরি না থাকলে, su একটা warning দেখাবে (directory change করতে ব্যর্থ) — কিন্তু তারপরও **login হয়ে যাবে**! এই ল্যাবে ঠিক এই সমস্যাটাই সমাধান করবে — নিজে হাতে ঘর বানিয়ে, মালিকানা আর permission ঠিক করে।

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
