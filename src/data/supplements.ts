import type { Bi, NutrientKey } from '@/types'

/**
 * Supplement reference library. Content summarises public guidance from Health Canada
 * (Natural and Non-prescription Health Products Directorate monographs), the NIH Office of Dietary
 * Supplements fact sheets, and position stands of the International Society of Sports Nutrition (ISSN).
 * It is general education, NOT a prescription. Evidence levels describe the quality of research for the
 * stated purpose in healthy adults.
 */

export type Evidence = 'strong' | 'moderate' | 'limited'

export interface Supplement {
  id: string
  name: Bi
  category: 'sports' | 'vitamin' | 'mineral' | 'fatty_acid' | 'other'
  emoji: string
  evidence: Evidence
  purpose: Bi
  benefits: Bi
  usage: Bi
  serving: Bi
  timing: Bi
  warnings: Bi
  canada: Bi
  safety: Bi
  /** Default nutrient contribution per typical dose for UL checks. */
  nutrient?: { key: NutrientKey; amount: number }
  defaultDose: string
  references: string[]
}

const b = (en: string, fa: string): Bi => ({ en, fa })
const NPN = b(
  'In Canada, look for an 8-digit NPN (Natural Product Number) on the label – it means Health Canada has reviewed the product’s safety, quality and label claims.',
  'در کانادا به‌دنبال شماره ۸ رقمی NPN روی برچسب باشید – یعنی سلامت کانادا ایمنی، کیفیت و ادعاهای برچسب را بررسی کرده است.',
)

export const SUPPLEMENTS: Supplement[] = [
  {
    id: 'creatine', name: b('Creatine monohydrate', 'کراتین مونوهیدرات'), category: 'sports', emoji: '⚡', evidence: 'strong',
    purpose: b('Increases muscle phosphocreatine stores to support repeated high-intensity efforts.', 'افزایش ذخایر فسفوکراتین عضله برای پشتیبانی از تلاش‌های شدید و تکراری.'),
    benefits: b('Well-studied: small but consistent improvements in strength, power and lean mass when combined with resistance training. Effects on endurance are minimal.', 'به‌خوبی مطالعه شده: بهبود کوچک اما ثابت در قدرت، توان و توده عضلانی همراه با تمرین مقاومتی. اثر بر استقامت ناچیز است.'),
    usage: b('Common maintenance intake: 3–5 g per day. Optional loading phase: about 0.3 g/kg/day (≈20 g) split into 4 doses for 5–7 days, then 3–5 g/day. Loading only saturates muscles faster (about 1 week vs. 3–4 weeks); the end result is the same.', 'مصرف نگهدارنده رایج: ۳ تا ۵ گرم در روز. فاز بارگیری اختیاری: حدود ۰٫۳ گرم به ازای هر کیلو (≈۲۰ گرم) در ۴ نوبت به مدت ۵ تا ۷ روز، سپس ۳ تا ۵ گرم در روز. بارگیری فقط سریع‌تر عضله را اشباع می‌کند (حدود ۱ هفته به‌جای ۳ تا ۴ هفته)؛ نتیجه نهایی یکسان است.'),
    serving: b('1 level teaspoon ≈ 3–5 g (check the scoop on your product).', '۱ قاشق چای‌خوری صاف ≈ ۳ تا ۵ گرم (پیمانه محصول را بررسی کنید).'),
    timing: b('Timing matters little; consistency matters most. On training days many people take it with the post-workout meal; on rest days take it with any meal. Keep taking it on rest days.', 'زمان مصرف اهمیت کمی دارد؛ مهم مصرف منظم است. در روزهای تمرین بسیاری آن را با وعده بعد از تمرین می‌خورند؛ در روزهای استراحت با هر وعده. در روزهای استراحت هم ادامه دهید.'),
    warnings: b('May cause 1–2 kg water-weight gain in muscle. Higher single doses can cause stomach upset. People with kidney disease, or taking nephrotoxic medications, should talk to a doctor first. Creatine raises blood creatinine on lab tests – tell your doctor you take it.', 'ممکن است ۱ تا ۲ کیلو وزن آبی در عضله ایجاد کند. دوز بالای یکجا ممکن است معده را اذیت کند. افراد دارای بیماری کلیوی یا مصرف‌کننده داروهای آسیب‌رسان به کلیه ابتدا با پزشک مشورت کنند. کراتین عدد کراتینین آزمایش خون را بالا می‌برد – به پزشک اطلاع دهید.'),
    canada: b('Widely available: Costco, Walmart, Popeyes Supplements, Shoppers Drug Mart, Amazon.ca. Choose plain monohydrate (e.g., “micronized creatine monohydrate”) – other forms are not proven superior and cost more.', 'به‌راحتی در Costco، Walmart، Popeyes، Shoppers و Amazon.ca. مونوهیدرات ساده را انتخاب کنید – انواع دیگر برتری ثابت‌شده‌ای ندارند و گران‌ترند.'),
    safety: b('Hydration: drink to thirst and keep your usual daily fluid target – creatine does not cause dehydration or cramps in research, but adequate fluid is sensible. Not studied enough in pregnancy or under 18.', 'آب‌رسانی: طبق تشنگی و هدف روزانه آب بنوشید – در تحقیقات کراتین باعث کم‌آبی یا گرفتگی نمی‌شود، اما آب کافی منطقی است. در بارداری و زیر ۱۸ سال به اندازه کافی مطالعه نشده.'),
    defaultDose: '5 g', references: ['ISSN position stand: creatine (2017, 2021)', 'Health Canada NNHPD monograph: Creatine'],
  },
  {
    id: 'whey_concentrate', name: b('Whey protein concentrate', 'پروتئین وی کنسانتره'), category: 'sports', emoji: '🥛', evidence: 'strong',
    purpose: b('Convenient high-quality protein (rich in leucine) to help reach your daily protein target.', 'پروتئین باکیفیت و راحت (غنی از لوسین) برای رسیدن به هدف پروتئین روزانه.'),
    benefits: b('Whey is a food, not a magic product: it helps only if your diet falls short of your protein target. Concentrate is usually the cheapest per gram of protein.', 'وی یک غذاست، نه محصول جادویی: فقط وقتی کمک می‌کند که رژیم شما به هدف پروتئین نرسد. کنسانتره معمولاً ارزان‌ترین است.'),
    usage: b('Typical serving: 1 scoop (≈30 g powder) ≈ 22–25 g protein, ≈120 kcal. Use 0–2 servings a day to close the gap between food intake and your target.', 'وعده معمول: ۱ اسکوپ (≈۳۰ گرم) ≈ ۲۲ تا ۲۵ گرم پروتئین و ≈۱۲۰ کیلوکالری. ۰ تا ۲ وعده در روز برای پر کردن فاصله با هدف.'),
    serving: b('1 scoop ≈ 30–32 g powder', '۱ اسکوپ ≈ ۳۰ تا ۳۲ گرم پودر'),
    timing: b('Post-workout or any meal low in protein. Total daily protein matters more than exact timing; 20–40 g per meal spread across the day is a good pattern.', 'بعد از تمرین یا با هر وعده کم‌پروتئین. پروتئین کل روزانه از زمان دقیق مهم‌تر است؛ ۲۰ تا ۴۰ گرم در هر وعده در طول روز الگوی خوبی است.'),
    warnings: b('Contains lactose (≈1–3 g per scoop) – may bother people with lactose intolerance. Not suitable with milk allergy. Some products contain added sugar, caffeine or stimulants; read labels.', 'لاکتوز دارد (≈۱ تا ۳ گرم در اسکوپ) – ممکن است برای افراد دارای عدم تحمل لاکتوز مشکل‌ساز باشد. با حساسیت به شیر مناسب نیست. برخی محصولات شکر، کافئین یا محرک دارند.'),
    canada: b('Costco (Kirkland, Six Star), Walmart, Popeyes, Shoppers, Bulk Barn. Third-party tested options (e.g., Informed Sport/NSF) are useful for competitive athletes.', 'Costco (Kirkland، Six Star)، Walmart، Popeyes، Shoppers، Bulk Barn. برای ورزشکاران حرفه‌ای محصولات با تست مستقل (Informed Sport/NSF).'),
    safety: b('People with kidney disease should follow their care team’s protein advice.', 'بیماران کلیوی باید طبق توصیه تیم درمان پروتئین مصرف کنند.'),
    defaultDose: '1 scoop (30 g)', references: ['ISSN position stand: protein and exercise (2017)', 'Health Canada Supplemented Foods / NNHPD protein monograph'],
  },
  {
    id: 'whey_isolate', name: b('Whey protein isolate', 'پروتئین وی ایزوله'), category: 'sports', emoji: '🥛', evidence: 'strong',
    purpose: b('More filtered whey: higher protein, very low lactose and fat.', 'وی فیلترشده‌تر: پروتئین بیشتر، لاکتوز و چربی بسیار کم.'),
    benefits: b('Same muscle benefit as concentrate per gram of protein; better tolerated by many people with lactose intolerance. Costs more.', 'به ازای هر گرم پروتئین همان اثر کنسانتره را دارد؛ برای بسیاری از افراد با عدم تحمل لاکتوز قابل تحمل‌تر است. گران‌تر است.'),
    usage: b('Typical serving: 1 scoop (≈30 g) ≈ 25–27 g protein, ≈110 kcal.', 'وعده معمول: ۱ اسکوپ (≈۳۰ گرم) ≈ ۲۵ تا ۲۷ گرم پروتئین، ≈۱۱۰ کیلوکالری.'),
    serving: b('1 scoop ≈ 30 g powder', '۱ اسکوپ ≈ ۳۰ گرم پودر'),
    timing: b('Pre-workout (1–2 h before, if a meal is not possible) or post-workout; mixes with water for a lighter option.', 'قبل از تمرین (۱ تا ۲ ساعت قبل اگر وعده ممکن نیست) یا بعد از تمرین؛ با آب سبک‌تر است.'),
    warnings: b('Not suitable with cow’s-milk protein allergy.', 'با حساسیت به پروتئین شیر گاو مناسب نیست.'),
    canada: b('Popeyes, Costco, Walmart, Shoppers (e.g., ON Gold Standard, Allmax Isoflex, Kirkland).', 'Popeyes، Costco، Walmart، Shoppers.'),
    safety: b('As for whey concentrate.', 'مانند وی کنسانتره.'),
    defaultDose: '1 scoop (30 g)', references: ['ISSN position stand: protein and exercise (2017)'],
  },
  {
    id: 'whey_hydrolysate', name: b('Whey protein hydrolysate', 'پروتئین وی هیدرولیز'), category: 'sports', emoji: '🥛', evidence: 'moderate',
    purpose: b('Pre-digested whey that is absorbed slightly faster.', 'وی پیش‌هضم‌شده که کمی سریع‌تر جذب می‌شود.'),
    benefits: b('Faster absorption has not been shown to produce meaningfully more muscle than isolate or concentrate in most people. Can be easier on digestion; tastes more bitter and costs most.', 'جذب سریع‌تر در بیشتر افراد عضله بیشتری نسبت به ایزوله یا کنسانتره ایجاد نکرده است. ممکن است هضم آسان‌تری داشته باشد؛ تلخ‌تر و گران‌ترین است.'),
    usage: b('Typical serving: ≈30 g ≈ 24–27 g protein, ≈110–120 kcal.', 'وعده معمول: ≈۳۰ گرم ≈ ۲۴ تا ۲۷ گرم پروتئین.'),
    serving: b('1 scoop ≈ 30 g', '۱ اسکوپ ≈ ۳۰ گرم'),
    timing: b('Post-workout, or when digestion is sensitive.', 'بعد از تمرین یا در صورت حساسیت گوارشی.'),
    warnings: b('Milk allergy: avoid.', 'حساسیت به شیر: مصرف نکنید.'),
    canada: b('Specialty supplement stores (Popeyes, Canadian Protein online), some Shoppers locations.', 'فروشگاه‌های تخصصی مکمل (Popeyes) و برخی Shoppers.'),
    safety: b('As for whey concentrate.', 'مانند وی کنسانتره.'),
    defaultDose: '1 scoop (30 g)', references: ['ISSN position stand: protein and exercise (2017)'],
  },
  {
    id: 'vitamin_d', name: b('Vitamin D3', 'ویتامین D3'), category: 'vitamin', emoji: '☀️', evidence: 'moderate',
    purpose: b('Supports bone health and calcium absorption. In Canada, skin makes little vitamin D from October to March.', 'پشتیبانی از سلامت استخوان و جذب کلسیم. در کانادا از مهر تا فروردین پوست ویتامین D کمی می‌سازد.'),
    benefits: b('Helps prevent deficiency. Health Canada recommends 400 IU (10 µg) daily for adults over 50 in addition to food. Claims for immunity, mood or performance are not well supported in people who are not deficient.', 'از کمبود جلوگیری می‌کند. سلامت کانادا برای بزرگسالان بالای ۵۰ سال ۴۰۰ واحد (۱۰ میکروگرم) در روز علاوه بر غذا توصیه می‌کند. ادعاهای ایمنی، خلق یا عملکرد در افراد بدون کمبود پشتوانه قوی ندارد.'),
    usage: b('RDA (food + supplements): 600 IU (15 µg) ages 1–70, 800 IU (20 µg) over 70. Common supplement doses are 400–1,000 IU. Upper limit for adults: 4,000 IU (100 µg) per day unless a clinician directs otherwise.', 'مقدار توصیه‌شده (غذا + مکمل): ۶۰۰ واحد (۱۵ میکروگرم) تا ۷۰ سالگی، ۸۰۰ واحد (۲۰ میکروگرم) بالای ۷۰. دوزهای رایج ۴۰۰ تا ۱۰۰۰ واحد. حد بالا برای بزرگسالان: ۴۰۰۰ واحد (۱۰۰ میکروگرم) در روز مگر به دستور پزشک.'),
    serving: b('1 tablet/softgel or drop = 400, 1,000 or 2,500 IU (check label).', '۱ قرص/کپسول یا قطره = ۴۰۰، ۱۰۰۰ یا ۲۵۰۰ واحد (برچسب را ببینید).'),
    timing: b('With a meal containing fat for better absorption.', 'همراه وعده دارای چربی برای جذب بهتر.'),
    warnings: b('High doses for long periods can raise blood calcium. Interacts with some medications (e.g., thiazide diuretics, some anticonvulsants, orlistat, steroids). People with kidney stones, sarcoidosis or hypercalcaemia need medical advice.', 'دوز بالا برای مدت طولانی کلسیم خون را بالا می‌برد. با برخی داروها تداخل دارد (دیورتیک‌های تیازیدی، برخی ضدتشنج‌ها، اورلیستات، کورتون‌ها). افراد با سنگ کلیه، سارکوئیدوز یا کلسیم بالا باید با پزشک مشورت کنند.'),
    canada: b('Very common and inexpensive: Jamieson, Webber Naturals, Kirkland, Life Brand (Shoppers), Equate (Walmart).', 'بسیار رایج و ارزان: Jamieson، Webber Naturals، Kirkland، Life Brand، Equate.'),
    safety: NPN, nutrient: { key: 'vitD', amount: 25 }, defaultDose: '1000 IU (25 µg)', references: ['Health Canada: Vitamin D and calcium – updated DRIs', 'NIH ODS Vitamin D fact sheet'],
  },
  {
    id: 'vitamin_b12', name: b('Vitamin B12', 'ویتامین B12'), category: 'vitamin', emoji: '🔴', evidence: 'strong',
    purpose: b('Needed for red blood cells and nerve function. Found naturally only in animal foods and fortified products.', 'برای ساخت گلبول قرمز و عملکرد عصب لازم است. به‌طور طبیعی فقط در غذاهای حیوانی و محصولات غنی‌شده.'),
    benefits: b('Essential for vegans, often useful for vegetarians, adults over 50 (reduced absorption) and people on metformin or long-term acid reducers. No proven energy or performance boost if levels are normal.', 'برای وگان‌ها ضروری، برای گیاه‌خواران، بزرگسالان بالای ۵۰ سال و مصرف‌کنندگان متفورمین یا داروهای ضداسید طولانی‌مدت اغلب مفید. در سطح طبیعی اثر ثابت‌شده‌ای بر انرژی ندارد.'),
    usage: b('RDA 2.4 µg/day. Because absorption from pills is low, common supplements are 25–1,000 µg. No upper limit has been set.', 'مقدار توصیه‌شده ۲٫۴ میکروگرم در روز. چون جذب قرص کم است، مکمل‌های رایج ۲۵ تا ۱۰۰۰ میکروگرم‌اند. حد بالایی تعیین نشده است.'),
    serving: b('1 tablet or sublingual (check label).', '۱ قرص یا زیرزبانی.'),
    timing: b('Any time of day.', 'هر زمان از روز.'),
    warnings: b('Can mask folate-deficiency anaemia symptoms if folate is also taken at high doses; get bloodwork if you suspect deficiency.', 'ممکن است علائم کم‌خونی ناشی از کمبود فولات را بپوشاند؛ در صورت شک به کمبود آزمایش خون بدهید.'),
    canada: b('Jamieson, Webber Naturals, Life Brand, Kirkland – all pharmacies and grocery stores.', 'Jamieson، Webber Naturals، Life Brand، Kirkland – همه داروخانه‌ها.'),
    safety: NPN, nutrient: { key: 'b12', amount: 250 }, defaultDose: '250 µg', references: ['NIH ODS Vitamin B12 fact sheet', 'Dietitians of Canada – vegetarian diets'],
  },
  {
    id: 'omega3', name: b('Omega-3 (fish or algae oil, EPA + DHA)', 'امگا-۳ (روغن ماهی یا جلبک)'), category: 'fatty_acid', emoji: '🐟', evidence: 'moderate',
    purpose: b('Provides EPA/DHA for people who rarely eat fatty fish.', 'تأمین EPA/DHA برای کسانی که به‌ندرت ماهی چرب می‌خورند.'),
    benefits: b('Canada’s Food Guide recommends eating fish ~2 times per week. For people with high triglycerides, prescription doses are used under medical care. Evidence for heart-disease prevention in healthy people and for muscle gain is mixed.', 'راهنمای غذایی کانادا خوردن ماهی را حدود ۲ بار در هفته توصیه می‌کند. برای تری‌گلیسرید بالا دوزهای دارویی زیر نظر پزشک. شواهد برای پیشگیری قلبی در افراد سالم و عضله‌سازی متناقض است.'),
    usage: b('Typical intake: 250–1,000 mg combined EPA+DHA per day. Check the label for EPA+DHA, not just “fish oil”.', 'مصرف معمول: ۲۵۰ تا ۱۰۰۰ میلی‌گرم EPA+DHA در روز. روی برچسب مقدار EPA+DHA را ببینید.'),
    serving: b('1–2 softgels (varies).', '۱ تا ۲ کپسول (متغیر).'),
    timing: b('With meals to reduce fishy burps.', 'همراه غذا برای کاهش آروغ ماهی.'),
    warnings: b('Above ~3 g/day may increase bleeding risk, especially with anticoagulants (warfarin) or antiplatelets. Fish allergy: choose algae oil. Stop before surgery if your surgeon advises.', 'بیش از ~۳ گرم در روز ممکن است خطر خونریزی را بیشتر کند، به‌ویژه با داروهای ضدانعقاد (وارفارین). در حساسیت به ماهی روغن جلبک انتخاب کنید.'),
    canada: b('Costco (Kirkland), Jamieson, Webber Naturals, Nature’s Bounty; algae-based in Shoppers, Whole Foods, Amazon.ca.', 'Costco، Jamieson، Webber Naturals؛ نوع جلبکی در Shoppers و Amazon.ca.'),
    safety: NPN, defaultDose: '1000 mg fish oil', references: ['NIH ODS Omega-3 fact sheet', 'Canada’s Food Guide'],
  },
  {
    id: 'magnesium', name: b('Magnesium (glycinate or citrate)', 'منیزیم (گلیسینات یا سیترات)'), category: 'mineral', emoji: '🌙', evidence: 'limited',
    purpose: b('Supports muscle and nerve function; intake from food is often below the RDA.', 'پشتیبانی از عملکرد عضله و عصب؛ دریافت از غذا اغلب کمتر از نیاز است.'),
    benefits: b('Useful if your diet is low in whole grains, legumes, nuts and leafy greens. Evidence for improving sleep or cramps in healthy people is limited.', 'اگر رژیم شما غلات کامل، حبوبات، مغزها و سبزی برگ‌دار کمی دارد مفید است. شواهد برای بهبود خواب یا گرفتگی در افراد سالم محدود است.'),
    usage: b('RDA (food): 310–420 mg depending on age and sex. Upper limit applies to SUPPLEMENTS only: 350 mg/day for adults.', 'مقدار توصیه‌شده (غذا): ۳۱۰ تا ۴۲۰ میلی‌گرم. حد بالا فقط برای مکمل: ۳۵۰ میلی‌گرم در روز.'),
    serving: b('Usually 100–200 mg elemental magnesium per tablet.', 'معمولاً ۱۰۰ تا ۲۰۰ میلی‌گرم منیزیم عنصری در هر قرص.'),
    timing: b('Evening or with meals; separate from some antibiotics (tetracyclines, quinolones) and thyroid medication by at least 2–4 hours.', 'عصر یا با غذا؛ حداقل ۲ تا ۴ ساعت با برخی آنتی‌بیوتیک‌ها و داروی تیروئید فاصله بدهید.'),
    warnings: b('Diarrhoea is common above the UL (especially oxide/citrate). Avoid with kidney disease unless prescribed.', 'بالاتر از حد مجاز اسهال شایع است (به‌ویژه اکسید/سیترات). در بیماری کلیوی بدون تجویز مصرف نکنید.'),
    canada: b('All pharmacies: CanPrev, Jamieson, Webber Naturals, Life Brand.', 'همه داروخانه‌ها: CanPrev، Jamieson، Webber Naturals.'),
    safety: NPN, nutrient: { key: 'magnesium', amount: 150 }, defaultDose: '150 mg', references: ['NIH ODS Magnesium fact sheet', 'Health Canada DRI tables'],
  },
  {
    id: 'calcium', name: b('Calcium (carbonate or citrate)', 'کلسیم (کربنات یا سیترات)'), category: 'mineral', emoji: '🦴', evidence: 'moderate',
    purpose: b('Bone health when dietary calcium is low (e.g., dairy-free diets).', 'سلامت استخوان وقتی کلسیم رژیم کم است (مثلاً رژیم بدون لبنیات).'),
    benefits: b('Food first: milk, yogurt, fortified soy beverage, calcium-set tofu, canned salmon with bones. Supplements help fill a gap but more is not better.', 'اول غذا: شیر، ماست، شیر سویای غنی‌شده، توفو، ماهی کنسروی با استخوان. مکمل فقط کمبود را پر می‌کند؛ بیشتر بهتر نیست.'),
    usage: b('RDA 1,000–1,200 mg/day from all sources. UL 2,500 mg (19–50 y) and 2,000 mg (51+). Take ≤500 mg at a time for best absorption.', 'مقدار توصیه‌شده ۱۰۰۰ تا ۱۲۰۰ میلی‌گرم از همه منابع. حد بالا ۲۵۰۰ (۱۹ تا ۵۰ سال) و ۲۰۰۰ (بالای ۵۱). هر بار حداکثر ۵۰۰ میلی‌گرم.'),
    serving: b('Usually 250–600 mg elemental calcium per tablet.', 'معمولاً ۲۵۰ تا ۶۰۰ میلی‌گرم کلسیم عنصری.'),
    timing: b('Carbonate with food; citrate any time. Separate from iron, thyroid medication and some antibiotics.', 'کربنات با غذا؛ سیترات هر زمان. با آهن، داروی تیروئید و برخی آنتی‌بیوتیک‌ها فاصله بدهید.'),
    warnings: b('Excess may cause constipation and kidney stones in susceptible people.', 'زیاده‌روی ممکن است باعث یبوست و سنگ کلیه در افراد مستعد شود.'),
    canada: b('Jamieson, Caltrate, Kirkland, Life Brand – all pharmacies.', 'Jamieson، Caltrate، Kirkland – همه داروخانه‌ها.'),
    safety: NPN, nutrient: { key: 'calcium', amount: 500 }, defaultDose: '500 mg', references: ['Health Canada: Vitamin D and calcium DRIs', 'NIH ODS Calcium fact sheet'],
  },
  {
    id: 'zinc', name: b('Zinc', 'روی (زینک)'), category: 'mineral', emoji: '🛡️', evidence: 'limited',
    purpose: b('Supports immune function, wound healing and protein synthesis.', 'پشتیبانی از ایمنی، ترمیم زخم و ساخت پروتئین.'),
    benefits: b('Most people meet needs from meat, seafood, legumes and whole grains. Vegetarians may need ~50% more from food. Supplementing without a deficiency has not been shown to improve performance or testosterone.', 'بیشتر افراد از گوشت، غذای دریایی، حبوبات و غلات کامل نیاز را تأمین می‌کنند. گیاه‌خواران ممکن است ~۵۰٪ بیشتر نیاز داشته باشند. مکمل بدون کمبود عملکرد یا تستوسترون را بهبود نداده است.'),
    usage: b('RDA: 11 mg (men), 8 mg (women). UL: 40 mg/day from all sources.', 'مقدار توصیه‌شده: ۱۱ میلی‌گرم (مردان)، ۸ (زنان). حد بالا: ۴۰ میلی‌گرم از همه منابع.'),
    serving: b('Usually 10–25 mg per tablet.', 'معمولاً ۱۰ تا ۲۵ میلی‌گرم.'),
    timing: b('With food to avoid nausea; separate from iron/calcium supplements and some antibiotics.', 'همراه غذا برای جلوگیری از تهوع؛ با آهن/کلسیم و برخی آنتی‌بیوتیک‌ها فاصله بدهید.'),
    warnings: b('Long-term intake above 40 mg/day can cause copper deficiency and anaemia.', 'مصرف طولانی بیش از ۴۰ میلی‌گرم ممکن است کمبود مس و کم‌خونی ایجاد کند.'),
    canada: b('Jamieson, Webber Naturals, Life Brand.', 'Jamieson، Webber Naturals، Life Brand.'),
    safety: NPN, nutrient: { key: 'zinc', amount: 15 }, defaultDose: '15 mg', references: ['NIH ODS Zinc fact sheet'],
  },
  {
    id: 'electrolytes', name: b('Electrolytes (sodium, potassium)', 'الکترولیت‌ها (سدیم، پتاسیم)'), category: 'sports', emoji: '💧', evidence: 'moderate',
    purpose: b('Replace sodium lost in sweat during long or hot sessions.', 'جایگزینی سدیم ازدست‌رفته در عرق در تمرین‌های طولانی یا گرم.'),
    benefits: b('Useful for sessions over ~60–90 minutes, heavy sweaters or hot conditions. For typical 45–60 minute gym sessions, water and normal meals are enough.', 'برای تمرین‌های بیش از ~۶۰ تا ۹۰ دقیقه، تعریق زیاد یا هوای گرم مفید است. برای تمرین‌های معمول ۴۵ تا ۶۰ دقیقه آب و وعده عادی کافی است.'),
    usage: b('Common: 300–600 mg sodium per hour of prolonged sweating, mixed into water.', 'رایج: ۳۰۰ تا ۶۰۰ میلی‌گرم سدیم برای هر ساعت تعریق طولانی، حل‌شده در آب.'),
    serving: b('1 tablet or stick in 500 ml water.', '۱ قرص یا ساشه در ۵۰۰ میلی‌لیتر آب.'),
    timing: b('During and after long workouts.', 'در حین و بعد از تمرین‌های طولانی.'),
    warnings: b('People with high blood pressure, heart failure or kidney disease should check with a clinician – especially for potassium. Many products contain sugar.', 'افراد با فشار خون بالا، نارسایی قلبی یا بیماری کلیوی باید با پزشک مشورت کنند – به‌ویژه برای پتاسیم. بسیاری از محصولات شکر دارند.'),
    canada: b('Nuun, Gatorlyte, Pedialyte, store brands at Walmart, Shoppers, Sport Chek.', 'Nuun، Gatorlyte، Pedialyte و برندهای فروشگاه.'),
    safety: NPN, defaultDose: '1 tablet', references: ['ACSM: Exercise and fluid replacement'],
  },
  {
    id: 'multivitamin', name: b('Multivitamin / multimineral', 'مولتی‌ویتامین / مولتی‌مینرال'), category: 'vitamin', emoji: '💊', evidence: 'limited',
    purpose: b('A low-dose “insurance” product for restrictive or low-calorie diets.', 'محصول «بیمه‌ای» کم‌دوز برای رژیم‌های محدود یا کم‌کالری.'),
    benefits: b('Can help cover gaps on very low-calorie or restricted diets. Health Canada recommends folic-acid-containing multivitamins for anyone who could become pregnant. For well-fed adults, benefits for disease prevention are not established.', 'در رژیم‌های بسیار کم‌کالری یا محدود کمک می‌کند. سلامت کانادا مولتی‌ویتامین حاوی اسید فولیک را برای هر کسی که ممکن است باردار شود توصیه می‌کند. برای بزرگسالان با تغذیه کافی، فایده پیشگیری ثابت نشده.'),
    usage: b('1 tablet daily of a product close to 100% DV – avoid “mega-dose” formulas.', 'روزانه ۱ قرص با مقادیر نزدیک ۱۰۰٪ نیاز – از فرمول‌های «مگادوز» پرهیز کنید.'),
    serving: b('1 tablet', '۱ قرص'),
    timing: b('With a meal.', 'همراه غذا.'),
    warnings: b('Count the vitamin A, D, iron, zinc and folic acid it contains toward upper limits if you take other supplements. Iron-containing formulas: keep away from children.', 'ویتامین A، D، آهن، روی و اسید فولیک آن را در کنار مکمل‌های دیگر در محاسبه حد بالا لحاظ کنید. فرمول‌های آهن‌دار را دور از دسترس کودکان نگه دارید.'),
    canada: b('Centrum, Jamieson, Kirkland, One A Day, Life Brand.', 'Centrum، Jamieson، Kirkland، One A Day.'),
    safety: NPN, defaultDose: '1 tablet', references: ['Health Canada: Folic acid and neural tube defects', 'NIH ODS Multivitamin fact sheet'],
  },
  {
    id: 'iron', name: b('Iron (only if advised)', 'آهن (فقط با توصیه پزشک)'), category: 'mineral', emoji: '🩸', evidence: 'strong',
    purpose: b('Treats confirmed iron deficiency.', 'درمان کمبود آهن تأییدشده.'),
    benefits: b('Effective for diagnosed deficiency (common in menstruating women, endurance athletes and some vegetarians). Should NOT be taken “just in case” – excess iron is harmful.', 'برای کمبود تشخیص‌داده‌شده مؤثر است (در زنان دارای قاعدگی، ورزشکاران استقامتی و برخی گیاه‌خواران شایع). «محض احتیاط» مصرف نکنید – آهن اضافه مضر است.'),
    usage: b('Dose should be set by a clinician after a blood test (ferritin). UL: 45 mg/day elemental iron for adults unless prescribed.', 'دوز باید پس از آزمایش خون (فریتین) توسط پزشک تعیین شود. حد بالا: ۴۵ میلی‌گرم آهن عنصری مگر با تجویز.'),
    serving: b('As prescribed.', 'طبق تجویز.'),
    timing: b('Empty stomach or with vitamin C food; away from calcium, tea and coffee by 2 hours.', 'معده خالی یا با غذای ویتامین C؛ ۲ ساعت فاصله با کلسیم، چای و قهوه.'),
    warnings: b('Can cause constipation and stomach upset. Accidental overdose is a leading cause of poisoning in young children. People with haemochromatosis must avoid iron supplements.', 'ممکن است یبوست و ناراحتی معده ایجاد کند. مسمومیت تصادفی از علل مهم مسمومیت کودکان است. افراد دارای هموکروماتوز نباید مصرف کنند.'),
    canada: b('Pharmacies (e.g., Palafer, Feramax, Jamieson) – ask the pharmacist.', 'داروخانه‌ها (Palafer، Feramax) – از داروساز بپرسید.'),
    safety: NPN, nutrient: { key: 'iron', amount: 0 }, defaultDose: 'As prescribed', references: ['NIH ODS Iron fact sheet'],
  },
]

export const SUPPLEMENT_MAP: Record<string, Supplement> = Object.fromEntries(SUPPLEMENTS.map((s) => [s.id, s]))
