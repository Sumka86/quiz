# 50 саяын уналт — Мэдлэгээ сорь

## 4.9 — iPhone, минимал интерфейс, GitHub + Vercel

- Тоглолтын дүрэм, асуултын сан, 100 үе, 10 асуулт, 20 секунд, эрэмбэ, хадгалалтын түлхүүр, өрөөний протокол хэвээр. Хүүхдийн 3 амьтай горим бүрэн үнэгүй. Тоглоомын үндсэн цэс монгол хэлээр.
- `viewport-fit=cover`, `env(safe-area-inset-top/right/bottom/left)`, `100dvh` (100vh нөөц), тогтмол Батлах товчийн доод аюулгүй зай. Usions хост хамгаалалтын зайг өөрөө тооцсон бол env утга 0 байх боломжтой. Хэт урт асуулт болон томруулсан текстийг таслахгүй; хэрэглэгчийн томруулах боломжийг зориуд хадгалсан.
- Хуваах, буцаах, цэвэрлэх дүрстэй; нэрийг aria-label болон title-д хадгалсан. 50/50, сэжүүр, +5 сек, Солих 100₮, Үргэлжлүүлэх 100₮. Үлдсэн эрхийг 1/1, 3/3 гэх мэтээр товчилсон. Төлбөрийн дэлгэрэнгүй алдааг Хэтэвч шалгах цонхонд харуулна.

## GitHub → Vercel

1. `50-saya-v4.9-Vercel.zip`-ийг задалж, хувийн GitHub repository-ийн үндсэн хавтаст бүх файлыг (public, api, package.json, vercel.json, .env.example, .gitignore) оруулна. Нууц түлхүүр, SDK-ийн хувийн token, credentials.env огт оруулахгүй.
2. Vercel → New Project → GitHub repository → Import. Framework Other; Root Directory `./`; Output Directory `public`; Build Command/Install Command override хийхгүй. Node.js 22.x. `vercel.json` нь статик файлын байрлал, төлбөрийн функцийн хугацааг тохируулсан. Тоглоомын HTML нь SDK-г `https://usions.com/usion-sdk.js`-ээс ачаалдаг. Тусдаа Redis, тоглоомын сервер хэрэггүй.
3. Vercel дээр эхлээд төлбөргүй туршина. `/api/payment` GET нь `configured:false` эсвэл `configured:true` буцаана. `configured:true` нь зөвхөн тохиргоо бүрдсэнийг заана; бодит гүйлгээ амжилттай гэсэн үг биш.
4. Usions дотор тоглоомоо Vercel URL-аар бүртгүүлэх эрхтэй бол одоогийн үйлчилгээний `iframe_url`-ийг өөрийн хаягаар тохируулна. Хувийн Skill-ийн restricted game token нь гадаад Vercel URL-г шууд бүртгэхийг дэмжихгүй: `publishing.md`-ийн Path C нь өөрийн Usions hosting receipt шаарддаг. Тиймээс өмнө S3 дээр байршуулсан тоглоомын хувьд найдвартай зам нь setup хэрэгслээр өөрийн Vercel endpoint-ийг оруулж шинэ ZIP үүсгэн, ОДООГИЙН Usions тоглоомын шинэчлэлтээр оруулах. Шинэ service үүсгэхгүй. Usions static upload өөрөө SDK-г inject хийдэг тул энэ ZIP-д SDK script tag байхгүй.

## Usions Wallet — төлбөрийн тохиргоо

Таны өгсөн `usions-skill-private (1).zip` доторх `usion-app/SKILL.md`, `references/sdk-reference.md` → Wallet, Charging safely, Settling is MANDATORY, `references/publishing.md` → Path A/B/C, `references/sdk-reference.md` → Age gating, iframe token хэсгүүдийг ашигласан. SDK-ийн заавар:
- `Usion.wallet.getBalance({fresh:true})`: үлдэгдэл шалгах; `Usion.wallet.hasCredits(amount)`: хүрэлцэх эсэх; `Usion.wallet.requestPayment(amount, reason, {idempotencyKey})`: хостын зөвшөөрлөөр кредит суутгах; `onBalanceChange`: үлдэгдлийн өөрчлөлт. `amount` нь **кредит**, төгрөг биш. 100₮-ийн ханш Skill-д байхгүй.
- `requestPayment` нь түр суутгал. `POST https://mobile.mongolai.mn/wallet/receipt/settle` нь баримтыг эцэслэж, ойролцоогоор 90%-ийг бүтээгчид шилжүүлнэ гэж заасан. Баталгаажаагүй суутгал 72 цагийн дараа автоматаар буцаагдана. Ажил амжилтгүй бол refund хийх шаардлагатай. Commerce API нь эзэмшил/хугацаатай эрхэнд тохирох боловч энэ төрлийн нэг удаагийн хэрэглээний эрхэнд custom server-side settle/refund хэрэгтэй гэж заасан.
- Одоогийн `api/payment.js` нь `iframe/verify-token`, `wallet/receipt/verify-pending`, `wallet/receipt/settle` ашиглана. Эзэмшигч, үйлчилгээ, дүн, нас, гарын үсэгтэй тасалбар шалгана. Нэг intent-д нэг idempotencyKey; амжилттай баталгаажсаны дараа л эрх өгнө. Тасарсан баталгаажуулалтыг тухайн хөтөчөөс давтан шалгана. Хүүхэд, зочин, нас тодорхойгүй хэрэглэгчид төлбөргүй. Ханш буруу эсвэл тохиргоогүй үед мөнгө авахгүй.

Vercel → Settings → Environment Variables:
| Нэр | Утга |
|---|---|
| USIONS_SERVICE_ID | Тоглоомын `Usion.config.serviceId`-аар баталгаажсан дугаар (S3 URL-ийн project ID-г шууд адил гэж үзэхгүй) |
| USIONS_CREDITS_PER_100_MNT | Платформоор баталгаажсан 100₮-д ногдох бүхэл кредит |
| PAYMENT_SIGNING_SECRET | setup хэрэгслээр үүсгэсэн 32+ тэмдэгтийн нууц |
| PAYMENTS_ENABLED | анх `false`, баталгаажуулалтын дараа `true` |
| PAYMENT_ALLOWED_ORIGINS | Нэмэлт; шаардлагатай origin-ууд, opaque iframe бол `null`. Анхдагч `*` нь cookie ашигладаггүй scoped token хүсэлтэд тохирно. |

Тохиргоогоо нэмсний дараа Redeploy. `50-saya-v4.9-setup.html`-ийг хөтчөөр нээж Vercel HTTPS URL-аа оруулбал `/api/payment` хаягтай Usions ZIP үүснэ. Тоглоомын HTML-д нууц оруулахгүй. Usions-д шинэчилж, Хэтэвч шалгах товчоор үйлчилгээний дугаар, Wallet SDK, нас, үлдэгдэл, ханш болон баталгаажуулах холболтоо шалгана. Хэрэглэгчийн зөвшөөрлөөр ганц төлбөрийг бодитоор туршиж, бүтээгчийн хэтэвчид орлого орсон эсэхийг тулгана. Нийтэд нээхээс өмнө баталгаажуулна.

## Багц
- Vercel ZIP: GitHub-ийн үндсэн хавтаст шууд задална; SDK script + төлбөрийн API.
- Usions ZIP: SDK-г платформ оруулах дан HTML; анх төлбөрийн endpoint байхгүй. Setup-аар холбогдсон ZIP үүсгэнэ.
- Play HTML: үнэгүй ганцаарчилсан/хүүхдийн хөтчийн туршилт. SDK-гүйгээр бодит олон тоглогч, төлбөр ажиллахгүй.
- Source ZIP: засварлах эх код, тест, багц үүсгэх Python script. Тестүүдэд ашигладаг хуурамч кредит, token нь зөвхөн тестийн утга.

## Туршилт ба үлдсэн эрсдэл
`test-fit47.py` — 10 дэлгэцийн хэмжээ, богино асуулт, мөнгө хуваарилалт, батлах, үр дүн. `test-safe49.py` — Chromium дээр зургаан загварчилсан safe-area хэмжээ (босоо/хэвтээ), төлбөрийн цонх, хүүхдийн горим. `test-final.py` — загварчилсан SDK charge/cancel/retry/continue, нас, хүүхдийн 10 асуулт, монгол текст. `test-payment.cjs`, `test-cors.cjs`, `test-engine.cjs` — загварчилсан серверийн төлбөр, CORS, тоглолтын хөдөлгүүр. Өмнөх 100 үеийн хадгалалт, олон ангиллын эрэмбийн хязгаар хэвээр.
Бодит iPhone Safari/WebView, Vercel deploy, Usions-ийн бодит хэтэвч болон шилжүүлэг хийгдээгүй. Нэг баримтаар олон төхөөрөмжөөс эрх давтан авах хамгаалалт бүрэн биш; бие даасан байнгын хэрэглээний эрхийн бүртгэл, ажлын алдаа гарсан үед refund/гар ажиллагаатай шийдвэрлэх процесс шаардлагатай. SDK-ийн shared storage-д 200 түлхүүр, 1 МБ-ын хязгаар байдаг; нарийвчилсан эрэмбэ хязгааргүй биш, оноог серверээр бүрэн баталгаажуулдаггүй. Төлбөрийг анхдагчаар унтраасан; бодит ханш, үйлчилгээний зөвшөөрөл, хууль зүйн нийцэл, бодит гүйлгээ болон эрхийн найдвартай хамгаалалтыг баталгаажуулахаас өмнө нийтэд төлбөртэй нээхгүй.
