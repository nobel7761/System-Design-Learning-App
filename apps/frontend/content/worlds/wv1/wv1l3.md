---
id: wv1l3
world: wv1
order: 3
title: "sed — লাইন-ভিত্তিক সম্পাদক, না খুলেই ফাইল বদলে ফেলা"
titleEn: "Introduction to Sed"
estMinutes: 40
type: lesson
---

> **📖 SESSION — পড়ো, বোঝো, কুইজ দাও (৪০ মিনিট)**
> vim/nano-এ ফাইল খুলে হাতে বদলানো একটা ফাইলে চলে, ৫০টা ফাইলে না। আজকের অস্ত্র — `sed` — একটাও ফাইল না খুলেই, এক কমান্ডে ৫০টাতেই বদল আনবে।

---

## 🎬 HOOK — Poridhi.io-র রিলিজ রাত

Poridhi.io টিমের staging থেকে production-এ যাওয়ার রাত। তিনটা service-এর config ফাইলে (`api.conf`, `worker.conf`, `scheduler.conf`) সবখানে লেখা `staging-host.poridhi.io` — production-এ যেতে হলে সবগুলোতে `prod-host.poridhi.io` বসাতে হবে, সাথে debug লগগুলোও বন্ধ করতে হবে।

তিনটা ফাইল, প্রতিটায় একাধিক জায়গায় "staging" শব্দটা — vim খুলে খুলে বদলাবে? একটা টাইপো হলেই production-এ ভুল host নিয়ে সার্ভিস চালু হয়ে যাবে। আজকের অস্ত্র দিয়ে এটা **এক লাইনে, সব ফাইলে, নির্ভুলভাবে:**

```bash
sed -i 's/staging/prod/g' configs/*.conf
```

একটা লাইন, তিনটা ফাইল, নিখুঁত বদল। আজ শিখবে ঠিক কীভাবে এই এক লাইনটা কাজ করে — আর কেন এটা vim-এর manual edit-এর চেয়ে অনেক নিরাপদ।

---

## 🤔 WHY — কনফিগ, ডিপ্লয়মেন্ট, স্ক্রিপ্ট — সবখানে sed

1. **CI/CD pipeline-এ config বদলানোর প্রধান টুল** — environment-ভিত্তিক (staging/prod) মান বসানো, version number আপডেট করা, template ফাইল থেকে আসল ফাইল বানানো — সব জায়গায় sed।
2. **Bulk রিফ্যাক্টরিং** — কোনো ফাংশনের নাম বদলাতে হবে ১০০টা ফাইলে? IDE-র "Find & Replace All" যা করে, sed সেটাই টার্মিনাল থেকে, script-এ, automated ভাবে করে।
3. **Interview-র ক্লাসিক প্রশ্ন:** _"একটা ফাইলে সব জায়গায় X বদলে Y করো, কিন্তু আগেরটার একটা backup-ও রাখো"_ — এক কমান্ডে উত্তর, একটু পরেই দেখবে।

---

## 🧭 CONCEPT JOURNEY

### Step 1: sed আসলে কী — "stream editor"

`sed` = **s**tream **ed**itor। নাম দিয়েই বোঝা যায় দর্শনটা — এটা vim/nano-র মতো **interactive editor না** (যেখানে তুমি cursor সরিয়ে হাতে বদলাও), বরং একটা **ব্যাচ প্রসেসর** — ফাইলটা এক স্রোত (stream) হিসেবে লাইন-বাই-লাইন পড়ে, প্রতিটা লাইনে তোমার দেওয়া নিয়ম প্রয়োগ করে, ফলাফল বের করে দেয়।

> **🏭 Analogy:** vim হলো একজন **কারিগর** যে বসে বসে হাতে একটা একটা করে জিনিস ঠিক করে। sed হলো একটা **অটোমেটেড কনভেয়ার-বেল্ট মেশিন** — একটা নিয়ম শিখিয়ে দিলে, হাজার হাজার আইটেম (লাইন) একই নিয়মে, একই গতিতে, ক্লান্তি ছাড়াই প্রসেস করে দেয়। একটা মেশিনের নিয়ম ৫০টা কারখানায় (ফাইলে) বসিয়ে দিতে পারো — মানুষ দিয়ে সেটা করালে ভুলের সম্ভাবনা বহুগুণ বাড়ে।

ডিফল্টে sed **কখনো আসল ফাইল বদলায় না** — শুধু ফলাফল স্ক্রিনে (stdout) দেখায়:

```bash
sed 's/old/new/' file.conf > updated.conf   # নতুন ফাইলে লেখে, আসলটা অক্ষত
```

### Step 2: `s///` — মূল অস্ত্র, substitution

```bash
sed 's/staging/prod/' file.conf
```

গঠন পড়ো: **`s` (substitute) / pattern / replacement / flags`**। slash (`/`) তিনটা অংশকে আলাদা করে। ডিফল্টে **প্রতি লাইনে প্রথম মিলটাই** বদলায়:

```
staging-host.poridhi.io staging-backup   →   prod-host.poridhi.io staging-backup
                                                                    ↑ দ্বিতীয়টা বদলায়নি!
```

সবগুলো বদলাতে flag `g` (global, ওই লাইনের সব মিল):

```bash
sed 's/staging/prod/g' file.conf
```

> **⚠️ `g` ভুলে যাওয়া — সবচেয়ে কমন ফাঁদ।** একই লাইনে পুনরাবৃত্তি থাকলে, `g` ছাড়া শুধু প্রথমটাই বদলাবে, বাকিগুলো আগের মতোই থেকে যাবে — কিন্তু কমান্ড কোনো error দেবে না, চুপচাপ আংশিক কাজ করবে। এই নীরব আংশিক-বদল-ই প্রোডাকশনে সবচেয়ে বিপজ্জনক।

**Delimiter বদলানো যায়** — path-এর ভেতরে `/` থাকলে বিভ্রান্তি এড়াতে অন্য চিহ্ন ব্যবহার করো:

```bash
sed 's/\/var\/www/\/srv\/app/' file    # / দিয়ে path — escape করতে হচ্ছে, বিশ্রী
sed 's#/var/www#/srv/app#' file        # # দিয়ে — অনেক পরিষ্কার
```

### Step 3: `-i` — in-place edit, আসল ফাইলেই বদল

```bash
sed -i 's/staging/prod/g' api.conf       # api.conf সরাসরি বদলে যায়
sed -i.bak 's/staging/prod/g' worker.conf # বদলানোর আগে worker.conf.bak নামে backup রাখে
```

`-i` (in-place) দিলে sed নিজে থেকেই ফাইলটা আপডেট করে দেয় — আর কোনো `>` লাগে না। `-i.bak` দিলে বদলানোর **আগের** কপিটা `.bak` extension-সহ সেভ হয়ে যায় — ভুল হলে ফিরে যাওয়ার রাস্তা খোলা থাকে।

> **🍎 macOS/BSD ফাঁদ (সত্যিকারের, তুমি নিজেও পড়তে পারো):** GNU/Linux-এ `sed -i 's/x/y/' file` চলে, কিন্তু macOS-এর ডিফল্ট sed (BSD sed) **backup extension আলাদাভাবে বাধ্যতামূলক চায়** — `sed -i '' 's/x/y/' file` (খালি quote সহ), নাহলে error দেবে অথবা ভুল করে তোমার pattern-টাকেই backup extension হিসেবে ধরে নেবে! Docker container বা CI (সাধারণত Linux/GNU sed) আর নিজের Mac-এ (BSD sed) একই কমান্ড আলাদা আচরণ করতে পারে — এটা বাস্তব জীবনের একটা বিখ্যাত বিভ্রান্তি।

### Step 4: address — কোন লাইনে প্রয়োগ হবে

সব লাইনে না, **নির্দিষ্ট লাইনে** কমান্ড চালাতে চাইলে address দাও:

```bash
sed '3s/staging/prod/' file          # শুধু ৩ নম্বর লাইনে
sed '2,4s/staging/prod/' file        # ২ থেকে ৪ নম্বর লাইন
sed '$s/staging/prod/' file          # $ = শেষ লাইন
sed '/^HOST=/s/staging/prod/' file   # যে লাইন HOST= দিয়ে শুরু, শুধু সেখানে
```

শেষেরটা সবচেয়ে গুরুত্বপূর্ণ — **pattern-address**: "যেসব লাইন এই প্যাটার্নে মেলে, শুধু তাদের উপর কাজ করো।" `/pattern/` অংশটা একটা ফিল্টার, তারপরের `s/.../.../` সেই ফিল্টার হওয়া লাইনেই প্রয়োগ হয়।

### Step 5: `d` — লাইন মোছা

substitution ছাড়াও sed **পুরো লাইন মুছে ফেলতে** পারে:

```bash
sed '/^DEBUG=/d' file        # DEBUG= দিয়ে শুরু লাইন মুছে ফেলো
sed '/^$/d' file             # ফাঁকা লাইন মুছে ফেলো (blank line)
sed '/^#/d' file             # comment লাইন (# দিয়ে শুরু) মুছে ফেলো
```

একাধিক নিয়ম **সেমিকোলন (`;`) দিয়ে একই কমান্ডে** জুড়ে দেওয়া যায়:

```bash
sed -i '/^DEBUG=/d; /^LOG_LEVEL=/d; /^$/d; /^#/d' file.conf
```

চার লাইনের কাজ, এক sed কমান্ডে — DEBUG লাইন, LOG_LEVEL লাইন, ফাঁকা লাইন, আর comment — সব বাদ।

### Step 6: extended regex আর capture group

আগের লেসনে `grep -E` শিখেছিলে — sed-এও ঠিক একই জিনিস `-E` (বা `-r`) দিয়ে:

```bash
sed -E 's/([0-9]{4})-([0-9]{2})-([0-9]{2})/\3-\2-\1/' file
```

এখানে `()` দিয়ে তিনটা **capture group** বানানো হলো (বছর, মাস, দিন), আর replacement-এ `\1`, `\2`, `\3` দিয়ে সেগুলো **উল্টো ক্রমে** আবার বসানো হলো — `2024-01-15` হয়ে গেল `15-01-2024`। এটাই sed-এর সবচেয়ে শক্তিশালী ক্ষমতা: শুধু বদলানো না, **পুনর্বিন্যাস** করা।

### Step 7: একাধিক ফাইল, আর script ফাইল

```bash
sed -i 's/staging/prod/g' configs/*.conf   # glob দিয়ে সব .conf ফাইলে একসাথে
```

নিয়ম অনেক বড় হয়ে গেলে (৪-৫টা `s///`/`d`), সরাসরি টার্মিনালে না লিখে একটা **script ফাইলে** রাখা যায়:

```
# cleanup.sed
s/staging/prod/g
/^DEBUG=/d
/^LOG_LEVEL=/d
/^$/d
/^#/d
```

```bash
sed -i -f cleanup.sed test.conf   # -f দিয়ে script ফাইল থেকে নিয়ম পড়ো
```

এতে নিয়মগুলো version-control-এ রাখা যায়, পুনর্ব্যবহারযোগ্য হয় — একই cleanup script একাধিক প্রজেক্টে খাটানো যায়।

### Step 8: `-n` + `p` — grep-এর মতো, কিন্তু sed দিয়ে

sed শুধু বদলায় না, চাইলে **শুধু নির্দিষ্ট লাইন প্রিন্টও** করতে পারে (grep-এর মতো আচরণ):

```bash
sed -n '/ERROR/p' file    # শুধু ERROR-যুক্ত লাইন দেখাও, বাকি সব চুপ
```

`-n` মানে "ডিফল্ট auto-print বন্ধ করো", আর `p` flag মানে "যেখানে মিলবে, স্পষ্ট করে প্রিন্ট করো"। এই কম্বো ছাড়া sed ডিফল্টে **প্রতিটা লাইন এমনিতেই দেখিয়ে দেয়** (বদলানো হোক বা না হোক) — `-n` না দিলে তুমি ডাবল আউটপুট পাবে।

---

## 🔬 TRACING

```animation
{"type":"trace","title":"Poridhi.io-র production release — এক ফাইলে সব বদল","code":["cat api.conf","sed 's/staging/prod/g' api.conf","sed -i 's/staging/prod/g' api.conf","cat api.conf","sed -i '/^DEBUG=/d; /^$/d' api.conf","cat api.conf"],"steps":[
 {"line":1,"out":"HOST=staging-host.poridhi.io\nPORT=8080\nDEBUG=true\n\nCACHE_HOST=staging-cache.poridhi.io","note":"আসল ফাইল — staging মান, একটা DEBUG লাইন, একটা ফাঁকা লাইন"},
 {"line":2,"out":"HOST=prod-host.poridhi.io\nPORT=8080\nDEBUG=true\n\nCACHE_HOST=prod-cache.poridhi.io","note":"শুধু স্ক্রিনে বদলে দেখালো — -i নেই বলে আসল ফাইল এখনো অপরিবর্তিত!"},
 {"line":3,"vars":{"api.conf":"স্থায়ীভাবে বদলে গেছে"},"note":"-i দেওয়াতে এবার সত্যিই ফাইলে লেখা হলো"},
 {"line":4,"out":"HOST=prod-host.poridhi.io\nPORT=8080\nDEBUG=true\n\nCACHE_HOST=prod-cache.poridhi.io","note":"cat দিয়ে প্রমাণ — ফাইলটা সত্যিই permanent বদলে গেছে"},
 {"line":5,"vars":{"api.conf":"DEBUG আর ফাঁকা লাইন বাদ"},"note":"একই কমান্ডে দুটো নিয়ম (;  দিয়ে জোড়া) — DEBUG লাইন আর ফাঁকা লাইন, দুটোই মুছে গেল"},
 {"line":6,"out":"HOST=prod-host.poridhi.io\nPORT=8080\nCACHE_HOST=prod-cache.poridhi.io","note":"চূড়ান্ত ফাইল — পরিষ্কার, শুধু আসল key=value গুলো"}
]}
```

### 🧪 নিজে চেষ্টা করো

```reveal
{"prompt":"sed 's/error/ERROR/' log.txt চালানোর পর log.txt ফাইলটা আসলে কী অবস্থায় থাকবে?","code":"sed 's/error/ERROR/' log.txt","answer":"log.txt একদমই অপরিবর্তিত থাকবে — বদলানো টেক্সট শুধু স্ক্রিনে (stdout) দেখানো হয়েছে। ফাইলে লিখতে হলে -i লাগতো, অথবা > দিয়ে নতুন ফাইলে রিডাইরেক্ট করতে হতো।","explanation":"sed ডিফল্টে কখনো input ফাইল বদলায় না — এটা একটা filter, নিরাপত্তার জন্যই এই ডিফল্ট আচরণ। -i স্পষ্টভাবে না চাইলে ফাইল অক্ষত থাকে, যা ভুলবশত ফাইল নষ্ট হওয়া থেকে বাঁচায়।"}
```

```reveal
{"prompt":"একই লাইনে 'staging' শব্দটা দুইবার আছে: 'staging-host connects to staging-db'। sed 's/staging/prod/' (g flag ছাড়া) চালালে ফলাফল কী?","code":"echo 'staging-host connects to staging-db' | sed 's/staging/prod/'","answer":"prod-host connects to staging-db — শুধু প্রথম মিলটাই বদলেছে, দ্বিতীয় staging-db আগের মতোই রয়ে গেছে।","explanation":"g (global) flag ছাড়া sed প্রতি লাইনে শুধু প্রথম মিলটাই বদলায়। এই আংশিক বদল কোনো error/warning ছাড়াই ঘটে যায় — production script-এ g ভুলে যাওয়া একটা নীরব কিন্তু বিপজ্জনক ভুল।"}
```

---

## 🚫 COMMON MISTAKES

**১. `g` flag ভুলে যাওয়া** — একই লাইনে একাধিক মিল থাকলে শুধু প্রথমটাই বদলাবে, চুপচাপ।

**২. `-i` ছাড়া চালিয়ে ভাবা ফাইল বদলে গেছে** — ডিফল্টে sed শুধু stdout-এ দেখায়, ফাইল অক্ষত থাকে।

**৩. macOS-এ Linux-এর মতো `sed -i 's/x/y/' file` লেখা** — BSD sed-এ backup extension আর্গুমেন্ট বাধ্যতামূলক (`-i ''`)। এটা না জানলে script Linux CI-তে চলবে, নিজের Mac-এ error দেবে (বা উল্টো)।

**৪. path-এর ভেতরে `/` থাকা সত্ত্বেও delimiter হিসেবে `/` ব্যবহার করা** — escape (`\/`) করতে গিয়ে পড়া কঠিন হয়ে যায়। বিকল্প delimiter (`#`, `|`) বেছে নিলে অনেক পরিষ্কার।

**৫. `-i` দিয়ে ভুল pattern চালিয়ে backup ছাড়া ফেলা** — `-i.bak` ছাড়া in-place edit-এ ভুল হলে ফিরে যাওয়ার কোনো রাস্তা থাকে না। বড় বা গুরুত্বপূর্ণ ফাইলে সবসময় প্রথমে backup extension সহ চালানো ভালো অভ্যাস।

---

## 📋 আজকের cheat-table

| কাজ                     | কমান্ড                           | মনে রাখো                 |
| ----------------------- | -------------------------------- | ------------------------ |
| বদলাও (স্ক্রিনে দেখাও)  | `sed 's/old/new/' file`          | ফাইল বদলায় না           |
| সব মিল বদলাও            | `sed 's/old/new/g' file`         | g ছাড়া শুধু প্রথমটা     |
| ফাইলেই বদলাও            | `sed -i 's/old/new/g' file`      | আসল ফাইল পাল্টে যায়     |
| backup রেখে বদলাও       | `sed -i.bak 's/old/new/g' file`  | file.bak-এ আগেরটা        |
| নির্দিষ্ট লাইনে         | `sed '3s/.../.../' file`         | address                  |
| pattern-address         | `sed '/^HOST=/s/.../.../ ' file` | ফিল্টার হওয়া লাইনে      |
| লাইন মোছা               | `sed '/pattern/d' file`          | delete                   |
| একাধিক নিয়ম            | `sed '/a/d; s/b/c/'`             | সেমিকোলন দিয়ে জোড়া     |
| capture group           | `sed -E 's/(a)(b)/\2\1/'`        | \1 \2 দিয়ে পুনর্বিন্যাস |
| একাধিক ফাইলে            | `sed -i 's/.../.../ ' *.conf`    | glob                     |
| script ফাইল থেকে        | `sed -i -f script.sed file`      | পুনর্ব্যবহারযোগ্য নিয়ম  |
| শুধু matched লাইন দেখাও | `sed -n '/pat/p' file`           | grep-এর বিকল্প           |

---

## 🎯 Key Takeaways

1. `sed` একটা **stream editor** — লাইন-বাই-লাইন প্রসেস করে, ডিফল্টে ফাইল বদলায় না, শুধু stdout-এ দেখায়।
2. `s/pattern/replacement/g` — মূল substitution; `g` ছাড়া শুধু প্রথম মিল।
3. `-i` = in-place (আসলেই ফাইল বদলে যায়); `-i.bak` = backup রেখে বদলানো — macOS/BSD-তে `-i ''` লাগে, আলাদা।
4. address (`3`, `2,4`, `$`, `/pattern/`) দিয়ে নির্দিষ্ট লাইনে সীমিত করা যায়; `d` দিয়ে পুরো লাইন মোছা যায়।
5. Capture group (`\1`, `\2`) দিয়ে টেক্সট শুধু বদলানো না, **পুনর্বিন্যাসও** করা যায় — sed-কে grep-এর চেয়ে অনেক শক্তিশালী বানায়।

---

## 🎤 Interview-এ যদি জিজ্ঞেস করে...

**Q: sed আর grep-এর মূল পার্থক্য কী?**

> grep শুধু **বাছাই** করে — pattern মিললে পুরো লাইন দেখায়, ভেতরের টেক্সট বদলায় না। sed লাইনের **ভেতরের টেক্সট বদলাতে/মুছতে** পারে — এবং in-place ফাইলও আপডেট করতে পারে (grep পারে না)।

**Q: একটা কনফিগ ফাইলের সব "staging" শব্দ "prod" করতে হবে, কিন্তু আগেরটার backup-ও লাগবে — একটা কমান্ডে কীভাবে করবে?**

> `sed -i.bak 's/staging/prod/g' file.conf` — `-i.bak` একই সাথে in-place বদলায় আর বদলানোর আগের কপিটা `file.conf.bak` নামে সেভ করে রাখে।

**Q: sed script কেন production automation-এ risky হতে পারে, আর কীভাবে নিরাপদ করবে?**

> `-i` সরাসরি ফাইল বদলে দেয়, ভুল pattern দিলে সাইলেন্টলি ডেটা নষ্ট হতে পারে। নিরাপদ practice: প্রথমে `-i` ছাড়া চালিয়ে output preview করা, backup extension (`-i.bak`) ব্যবহার করা, আর automation script-এ চালানোর আগে dry-run/test environment-এ যাচাই করা।

---

## ➡️ WHAT'S NEXT?

কুইজ দাও। তারপর **awk** — শুধু বদলানো না, কলাম ধরে হিসাব-নিকাশ, শর্ত মিলিয়ে ফিল্টার করা, আর রিপোর্ট বানানোর আসল ইঞ্জিন। sed যেখানে থামে, awk ঠিক সেখান থেকে শুরু করে। 🐧
