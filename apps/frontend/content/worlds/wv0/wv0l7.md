---
id: wv0l7
world: wv0
order: 7
title: "Managing Sudo Access for System Administration"
titleEn: "LAB: Managing Sudo Access"
estMinutes: 35
type: workshop
---

> **🔧 LAB EXAM — দুই রকম ক্ষমতা: পূর্ণ আর সংকীর্ণ (৩৫ মিনিট)**
> User Management লেসনে sudo group আর `/etc/sudoers` চিনেছিলে — আজ নিজে হাতে দুটো ভিন্ন লেভেলের ক্ষমতা বানাবে: **rootuser** (superadmin group-এর মাধ্যমে পূর্ণ sudo) আর **serviceop** (শুধু একটা নির্দিষ্ট কমান্ড, আর কিছুই না)।
> প্রথম চেষ্টায় সঠিক = পুরো নম্বর। **৯৫% = PASSED।**

---

## 🎮 নতুন যা দেখবে

- **`systemctl restart/status <service>`** — সার্ভিস পুনরায় চালু/অবস্থা দেখা (এখানে `sshd` দিয়ে demo)
- **`pidof <service>`** — চলমান process-এর PID (restart-এর আগে-পরে বদলে যায়, প্রমাণ হিসেবে)
- **`ps -eo pid,etime,cmd`** — process-এর তালিকা (pipe দিয়ে `grep`-এর সাথে জুড়ে নির্দিষ্ট process বের করা)
- এই সিমুলেটরে `visudo`-এর বদলে **`echo "..." | sudo tee -a /etc/sudoers`** ব্যবহার করবে — বাস্তবে সবসময় `visudo`/`visudo -f` ব্যবহার করবে (User Management লেসনের সেই সতর্কতা মনে আছে তো — সরাসরি editor দিয়ে খুললে সিনট্যাক্স ভুলে পুরো sudo সিস্টেম অচল হতে পারে)

## 📖 আজকের দুই চরিত্র

- **rootuser** — `superadmin` group-এর সদস্য, আর `/etc/sudoers`-এ `%superadmin ALL=(ALL) ALL` — মানে **পূর্ণ root ক্ষমতা**, যেকোনো কমান্ড
- **serviceop** — `/etc/sudoers.d/serviceop`-এ একটা **নির্দিষ্ট নিয়ম**, শুধু `systemctl restart sshd` আর `systemctl status sshd` — এর বাইরে কিচ্ছু না (এমনকি `systemctl stop sshd`-ও না!)

## 🧪 বোনাস — নিজে হাতে ভাঙো (স্কোর হবে না)

exam-এর শেষে serviceop হিসেবেই চেষ্টা করো:

```bash
sudo systemctl stop sshd
```

এটা **ব্যর্থ হবে** — `serviceop is not in the sudoers file`। কারণ `/etc/sudoers.d/serviceop`-এ শুধু `restart` আর `status` লেখা আছে, `stop` না। এখানেই বোঝা যায় "সংকীর্ণ ক্ষমতা" আসলে কতটা নির্দিষ্ট — একটা শব্দও বাড়তি লেখা নেই বলে, একটা শব্দও বাড়তি ক্ষমতাও নেই।

নিচে exam। শেষে কুইজ — দুটো মিলিয়ে লেসন complete। 🐧
