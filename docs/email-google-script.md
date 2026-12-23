# ផ្ញើអ៊ីមែល OTP តាម Gmail របស់ហាង (Google Apps Script)

ប្រើពេល Brevo មិនអាច verify លេខទូរស័ព្ទបាន។ ឥតគិតថ្លៃ · Gmail ធម្មតាផ្ញើបានប្រហែល 100 អ៊ីមែល/ថ្ងៃ។

1. បើក https://script.google.com → **New project** → លុបកូដចាស់ ហើយ paste កូដខាងក្រោម → Save។
2. **Project Settings** (⚙) → **Script Properties** → បន្ថែម `SECRET` = អក្សរចៃដន្យវែង (32 តួឡើង)។
3. **Deploy** → **New deployment** → ប្រភេទ **Web app** → Execute as: **Me** · Who has access: **Anyone** → Deploy → Authorize។
4. Copy **Web app URL** (បញ្ចប់ដោយ `/exec`)។
5. Render → Environment៖ `MAIL_SCRIPT_URL` = URL នោះ · `MAIL_SCRIPT_SECRET` = អក្សរដូច `SECRET` → Save។

"Anyone" ត្រូវការ ដើម្បីឲ្យ server ហៅបាន។ អ្នកគ្មាន `SECRET` ផ្ញើអ៊ីមែលមិនបានទេ។ កុំដាក់ `SECRET` ក្នុងកូដ GitHub ឬ chat។

```js
function doPost(e) {
  var out = function (o) {
    return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    var d = JSON.parse(e.postData.contents);
    if (!secret || secret.length < 32 || d.secret !== secret) return out({ ok: false, error: 'wrong secret' });
    MailApp.sendEmail({ to: String(d.to), subject: String(d.subject), body: String(d.body), name: 'The Little Closet' });
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err.message || err) });
  }
}
```
