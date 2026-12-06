# دليل نشر FixFlow على لينك عام

الهدف: لينك https يفتح من أي جهاز، ويشتغل عليه Postman والـ Selenium يوم العرض، من غير ما تدفع حاجة.

## اللي في الزيب

| الملف | وظيفته |
|---|---|
| `Dockerfile` | يبني المشروع ويشغّل السيرفر (REST API + صفحات الويب) على البورت اللي المنصة بتديه. نسخة منه محطوطة جوه `FixFlow/` كمان |
| `.dockerignore` | يقلل حجم الرفع |
| `render.yaml` | اختياري: نشر بضغطة من GitHub |
| `FixFlow/` | المشروع كامل بالمفاتيح الجديدة جواه، ارفعه زي ما هو |
| `GUIDE-AR.pdf` | نفس الدليل للقراءة من الموبايل |

---

## الطريقة 1 (الأسرع، 5 دقايق، من غير حساب ولا كارت): لينك مؤقت بـ cloudflared

اللينك بيفضل شغال طول ما جهازك مفتوح والبرنامج شغال. كفاية جدًا للعرض.

1. شغّل السيرفر عندك: دوس على `run-server.bat` (أو `./run-server.sh`). سيب الشاشة السوداء مفتوحة.
2. نزّل cloudflared مرة واحدة:
   - ويندوز: `winget install --id Cloudflare.cloudflared`
   - أو نزّل الملف من https://github.com/cloudflare/cloudflared/releases (ملف `cloudflared-windows-amd64.exe`)
3. افتح CMD جديد واكتب:
   ```
   cloudflared tunnel --url http://localhost:8080
   ```
4. هتلاقي سطر فيه لينك زي `https://quiet-marble-otter.trycloudflare.com`. ده لينكك العام.
5. جرّب: افتح في المتصفح `اللينك/api/health` — الرد المفروض `{"status":"UP"}`

ملاحظات:
- اللينك بيتغير كل مرة تشغّل الأمر، وبيموت أول ما تقفل CMD.
- لو عايز تقفله على إيميلك بس: زوّد `--allowed-mail you@example.com` في آخر الأمر.
- لو الشبكة في الجامعة بتحد من الاتصالات الصادرة، جرّب الطريقة 2.

---

## الطريقة 2 (لينك ثابت): Render — مجاني ومن غير كارت

الخطوات (مرة واحدة، حوالي 10 دقايق):

1. اعمل حساب GitHub لو مش عندك: https://github.com
2. اعمل Repository جديد اسمه `fixflow` (Public أو Private، الاتنين شغالين).
3. ارفع محتويات فولدر `FixFlow` كلها في الـ repo:
   - من الموقع: Add file → Upload files → اسحب كل حاجة جوه `FixFlow` (مش الفولدر نفسه) → Commit.
   - أو من جهازك:
     ```
     cd FixFlow
     git init
     git add .
     git commit -m "FixFlow"
     git branch -M main
     git remote add origin https://github.com/USERNAME/fixflow.git
     git push -u origin main
     ```
   > تأكد إن `Dockerfile` و`pom.xml` و`src` في جذر الـ repo مباشرة، مش جوه فولدر زيادة.
4. افتح https://render.com → Sign up with GitHub (مش مطلوب كارت للخطة المجانية).
5. من الداشبورد: **New → Web Service** → اختار الـ repo.
6. الإعدادات:
   - **Language / Runtime**: Docker (بيتعرّف عليه أوتوماتيك من وجود `Dockerfile`)
   - **Instance Type**: Free
   - **Region**: Frankfurt (أقرب لمصر)
   - **Health Check Path**: `/api/health`
7. دوس **Create Web Service** واستنى البيلد الأول (5–10 دقايق).
8. لما يخلص هتلاقي اللينك فوق زي `https://fixflow-xxxx.onrender.com`.

### اختياري: نشر بضغطة
لو حطيت `render.yaml` في جذر الـ repo: من Render اختار **New → Blueprint** واختار الـ repo، وهو هيظبط كل حاجة لوحده.

---

## بعد ما يبقى عندك اللينك

**Postman**
1. Import ملف `postman/FixFlow.postman_collection.json`.
2. تبويب Variables → غيّر `baseUrl` للينك بتاعك (من غير `/` في الآخر) → Save.
3. Run collection. الـ 30 طلب بيشتغلوا بالترتيب، والتوكنز بتتملى لوحدها من طلبات الـ login.

**Selenium**
```
pip install selenium
python selenium/fixflow_selenium_test.py https://fixflow-xxxx.onrender.com
```
(أول باراميتر هو اللينك، والتاني اختياري لفولدر الصور.)

**المتصفح**
- `/login` صفحة الدخول، و`/dashboard` بعد الدخول.
- بيانات العرض: `admin` / `Password123!` (وكذلك `tech_bob` و`john_user` بنفس الباسورد).

---

## حاجات لازم تكون عارفها قبل العرض

1. **الخطة المجانية بتنام**: بعد 15 دقيقة من غير زيارات، الخدمة بتقف، وأول طلب بعدها بياخد حوالي دقيقة. **افتح اللينك قبل العرض بـ 3 دقايق** عشان تكون صاحية.
2. **الداتا في الذاكرة**: أي restart أو نوم بيرجّع البيانات التجريبية من الأول. ده ميزة للعرض (داتا نضيفة كل مرة) وعيب لو عايز تخزين حقيقي.
3. **الموارد**: المعالج `0.1 CPU` والذاكرة `512 MB`. كفاية للـ API، بس متتوقعش سرعة عالية.
4. **الواجهة الجميلة هي الديسكتوب**: اللي بيتنشر هو الـ API وصفحات ويب بسيطة (HTML). واجهة JavaFX مش بتشتغل على سيرفر من غير شاشة.
5. **السيرفر بيقرأ البورت من `$PORT`** اللي المنصة بتحدده، ومش محتاج أي إعداد يدوي.

---

## لو حصلت مشكلة

| المشكلة | الحل |
|---|---|
| البيلد فشل على Render | افتح تبويب Logs، وشوف أول سطر فيه `ERROR`. أشهر سبب: `Dockerfile` مش في جذر الـ repo |
| `502` أو صفحة تحميل طويلة | الخدمة بتصحى من النوم، استنى دقيقة وجرّب تاني |
| اللينك بيدي `404` | جرّب `/login` أو `/api/health` بالظبط، مش الصفحة الرئيسية لوحدها |
| Postman بيرجع `401` | شغّل Run collection من الأول عشان يتعمل login ويتخزن التوكن |
| محتاج تعرف السيرفر شغال؟ | `https://your-url/api/health` لازم يرد `{"status":"UP"}` |

---

## تجربة الدوكر على جهازك (اختياري)

لو عندك Docker Desktop:
```
cd FixFlow
docker build -t fixflow .
docker run -p 8080:8080 fixflow
```
وبعدين افتح http://localhost:8080/login
