---
id: wv1l4
world: wv1
order: 4
title: "awk — কলাম ধরে হিসাব-নিকাশের রাজা"
titleEn: "Introduction to awk"
estMinutes: 40
type: lesson
---

> **📖 SESSION — পড়ো, বোঝো, কুইজ দাও (৪০ মিনিট)**
> grep বাছাই করে, sed বদলায় — কিন্তু "কোন endpoint সবচেয়ে বেশি hit হয়েছে?" বা "গড় salary কত?" — এই প্রশ্নের উত্তর দিতে হলে দরকার এমন একটা টুল যে **কলাম বোঝে, সংখ্যা গোনে, শর্ত মেলায়।** আজ সেই টুল — `awk`।

---

## 🎬 HOOK — GolpoTech-এর weekly রিপোর্ট

প্রতি সোমবার GolpoTech-এর ম্যানেজার একটাই প্রশ্ন করে: _"গত সপ্তাহে কোন API endpoint সবচেয়ে বেশি লোড খেয়েছে, আর কোনগুলোয় error বেশি?"_ হাতে আছে ৪০ লাইনের access log:

```
192.168.1.10 GET /api/users 200 14ms
192.168.1.12 POST /api/upload 500 891ms
...
```

grep দিয়ে ফিল্টার করা যায়, sed দিয়ে বদলানো যায় — কিন্তু **"৩ নম্বর কলাম গুনে, সবচেয়ে বেশি যেটা, সেটা বের করো"** — এটা সম্পূর্ণ ভিন্ন ধরনের কাজ। এখানেই awk-এর জাদু:

```bash
awk '{count[$3]++} END {for (ep in count) print count[ep], ep}' access.log | sort -rn | head -5
```

এক লাইনে, প্রতিটা endpoint কতবার এসেছে তার **সম্পূর্ণ frequency রিপোর্ট।** আজ শিখবে কীভাবে awk একই সাথে **পড়ে, গোনে, আর সিদ্ধান্ত নেয়** — একটা প্রায়-সম্পূর্ণ প্রোগ্রামিং ভাষা, শুধু এক লাইনের কমান্ডে।

---

## 🤔 WHY — যেখানে grep/sed থেমে যায়, awk সেখান থেকে শুরু করে

1. **কলাম-ভিত্তিক ডেটা (CSV, log, `ps`/`df`-এর আউটপুট) সবখানে awk রাজত্ব করে** — DevOps-এর প্রতিদিনের রিপোর্টিং, monitoring script-এর মেরুদণ্ড।
2. **grep/sed টেক্সট বোঝে, awk সংখ্যা আর কলাম বোঝে** — যোগফল, গড়, সর্বোচ্চ/সর্বনিম্ন, group-by — এসব শুধু awk-ই পারে এক লাইনে।
3. **Interview-র সবচেয়ে ভয় পাওয়া প্রশ্ন:** _"একটা log ফাইল থেকে প্রতিটা endpoint-এর average response time বের করো"_ — আজকের লেসন শেষে এটা তোমার কাছে রুটিন মনে হবে।

---

## 🧭 CONCEPT JOURNEY

### Step 1: awk-এর মানসিক মডেল — record, field, pattern-action

awk প্রতিটা **লাইনকে একটা রেকর্ড** ধরে, আর সেই রেকর্ডকে **field-এ ভেঙে** ফেলে (ডিফল্ট delimiter: স্পেস/ট্যাব):

```bash
awk '{print $1, $3}' access.log
```

- `$0` — পুরো লাইন
- `$1`, `$2`, `$3`... — ১ম, ২য়, ৩য়... field
- `NF` — এই লাইনে মোট কতগুলো field আছে (Number of Fields)
- `NR` — এখন পর্যন্ত কতগুলো লাইন পড়া হয়েছে (Number of Records)

awk-এর মূল গঠন: **`pattern { action }`** — "যদি pattern মেলে (বা কোনো pattern না থাকলে সবসময়), তাহলে action চালাও।"

```bash
awk '{print $1}' file          # pattern নেই = সব লাইনে action চালাও
awk '/ERROR/ {print $1}' file  # pattern = /ERROR/, শুধু মেলা লাইনে action
awk '$4 == 500 {print $0}' file # pattern = শর্ত, ৪ নম্বর field 500 হলে পুরো লাইন দেখাও
```

> **🏥 Analogy (আগের লেসনের সেই হাসপাতাল):** awk হলো ল্যাব টেকনিশিয়ান — প্রতিটা রিপোর্ট শিট (লাইন) হাতে নেয়, নির্দিষ্ট ঘর (field) থেকে সংখ্যা পড়ে, শর্ত মিলিয়ে (যেমন "blood sugar > 140") আলাদা করে, আর শেষে সবগুলো মিলিয়ে গড়/যোগফল বের করে।

### Step 2: `-F` — delimiter বদলানো

ডিফল্টে awk স্পেস/ট্যাব দিয়ে field ভাগ করে। CSV-র জন্য কমা দরকার:

```bash
awk -F',' '{print $2, $3}' employees.csv
```

### Step 3: `NR > 1` — header বাদ দেওয়ার awk-idiom

আগের লেসনে `tail -n +2` দেখেছিলে — awk-এর নিজস্ব উপায়:

```bash
awk -F',' 'NR > 1 {print $2}' employees.csv
```

`NR > 1` মানে "১ নম্বর লাইন (header) বাদে, বাকি সব লাইনে এই action চালাও।" এটা awk-স্ক্রিপ্টে এত কমন যে প্রায় প্রতিটা CSV-প্রসেসিং লাইনেই দেখবে।

### Step 4: শর্ত মেলানো — filter with condition

```bash
awk -F',' '$3 == "Engineering" {print $2, $4}' employees.csv
awk -F',' 'NR > 1 && $5 == "active" && $4 > 80000 {print $2}' employees.csv
```

`&&` (এবং), `||` (অথবা) দিয়ে একাধিক শর্ত জোড়া লাগানো যায় — ঠিক JavaScript-এর `if` condition-এর মতোই লাগবে তোমার কাছে।

> **⚠️ pro-level ফাঁদ — awk-এর "smart" তুলনা:** awk field-এর মান দেখে বুঝে নেয় সেটা সংখ্যা না টেক্সট। `$4 > 80000` করলে awk বোঝে এটা সংখ্যার তুলনা (numeric context)। কিন্তু `$4 == "80000"` (quote দিয়ে) লিখলে সেটা **টেক্সট তুলনা** হয়ে যায় — আর টেক্সট-তুলনায় `"10" < "9"` (বর্ণানুক্রমে "1" < "9")! এই সূক্ষ্ম পার্থক্যটা না জানলে ভুল ফলাফল আসতে পারে চুপচাপ।

### Step 5: `BEGIN` আর `END` — শুরুর আগে, শেষের পরে

```bash
awk -F',' 'BEGIN {print "Report:"} NR>1 {print $2} END {print "Done, total:", NR-1}' file.csv
```

- **`BEGIN { ... }`** — ইনপুট পড়া **শুরুর আগে** একবার চলে (হেডার প্রিন্ট, ভ্যারিয়েবল initialize করার জন্য)
- **`END { ... }`** — সব লাইন পড়া **শেষ হওয়ার পরে** একবার চলে (যোগফল/গড়/সামারি দেখানোর জন্য)

BEGIN/END মিলিয়ে awk একটা ছোট প্রোগ্রামের কাঠামো পায় — শুরু, প্রতি-লাইনে-কাজ, শেষ-সামারি।

### Step 6: associative array — "group by" idiom

এখানেই awk সবচেয়ে শক্তিশালী। **key দিয়ে ইনডেক্স করা array** — SQL-এর `GROUP BY`-র মতো:

```bash
awk -F',' 'NR>1 {count[$3]++} END {for (dept in count) print count[dept], dept}' employees.csv
```

`count[$3]++` — প্রতিটা department-নামকে **key** বানিয়ে তার counter এক করে বাড়ায়। শেষে `for (dept in count)` দিয়ে প্রতিটা unique key ঘুরে ঘুরে দেখানো হয়। ফলাফল: প্রতিটা department কতজন আছে — **এক লাইনে GROUP BY COUNT(\*)।**

যোগফল/গড়ও একইভাবে:

```bash
awk -F',' 'NR>1 && $5=="active" {sum+=$4; n++} END {printf "Average: $%.0f\n", sum/n}'
```

`sum` আর `n` — আলাদা করে declare করা লাগে না, awk-তে variable ব্যবহার করার সাথে সাথেই তৈরি হয়ে যায় (default মান ০)।

### Step 7: `printf` — ফরম্যাট করা আউটপুট

`print` সাদাসিধা, কিন্তু ফরম্যাট (দশমিক স্থান, প্রস্থ) নিয়ন্ত্রণ করতে `printf` (C-এর printf-এর মতোই):

```bash
awk '{printf "%-10s %5d\n", $1, $2}' file    # %-10s = বাঁ-align, ১০ চরিত্র; %5d = ডান-align সংখ্যা
awk '{printf "%.1f\n", $1/$2}' file           # %.1f = এক দশমিক স্থান
```

### Step 8: string function — gsub, substr, toupper

```bash
awk '{gsub(/ms/, ""); print}' file        # ms লেখা মুছে ফেলা (sed-এর মতো, কিন্তু awk-এর ভেতরে)
awk '{print toupper($1)}' file            # বড় হাতের করে দেখাও
awk '{print substr($1, 1, 3)}' file       # ১ম অক্ষর থেকে ৩ অক্ষর
```

`gsub` অনেকটা sed-এর `s///g`-এর মতোই, কিন্তু এটা awk-এর ভেতরে থেকেই কাজ করে — field বের করা, বদলানো, আবার হিসাব করা, সব এক awk কমান্ডে।

---

## 🔬 TRACING

```animation
{"type":"trace","title":"access.log থেকে সম্পূর্ণ রিপোর্ট, ধাপে ধাপে","code":["awk '{print $3}' access.log | head -3","awk '{count[$3]++} END {print count[\"/api/users\"]}' access.log","awk '{count[$3]++} END {for (ep in count) print count[ep], ep}' access.log","awk '$4 == 500 {print $1}' access.log | sort -u","awk '{gsub(/ms/,\"\"); sum+=$5; n++} END {printf \"%.1f\\n\", sum/n}' access.log"],"steps":[
 {"line":1,"out":"/api/users\n/api/orders\n/api/upload","note":"শুধু ৩ নম্বর কলাম (endpoint) বের করলাম — head দিয়ে প্রথম ৩টা"},
 {"line":2,"out":"13","note":"count[] array-তে /api/users কী-টা ১৩ বার বাড়লো — মোট ১৩ বার এই endpoint এসেছে"},
 {"line":3,"out":"13 /api/users\n7 /api/upload\n7 /api/orders\n6 /api/reports\n5 /api/login\n2 /api/session","note":"END block-এ সব unique endpoint আর তাদের গণনা — group-by সম্পূর্ণ"},
 {"line":4,"out":"/api/upload","note":"শর্ত ($4==500) মেলা লাইনের IP/endpoint বের করলাম, sort -u দিয়ে ডুপ্লিকেট বাদ — শুধু upload endpoint-ই 500 দিচ্ছে"},
 {"line":5,"out":"157.8","note":"gsub দিয়ে 'ms' লেখা সরিয়ে সংখ্যা বানালাম, তারপর গড় বের করলাম — response time-এর গড়"}
]}
```

### 🧪 নিজে চেষ্টা করো

```reveal
{"prompt":"awk -F',' '$4 == \"80000\"' file.csv (quote দিয়ে \"80000\") আর awk -F',' '$4 == 80000' file.csv (quote ছাড়া) — দুটোর মধ্যে ব্যবহারিক পার্থক্য কী?","code":"awk -F',' '$4 == \"80000\"' file.csv\nawk -F',' '$4 == 80000' file.csv","answer":"quote দিলে টেক্সট (string) তুলনা হয় — ঠিক '80000' string-টাই লাগবে হুবহু মিলতে (যেমন '080000' মিলবে না)। quote ছাড়া দিলে numeric তুলনা হয় — '80000' আর '080000' দুটোই সমান ধরা হবে, সংখ্যা হিসেবে।","explanation":"awk field-এর ব্যবহার দেখে বুঝে নেয় string না number context। == চিহ্নের ডান পাশে quote দেওয়া মানেই string comparison বাধ্য করা — সংখ্যার সাথে তুলনা করলে প্রায়ই এটাই বেশি নির্ভরযোগ্য, বিশেষ করে leading-zero বা formatting ভিন্নতা থাকলে।"}
```

```reveal
{"prompt":"awk '{count[$3]++} END {for (k in count) print k, count[k]}' file — for (k in count) লুপ কোন ক্রমে চালাবে (প্রথম যেভাবে যোগ হয়েছে সেই ক্রমে, নাকি বর্ণানুক্রমে)?","code":"awk '{count[$3]++} END {for (k in count) print k, count[k]}' file","answer":"awk-এর for...in লুপের ক্রম নির্দিষ্ট/গ্যারান্টিড না — implementation অনুযায়ী ভিন্ন হতে পারে (কোনো নির্দিষ্ট order প্রতিশ্রুতি নেই)।","explanation":"associative array-তে awk key-গুলোর কোনো নির্দিষ্ট iteration-ক্রম রাখে না। ফলাফল sorted/predictable order-এ দেখতে চাইলে awk-এর আউটপুট আলাদা করে sort/sort -k-তে pipe করা উচিত — নিজে থেকে awk এই নিশ্চয়তা দেয় না।"}
```

---

## 🚫 COMMON MISTAKES

**১. `-F` ভুলে যাওয়া CSV-তে** — ডিফল্ট স্পেস-delimiter দিয়ে কমা-আলাদা ফাইল ভুল ভাবে ভাগ হবে।

**২. `NR > 1` ভুলে হেডার লাইনও ডেটা হিসেবে গোনা** — গড়/যোগফলে হেডারের টেক্সট ঢুকে গেলে ভুল ফলাফল বা error আসবে।

**৩. সংখ্যা তুলনায় ভুলবশত quote ব্যবহার করা** — `$4 == "500"` vs `$4 == 500` আলাদা আচরণ করতে পারে বিশেষ পরিস্থিতিতে (leading zero, formatting)।

**৪. `count[$3]++` চালানোর আগে ভাবা array আলাদা করে declare করতে হবে** — awk-এ লাগে না, প্রথম ব্যবহারেই তৈরি হয়ে যায় (default ০/"")।

**৫. `for (k in arr)` লুপের ক্রম নিয়ে অনুমান করা** — order গ্যারান্টিড না, দরকার হলে আলাদা করে sort করো।

---

## 📋 আজকের cheat-table

| কাজ                          | কমান্ড                         | মনে রাখো                      |
| ---------------------------- | ------------------------------ | ----------------------------- |
| নির্দিষ্ট কলাম               | `awk '{print $2}' file`        | $1, $2... field, $0 পুরো লাইন |
| delimiter বদলাও              | `awk -F',' '{...}'`            | ডিফল্ট স্পেস/ট্যাব            |
| header বাদ দাও               | `awk 'NR>1 {...}'`             | NR = লাইন নম্বর               |
| শর্ত মেলাও                   | `awk '$3=="X" {...}'`          | &&, \|\| দিয়ে যোগ            |
| pattern-based ফিল্টার        | `awk '/regex/ {...}'`          | grep-এর মতো                   |
| শুরু/শেষে একবার              | `BEGIN {...} ... END {...}`    | header/summary                |
| group-by গণনা                | `arr[$3]++ ... for (k in arr)` | SQL GROUP BY-র সমতুল্য        |
| যোগফল/গড়                    | `sum+=$4; n++ ... sum/n`       | variable auto-initialize      |
| ফরম্যাট করা আউটপুট           | `printf "%.1f\n", x`           | C-স্টাইল ফরম্যাট              |
| টেক্সট বদলানো (awk-এর ভেতরে) | `gsub(/pat/, "repl")`          | sed-এর s///g-র awk-ভার্সন     |
| বড়/ছোট হাত                  | `toupper()` / `tolower()`      |                               |
| substring                    | `substr($1, 1, 3)`             | (field, start, length)        |

---

## 🎯 Key Takeaways

1. awk-এর কাঠামো: **`pattern { action }`** — প্রতিটা লাইন একটা রেকর্ড, `$1`/`$2`/... field, `NF`/`NR` বিল্ট-ইন কাউন্টার।
2. `-F` দিয়ে delimiter, `NR>1` দিয়ে header বাদ — দুটোই almost সব awk one-liner-এ থাকে।
3. `BEGIN`/`END` ব্লক দিয়ে শুরুর আগে/শেষের পরে একবার-চালানো কোড লেখা যায়।
4. **Associative array (`arr[key]++`)** হলো awk-এর সবচেয়ে শক্তিশালী অস্ত্র — group-by, frequency-count, সব এই একটা প্যাটার্নে হয়।
5. awk সংখ্যা আর টেক্সট আলাদাভাবে বোঝে (numeric vs string context) — quote ব্যবহারে সাবধান থাকতে হয়।

---

## 🎤 Interview-এ যদি জিজ্ঞেস করে...

**Q: awk আর sed-এর মূল পার্থক্য কী?**

> sed টেক্সট-ভিত্তিক — লাইনের ভেতরের অংশ substitution/pattern দিয়ে বদলায়, কলাম বা সংখ্যা বোঝে না নিজে থেকে। awk **field-ভিত্তিক** — প্রতিটা লাইনকে কলামে ভেঙে ফেলে, সংখ্যার হিসাব-নিকাশ (যোগ/গড়/তুলনা) আর conditional logic করতে পারে। ছোট বদল হলে sed, রিপোর্ট/হিসাব হলে awk।

**Q: একটা log ফাইল থেকে প্রতিটা endpoint-এর গড় response time কীভাবে বের করবে?**

> `awk '{gsub(/ms/,""); sum[$3]+=$5; count[$3]++} END {for (ep in sum) printf "%.1fms %s\n", sum[ep]/count[ep], ep}' access.log` — associative array দিয়ে প্রতিটা endpoint-এর যোগফল আর গণনা আলাদাভাবে জমিয়ে, END-এ গড় বের করা।

**Q: awk-এ `NR` আর `NF`-এর পার্থক্য কী?**

> `NR` (Number of Records) — এখন পর্যন্ত মোট কতগুলো লাইন পড়া হয়েছে (running counter)। `NF` (Number of Fields) — **বর্তমান লাইনে** মোট কতগুলো field আছে (প্রতি লাইনে বদলাতে পারে, যদি লাইনের কলাম সংখ্যা ভিন্ন হয়)।

---

## ➡️ WHAT'S NEXT?

কুইজ দাও — এই চারটা লেসন (pipes/grep, text processing, sed, awk) মিলিয়েই এবার আসল ল্যাবগুলো শুরু হবে: একটার পর একটা হাতে-কলমে, নিজের টার্মিনালে। 🐧
