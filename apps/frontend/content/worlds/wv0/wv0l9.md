---
id: wv0l9
world: wv0
order: 9
title: "Linux User Modification"
titleEn: "LAB: Linux User Modification"
estMinutes: 30
type: workshop
---

> **🔧 LAB EXAM — একজন user-এর পুরো জীবনচক্র (৩০ মিনিট)**
> `usermod` দিয়ে একজন user-এর প্রায় সবকিছু বদলানো যায় — shell, username, home, UID, password-aging, comment। আজ সবগুলো, এক user-এর গল্পে। শেষে এক লাইনের কমান্ডে সব একসাথে।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- `usermod`-এর নতুন flag-রা: `-s` (shell), `-l` (username বদল), `-d` + `-m` (home সরানো), `-u` (UID বদল), `-c` (comment), `-e` (expiration)
- `chage` — password-এর বয়স নিয়ন্ত্রণ (`-l` দেখা, `-M` max days, `-d 0` দিয়ে জোর করে পরের বার password বদলানো)
- `passwd <user>` এবং `passwd -S` — password সেট আর lock-status দেখা
- `groupdel` — দল স্থায়ীভাবে মুছে ফেলা

## 📖 একটা কাঁটা আগেই জেনে রাখো

`usermod -l` দিয়ে শুধু **username বদলায়**, home directory **বদলায় না** — সেটার জন্য আলাদা `-d` (+ ফাইল সরাতে `-m`)। দুটোকে এক ধরে নিলে ভুল হবে — ল্যাবেই সেটা চোখে পড়বে।

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
