import type { Bi, Cuisine, Equipment, MealType, Recipe, RecipeIngredient } from '@/types'

/**
 * Recipe database. Ingredient grams are for the WHOLE recipe; nutrition per serving is computed
 * from the food database, so substitutions and serving changes recalculate automatically.
 * Iranian dishes use lighter, fitness-friendly versions (less oil, leaner meat, measured rice)
 * and ingredients available in mainstream Canadian supermarkets (see substitutions in foods.ts).
 */

type Ing = [foodId: string, grams: number, optional?: boolean]
interface Def {
  id: string
  en: string
  fa: string
  den: string
  dfa: string
  cuisine: Cuisine
  meal: MealType[]
  servings: number
  prep: number
  cook: number
  diff: Recipe['difficulty']
  emoji: string
  ing: Ing[]
  steps: [string, string][]
  portion: [string, string]
  eq?: Equipment[]
  tags?: Recipe['tags']
  cooked?: number
}

function r(d: Def): Recipe & { cookedWeightG?: number } {
  const ingredients: RecipeIngredient[] = d.ing.map(([foodId, grams, optional]) => ({ foodId, grams, optional }))
  return {
    id: d.id,
    name: { en: d.en, fa: d.fa },
    description: { en: d.den, fa: d.dfa },
    cuisine: d.cuisine,
    mealTypes: d.meal,
    servings: d.servings,
    prepMin: d.prep,
    cookMin: d.cook,
    difficulty: d.diff,
    emoji: d.emoji,
    ingredients,
    steps: d.steps.map(([en, fa]): Bi => ({ en, fa })),
    portion: { en: d.portion[0], fa: d.portion[1] },
    equipment: d.eq,
    tags: d.tags,
    cookedWeightG: d.cooked,
  }
}

const RICE_STEPS: [string, string] = [
  'Rinse the basmati rice 3 times, then cook it kateh-style: simmer with 1.5× its volume of water and a pinch of salt until the water is absorbed, then steam on low for 20 minutes (or use a rice cooker).',
  'برنج باسماتی را ۳ بار بشویید و به‌صورت کته بپزید: با ۱٫۵ برابر حجمش آب و کمی نمک بجوشانید تا آب کشیده شود، سپس ۲۰ دقیقه روی حرارت ملایم دم بگذارید (یا از پلوپز استفاده کنید).',
]

export const RECIPES = [
  // ════════════ IRANIAN
  r({
    id: 'ghormeh_sabzi', en: 'Ghormeh Sabzi with rice', fa: 'قورمه‌سبزی با برنج',
    den: 'Herb stew with beef and kidney beans – lighter version with measured oil and rice.', dfa: 'خورش سبزی با گوشت و لوبیا قرمز – نسخه سبک‌تر با روغن و برنج اندازه‌گیری‌شده.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 25, cook: 150, diff: 'medium', emoji: '🥬',
    ing: [['beef_stew', 500], ['herbs', 400], ['fenugreek_dried', 8], ['kidney_beans', 350], ['onion', 150], ['dried_lime', 32], ['canola_oil', 20], ['turmeric', 3], ['basmati_raw', 240]],
    steps: [
      ['Dice the onion and sauté in half the oil until golden; add turmeric and the beef cubes and brown on all sides.', 'پیاز را خرد کنید و در نصف روغن طلایی کنید؛ زردچوبه و گوشت را اضافه و از همه طرف تفت دهید.'],
      ['Add 4 cups of water, cover and simmer for 1 hour.', '۴ لیوان آب اضافه کنید، درب را ببندید و ۱ ساعت بپزید.'],
      ['Finely chop the herbs and sauté them in the remaining oil for 10 minutes with the dried fenugreek until fragrant and darker (do not burn).', 'سبزی را ریز خرد کنید و با شنبلیله خشک در باقی روغن ۱۰ دقیقه سرخ کنید تا معطر و تیره شود (نسوزد).'],
      ['Add the herbs, pierced dried limes (or lime juice + zest) and kidney beans to the meat. Simmer 1 more hour until thick. Season with salt and pepper.', 'سبزی، لیمو عمانی سوراخ‌شده (یا آب و پوست لیموترش) و لوبیا را به گوشت اضافه کنید. ۱ ساعت دیگر بپزید تا جا بیفتد. نمک و فلفل بزنید.'],
      RICE_STEPS,
    ],
    portion: ['1 ladle of stew + 3–4 spoonfuls (kafgir) of rice', '۱ ملاقه خورش + ۳ تا ۴ کفگیر برنج'],
    eq: ['stove'], tags: ['traditional', 'high_protein', 'meal_prep'], cooked: 2000,
  }),
  r({
    id: 'gheimeh', en: 'Gheimeh with rice and baked potato sticks', fa: 'خورش قیمه با برنج و سیب‌زمینی تنوری',
    den: 'Split-pea and tomato stew with beef; potatoes are oven-baked instead of deep-fried.', dfa: 'خورش لپه و گوجه با گوشت؛ سیب‌زمینی به‌جای سرخ‌کردن در فر پخته می‌شود.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 120, diff: 'medium', emoji: '🍲',
    ing: [['beef_stew', 450], ['split_peas', 150], ['onion', 150], ['tomato_paste', 48], ['dried_lime', 24], ['canola_oil', 20], ['turmeric', 3], ['potato', 300], ['saffron', 0.2], ['basmati_raw', 240]],
    steps: [
      ['Soak split peas for 1 hour (optional). Sauté diced onion in 2 tsp oil, add turmeric and beef, and brown.', 'لپه را ۱ ساعت خیس کنید (اختیاری). پیاز را در ۲ قاشق چای‌خوری روغن تفت دهید، زردچوبه و گوشت را اضافه کنید.'],
      ['Stir in tomato paste for 2 minutes, add split peas, dried limes and 4 cups of water. Simmer covered 90 minutes.', 'رب را ۲ دقیقه تفت دهید، لپه، لیمو عمانی و ۴ لیوان آب اضافه کنید. ۹۰ دقیقه با درب بسته بپزید.'],
      ['Cut potatoes into thin sticks, toss with the remaining oil and bake at 220 °C (425 °F) for 25–30 minutes, or air-fry.', 'سیب‌زمینی را خلالی کنید، با باقی روغن مخلوط و در فر ۲۲۰ درجه ۲۵ تا ۳۰ دقیقه بپزید یا در هواپز.'],
      ['Add bloomed saffron to the stew, adjust salt, and top with potato sticks when serving.', 'زعفران دم‌کرده را به خورش اضافه کنید، نمک را تنظیم و هنگام سرو خلال سیب‌زمینی بریزید.'],
      RICE_STEPS,
    ],
    portion: ['1 ladle of stew + 3–4 spoonfuls (kafgir) of rice', '۱ ملاقه خورش + ۳ تا ۴ کفگیر برنج'],
    eq: ['stove', 'oven'], tags: ['traditional', 'high_protein'], cooked: 1900,
  }),
  r({
    id: 'fesenjan', en: 'Fesenjan (walnut-pomegranate chicken) with rice', fa: 'خورش فسنجان با مرغ و برنج',
    den: 'Rich walnut and pomegranate stew; this version uses less walnut and lean chicken thighs.', dfa: 'خورش گردو و انار؛ این نسخه گردوی کمتر و ران مرغ کم‌چرب دارد.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 90, diff: 'medium', emoji: '🍗',
    ing: [['chicken_thigh', 600], ['walnuts', 160], ['pom_molasses', 80], ['onion', 150], ['canola_oil', 10], ['turmeric', 2], ['basmati_raw', 240]],
    steps: [
      ['Toast the walnuts in a dry pan for 3 minutes, then grind finely in a blender or food processor.', 'گردو را ۳ دقیقه در تابه خشک تفت دهید، سپس در مخلوط‌کن ریز آسیاب کنید.'],
      ['Cook the ground walnuts with 3 cups of water on low heat for 45 minutes, stirring, until the oil starts to separate.', 'گردوی آسیاب‌شده را با ۳ لیوان آب روی حرارت ملایم ۴۵ دقیقه بپزید و هم بزنید تا روغن بیندازد.'],
      ['Meanwhile sauté onion in the oil with turmeric, then brown the chicken pieces.', 'در همین حال پیاز را با زردچوبه در روغن تفت دهید و تکه‌های مرغ را سرخ کنید.'],
      ['Add chicken and pomegranate molasses (or reduced pomegranate juice) to the walnuts; simmer 30 minutes. Balance sour/sweet with salt or a little honey if needed.', 'مرغ و رب انار (یا آب انار غلیظ‌شده) را به گردو اضافه و ۳۰ دقیقه بپزید. ترشی و شیرینی را با نمک یا کمی عسل تنظیم کنید.'],
      RICE_STEPS,
    ],
    portion: ['1 small ladle of stew + 3 spoonfuls (kafgir) of rice', '۱ ملاقه کوچک خورش + ۳ کفگیر برنج'],
    eq: ['stove', 'blender'], tags: ['traditional'], cooked: 1700,
  }),
  r({
    id: 'zereshk_polo', en: 'Zereshk Polo ba Morgh (barberry rice with chicken)', fa: 'زرشک‌پلو با مرغ',
    den: 'Saffron rice with tart barberries and braised chicken breast.', dfa: 'پلوی زعفرانی با زرشک و مرغ پخته.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 60, diff: 'medium', emoji: '🍚',
    ing: [['chicken_breast', 600], ['basmati_raw', 280], ['barberries', 40], ['onion', 150], ['saffron', 0.3], ['butter', 15], ['canola_oil', 15], ['turmeric', 2], ['tomato_paste', 16]],
    steps: [
      ['Slice onion and sauté in the oil with turmeric. Add chicken, tomato paste, salt, pepper and 1 cup water; simmer 35–40 minutes.', 'پیاز را خلالی کنید و با زردچوبه در روغن تفت دهید. مرغ، رب، نمک، فلفل و ۱ لیوان آب اضافه و ۳۵ تا ۴۰ دقیقه بپزید.'],
      ['Grind saffron and bloom it in 3 tbsp hot water.', 'زعفران را بسایید و در ۳ قاشق آب داغ دم کنید.'],
      ['Cook the rice (kateh or rice cooker). Mix a cup of rice with half the saffron water.', 'برنج را بپزید (کته یا پلوپز). یک لیوان از برنج را با نصف زعفران مخلوط کنید.'],
      ['Rinse barberries (or chopped dried cranberries), then warm 1 minute in the butter – they burn quickly.', 'زرشک (یا کرن‌بری خردشده) را بشویید و ۱ دقیقه در کره گرم کنید – زود می‌سوزد.'],
      ['Serve rice topped with saffron rice and barberries, chicken on the side with its sauce and remaining saffron.', 'برنج را با برنج زعفرانی و زرشک تزئین و مرغ را با سس و باقی زعفران کنار آن سرو کنید.'],
    ],
    portion: ['1 piece of chicken (≈150 g raw) + 4 spoonfuls (kafgir) of rice', '۱ تکه مرغ (≈۱۵۰ گرم خام) + ۴ کفگیر برنج'],
    eq: ['stove'], tags: ['traditional', 'high_protein'], cooked: 1550,
  }),
  r({
    id: 'baghali_polo', en: 'Baghali Polo with chicken (dill & fava bean rice)', fa: 'باقالی‌پلو با مرغ',
    den: 'Dill and fava-bean rice served with saffron chicken. Frozen lima beans or edamame work as substitutes.', dfa: 'پلوی شوید و باقالی با مرغ زعفرانی. لوبیا لیما یا ادامامه منجمد جایگزین مناسبی است.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 60, diff: 'medium', emoji: '🫛',
    ing: [['basmati_raw', 280], ['fava_beans', 300], ['dill', 30], ['chicken_thigh', 500], ['canola_oil', 20], ['saffron', 0.2], ['onion', 100], ['turmeric', 2]],
    steps: [
      ['Braise chicken with sliced onion, turmeric, half the oil, salt and 1 cup water for 40 minutes.', 'مرغ را با پیاز خلالی، زردچوبه، نصف روغن، نمک و ۱ لیوان آب ۴۰ دقیقه بپزید.'],
      ['Parboil rice in salted water for 6–7 minutes; add fava beans in the last 2 minutes and drain.', 'برنج را ۶ تا ۷ دقیقه در آب نمک بجوشانید؛ باقالی را ۲ دقیقه آخر اضافه و آبکش کنید.'],
      ['Layer rice, beans and chopped dill in a pot with the remaining oil at the bottom. Steam on low 40 minutes.', 'برنج، باقالی و شوید خردشده را لایه‌لایه در قابلمه با باقی روغن در کف بریزید. ۴۰ دقیقه دم بگذارید.'],
      ['Drizzle bloomed saffron over the chicken and serve with the rice.', 'زعفران دم‌کرده را روی مرغ بریزید و با پلو سرو کنید.'],
    ],
    portion: ['1 chicken thigh (≈125 g raw) + 4 spoonfuls (kafgir) of rice', '۱ ران مرغ (≈۱۲۵ گرم خام) + ۴ کفگیر پلو'],
    eq: ['stove'], tags: ['traditional', 'high_protein'], cooked: 1600,
  }),
  r({
    id: 'adas_polo', en: 'Adas Polo (lentil rice with dates and raisins)', fa: 'عدس‌پلو با خرما و کشمش',
    den: 'Lentils and rice with lean ground beef, sweetened with dates and raisins.', dfa: 'عدس و برنج با گوشت چرخ‌کرده کم‌چرب، با خرما و کشمش.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 50, diff: 'easy', emoji: '🍛',
    ing: [['basmati_raw', 240], ['lentils', 120], ['raisins', 36], ['dates', 72], ['onion', 150], ['canola_oil', 20], ['ground_beef', 300, true], ['turmeric', 2]],
    steps: [
      ['Boil lentils in water for 15–20 minutes until just tender; drain.', 'عدس را ۱۵ تا ۲۰ دقیقه بجوشانید تا نیم‌پز شود؛ آبکش کنید.'],
      ['Cook rice and lentils together kateh-style (or in a rice cooker).', 'برنج و عدس را با هم کته کنید (یا در پلوپز).'],
      ['Sauté sliced onion in the oil with turmeric; brown the ground beef with it and season.', 'پیاز را با زردچوبه در روغن تفت دهید؛ گوشت چرخ‌کرده را اضافه و سرخ کنید و نمک بزنید.'],
      ['Warm pitted chopped dates and raisins in the pan for 1 minute. Serve rice topped with the beef, dates and raisins.', 'خرمای خردشده و کشمش را ۱ دقیقه در تابه گرم کنید. پلو را با گوشت، خرما و کشمش سرو کنید.'],
    ],
    portion: ['1 plate ≈ 4 spoonfuls (kafgir) with toppings', '۱ بشقاب ≈ ۴ کفگیر با مخلفات'],
    eq: ['stove'], tags: ['traditional'], cooked: 1500,
  }),
  r({
    id: 'loobia_polo', en: 'Loobia Polo (green bean & beef rice)', fa: 'لوبیاپلو',
    den: 'Tomato rice with green beans and extra-lean ground beef.', dfa: 'پلوی گوجه‌ای با لوبیا سبز و گوشت چرخ‌کرده کم‌چرب.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 55, diff: 'easy', emoji: '🫘',
    ing: [['basmati_raw', 280], ['ground_beef', 400], ['green_beans', 300], ['tomato_paste', 48], ['onion', 150], ['canola_oil', 15], ['turmeric', 3]],
    steps: [
      ['Sauté diced onion in the oil with turmeric; add ground beef and cook until browned.', 'پیاز خردشده را با زردچوبه در روغن تفت دهید؛ گوشت را اضافه و سرخ کنید.'],
      ['Add green beans cut into 1 cm pieces, tomato paste, cinnamon (optional), salt and pepper; cook 10 minutes.', 'لوبیا سبز ۱ سانتی، رب، دارچین (اختیاری)، نمک و فلفل را اضافه و ۱۰ دقیقه بپزید.'],
      ['Parboil rice 6 minutes and drain. Layer rice and the bean mixture in the pot.', 'برنج را ۶ دقیقه بجوشانید و آبکش کنید. برنج و مایه لوبیا را لایه‌لایه بریزید.'],
      ['Steam covered on low for 40 minutes. Fluff and mix before serving.', '۴۰ دقیقه با درب بسته دم بگذارید. قبل از سرو مخلوط کنید.'],
    ],
    portion: ['1 plate ≈ 4–5 spoonfuls (kafgir)', '۱ بشقاب ≈ ۴ تا ۵ کفگیر'],
    eq: ['stove'], tags: ['traditional', 'high_protein'], cooked: 1650,
  }),
  r({
    id: 'tahchin', en: 'Tahchin (baked saffron yogurt rice with chicken)', fa: 'ته‌چین مرغ',
    den: 'Crispy baked rice cake layered with chicken; Greek yogurt raises the protein.', dfa: 'ته‌چین برشته با مرغ؛ ماست یونانی پروتئین را بیشتر می‌کند.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 25, cook: 90, diff: 'hard', emoji: '🥘',
    ing: [['basmati_raw', 280], ['chicken_breast', 500], ['greek_yogurt', 300], ['egg', 100], ['saffron', 0.3], ['canola_oil', 20], ['barberries', 20], ['onion', 100]],
    steps: [
      ['Poach chicken with onion and salt for 30 minutes; shred.', 'مرغ را با پیاز و نمک ۳۰ دقیقه بپزید و ریش‌ریش کنید.'],
      ['Parboil rice 6–7 minutes and drain.', 'برنج را ۶ تا ۷ دقیقه بجوشانید و آبکش کنید.'],
      ['Whisk yogurt, eggs, bloomed saffron and salt. Mix two-thirds of the rice into it.', 'ماست، تخم‌مرغ، زعفران دم‌کرده و نمک را هم بزنید. دو سوم برنج را با آن مخلوط کنید.'],
      ['Oil a glass or non-stick dish. Press in half the yogurt rice, a layer of chicken, then the rest of the rice. Cover with foil.', 'ظرف پیرکس یا نچسب را چرب کنید. نصف برنج ماستی، لایه مرغ و بقیه برنج را بریزید و فشرده کنید. روی آن فویل بکشید.'],
      ['Bake at 200 °C (400 °F) for 75–90 minutes until golden underneath. Flip onto a plate and top with barberries.', 'در فر ۲۰۰ درجه ۷۵ تا ۹۰ دقیقه بپزید تا زیر آن طلایی شود. برگردانید و با زرشک تزئین کنید.'],
    ],
    portion: ['1 square slice (¼ of the dish)', '۱ برش مربع (یک‌چهارم ظرف)'],
    eq: ['oven', 'stove'], tags: ['traditional', 'high_protein'], cooked: 1500,
  }),
  r({
    id: 'joojeh_kabab', en: 'Joojeh Kabab with rice and grilled tomato', fa: 'جوجه‌کباب با برنج و گوجه کبابی',
    den: 'Saffron-lemon yogurt chicken skewers – grill, oven or air fryer.', dfa: 'جوجه‌کباب زعفرانی با ماست و لیمو – منقل، فر یا هواپز.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 20, diff: 'easy', emoji: '🍢',
    ing: [['chicken_breast', 700], ['greek_yogurt', 150], ['onion', 150], ['lemon_juice', 45], ['saffron', 0.2], ['olive_oil', 14], ['tomato', 375], ['basmati_raw', 240]],
    steps: [
      ['Grate the onion and squeeze out the juice. Mix onion juice, yogurt, lemon juice, olive oil, bloomed saffron, salt and pepper.', 'پیاز را رنده کنید و آب آن را بگیرید. آب پیاز، ماست، آب لیمو، روغن زیتون، زعفران، نمک و فلفل را مخلوط کنید.'],
      ['Cut chicken into 4 cm cubes and marinate for at least 4 hours (overnight is best).', 'مرغ را ۴ سانتی خرد کنید و حداقل ۴ ساعت (بهتر یک شب) مرینیت کنید.'],
      ['Thread onto skewers with halved tomatoes. Grill 12–15 minutes, or bake at 230 °C (450 °F) for 18–20 minutes, or air-fry at 200 °C for 14 minutes.', 'با گوجه‌های نصف‌شده به سیخ بکشید. ۱۲ تا ۱۵ دقیقه کباب کنید، یا در فر ۲۳۰ درجه ۱۸ تا ۲۰ دقیقه، یا هواپز ۲۰۰ درجه ۱۴ دقیقه.'],
      RICE_STEPS,
    ],
    portion: ['1 skewer (≈175 g raw chicken) + 3 spoonfuls (kafgir) of rice', '۱ سیخ (≈۱۷۵ گرم مرغ خام) + ۳ کفگیر برنج'],
    eq: ['grill'], tags: ['traditional', 'high_protein'], cooked: 1600,
  }),
  r({
    id: 'koobideh', en: 'Koobideh Kabab (pan or oven) with rice', fa: 'کباب کوبیده (تابه‌ای یا فر) با برنج',
    den: 'Ground-beef kabab made with extra-lean beef, cooked in a pan or oven.', dfa: 'کباب کوبیده با گوشت کم‌چرب، در تابه یا فر.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 15, diff: 'medium', emoji: '🥩',
    ing: [['ground_beef', 600], ['onion', 150], ['turmeric', 2], ['tomato', 375], ['basmati_raw', 240]],
    steps: [
      ['Grate onion and squeeze out all the juice (this keeps kababs from falling apart).', 'پیاز را رنده کنید و آب آن را کاملاً بگیرید (تا کباب از هم نپاشد).'],
      ['Knead beef, onion pulp, turmeric, salt and pepper for 5 minutes until sticky. Rest 1 hour in the fridge.', 'گوشت، پیاز، زردچوبه، نمک و فلفل را ۵ دقیقه ورز دهید تا چسبناک شود. ۱ ساعت در یخچال بگذارید.'],
      ['Shape into long kababs on a lined tray or directly in a non-stick pan. Pan-cook 4 minutes per side, or broil at high for 10–12 minutes, with halved tomatoes.', 'به شکل کباب‌های بلند روی سینی یا در تابه نچسب شکل دهید. هر طرف ۴ دقیقه در تابه یا ۱۰ تا ۱۲ دقیقه زیر گریل فر همراه گوجه بپزید.'],
      RICE_STEPS,
    ],
    portion: ['1 kabab (≈150 g raw) + 3 spoonfuls (kafgir) of rice', '۱ سیخ (≈۱۵۰ گرم خام) + ۳ کفگیر برنج'],
    eq: ['stove', 'oven'], tags: ['traditional', 'high_protein', 'quick'], cooked: 1500,
  }),
  r({
    id: 'abgoosht', en: 'Abgoosht (Dizi) – lamb & chickpea stew', fa: 'آبگوشت (دیزی)',
    den: 'Slow-cooked lamb, chickpea, bean and potato stew served with flatbread. Pressure cooker friendly.', dfa: 'آبگوشت گوسفندی با نخود، لوبیا و سیب‌زمینی همراه نان. مناسب زودپز.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 180, diff: 'medium', emoji: '🍖',
    ing: [['lamb', 400], ['chickpeas', 240], ['kidney_beans', 120], ['potato', 340], ['onion', 150], ['tomato', 250], ['tomato_paste', 32], ['dried_lime', 16], ['turmeric', 3], ['flatbread', 180]],
    steps: [
      ['Put lamb, quartered onion, turmeric and 6 cups water in a pot; simmer 2 hours (or 45 minutes in a pressure cooker). Skim the foam.', 'گوشت، پیاز چهارقاچ، زردچوبه و ۶ لیوان آب را در قابلمه بریزید؛ ۲ ساعت بپزید (یا ۴۵ دقیقه در زودپز). کف را بگیرید.'],
      ['Add chickpeas, beans, peeled potatoes, tomatoes, tomato paste and dried limes. Cook 45 more minutes.', 'نخود، لوبیا، سیب‌زمینی، گوجه، رب و لیمو عمانی را اضافه و ۴۵ دقیقه دیگر بپزید.'],
      ['Strain the broth into bowls (serve with torn bread). Mash the solids into “goosht koobideh”.', 'آب آن را در کاسه بریزید (با نان ترید کنید). مواد را بکوبید تا گوشت‌کوبیده شود.'],
    ],
    portion: ['1 bowl of broth + 1 small plate of goosht koobideh + ½ flatbread', '۱ کاسه آب + ۱ بشقاب کوچک گوشت‌کوبیده + نصف نان'],
    eq: ['stove', 'pressure_cooker'], tags: ['traditional', 'meal_prep'], cooked: 2200,
  }),
  r({
    id: 'ash_reshteh', en: 'Ash Reshteh (herb, bean & noodle soup)', fa: 'آش رشته',
    den: 'Hearty herb and legume soup with noodles, topped with kashk (or Greek yogurt) and fried onion.', dfa: 'آش سبزی و حبوبات با رشته، با کشک (یا ماست یونانی) و پیاز داغ.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 6, prep: 25, cook: 120, diff: 'medium', emoji: '🥣',
    ing: [['linguine', 120], ['herbs', 300], ['spinach', 150], ['chickpeas', 160], ['kidney_beans', 160], ['lentils', 60], ['onion', 300], ['canola_oil', 20], ['kashk', 96], ['broth', 1500], ['turmeric', 3]],
    steps: [
      ['Slice onions thinly and fry in the oil with turmeric until deep golden (piaz dagh). Set aside a third for garnish.', 'پیاز را نازک خلالی کنید و با زردچوبه در روغن سرخ کنید تا طلایی تیره شود. یک سوم را برای تزئین کنار بگذارید.'],
      ['Add broth, lentils, chickpeas and beans; simmer 40 minutes.', 'آب مرغ/سبزیجات، عدس، نخود و لوبیا را اضافه و ۴۰ دقیقه بپزید.'],
      ['Add chopped herbs and spinach; simmer 30 minutes.', 'سبزی و اسفناج خردشده را اضافه و ۳۰ دقیقه بپزید.'],
      ['Add broken noodles (reshteh or linguine) and cook 10–12 minutes, stirring so they don’t stick.', 'رشته (یا لینگوئینی شکسته) را اضافه و ۱۰ تا ۱۲ دقیقه بپزید و هم بزنید.'],
      ['Serve topped with kashk (or Greek yogurt + crumbled feta), fried onion and dried mint.', 'با کشک (یا ماست یونانی و فتا)، پیاز داغ و نعناع خشک سرو کنید.'],
    ],
    portion: ['1 large bowl ≈ 2 ladles', '۱ کاسه بزرگ ≈ ۲ ملاقه'],
    eq: ['stove'], tags: ['traditional', 'vegetarian', 'meal_prep'], cooked: 2400,
  }),
  r({
    id: 'mirza_ghasemi', en: 'Mirza Ghasemi (smoky eggplant, tomato & egg)', fa: 'میرزاقاسمی',
    den: 'Northern Iranian dip of roasted eggplant, garlic, tomato and egg, served with bread.', dfa: 'غذای شمالی با بادمجان کبابی، سیر، گوجه و تخم‌مرغ، همراه نان.',
    cuisine: 'iranian', meal: ['breakfast', 'lunch', 'dinner'], servings: 4, prep: 10, cook: 45, diff: 'easy', emoji: '🍆',
    ing: [['eggplant', 900], ['tomato', 375], ['garlic', 20], ['egg', 150], ['olive_oil', 20], ['turmeric', 2], ['flatbread', 180]],
    steps: [
      ['Roast whole eggplants over a gas flame, on a grill, or under the broiler (230 °C) for 30–40 minutes, turning, until collapsed. Peel and mash.', 'بادمجان را روی شعله، منقل یا زیر گریل فر ۳۰ تا ۴۰ دقیقه کباب کنید تا نرم شود. پوست بگیرید و له کنید.'],
      ['Sauté minced garlic in the oil with turmeric for 1 minute; add grated tomatoes and cook 8 minutes.', 'سیر را با زردچوبه ۱ دقیقه در روغن تفت دهید؛ گوجه رنده‌شده را اضافه و ۸ دقیقه بپزید.'],
      ['Add eggplant and cook 5 minutes. Make wells, crack in the eggs and stir gently once they begin to set. Season.', 'بادمجان را اضافه و ۵ دقیقه بپزید. تخم‌مرغ‌ها را بشکنید و وقتی کمی بسته شد آرام هم بزنید. نمک بزنید.'],
    ],
    portion: ['1 small plate (≈1 cup) + ½ flatbread', '۱ بشقاب کوچک (≈۱ لیوان) + نصف نان'],
    eq: ['stove', 'oven'], tags: ['traditional', 'vegetarian'], cooked: 1300,
  }),
  r({
    id: 'kookoo_sabzi', en: 'Kookoo Sabzi (Persian herb frittata)', fa: 'کوکو سبزی',
    den: 'Herb-packed egg frittata with walnuts and barberries – great cold for lunch boxes.', dfa: 'کوکوی پر از سبزی با گردو و زرشک – سرد هم خوشمزه است.',
    cuisine: 'iranian', meal: ['breakfast', 'lunch', 'dinner', 'snack'], servings: 4, prep: 20, cook: 30, diff: 'easy', emoji: '🥚',
    ing: [['herbs', 300], ['egg', 300], ['walnuts', 30], ['barberries', 15], ['olive_oil', 20], ['turmeric', 2]],
    steps: [
      ['Finely chop the herbs (a food processor is fine) and pat dry.', 'سبزی را ریز خرد کنید (غذاساز هم مناسب است) و خشک کنید.'],
      ['Beat the eggs with turmeric, salt, pepper and ½ tsp baking powder. Fold in herbs, chopped walnuts and barberries.', 'تخم‌مرغ‌ها را با زردچوبه، نمک، فلفل و نصف قاشق بکینگ پودر بزنید. سبزی، گردوی خردشده و زرشک را اضافه کنید.'],
      ['Heat the oil in a non-stick pan, pour in the mixture, cover and cook on low 15 minutes; flip (cut into quarters) and cook 10 more. Or bake at 180 °C for 25 minutes.', 'روغن را در تابه نچسب داغ کنید، مایه را بریزید، درب را بگذارید و ۱۵ دقیقه روی حرارت ملایم بپزید؛ چهار تکه کنید و برگردانید و ۱۰ دقیقه دیگر بپزید. یا در فر ۱۸۰ درجه ۲۵ دقیقه.'],
    ],
    portion: ['1 wedge (¼ pan)', '۱ برش (یک‌چهارم تابه)'],
    eq: ['stove'], tags: ['traditional', 'vegetarian', 'meal_prep'], cooked: 600,
  }),
  r({
    id: 'dolmeh', en: 'Dolmeh Barg (stuffed grape leaves)', fa: 'دلمه برگ مو',
    den: 'Grape leaves stuffed with rice, beef, split peas and herbs, cooked in a sweet-sour sauce.', dfa: 'برگ مو با برنج، گوشت، لپه و سبزی در سس ملس.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 5, prep: 45, cook: 60, diff: 'hard', emoji: '🍃',
    ing: [['grape_leaves', 160], ['basmati_raw', 150], ['ground_beef', 300], ['split_peas', 50], ['herbs', 100], ['onion', 150], ['olive_oil', 20], ['lemon_juice', 45], ['tomato_paste', 16]],
    steps: [
      ['Rinse grape leaves well (jarred leaves are salty). Parboil rice and split peas 10 minutes; drain.', 'برگ مو را خوب بشویید (شیشه‌ای‌ها شورند). برنج و لپه را ۱۰ دقیقه بجوشانید و آبکش کنید.'],
      ['Sauté onion in half the oil, brown the beef, then mix with rice, split peas, chopped herbs, salt and pepper.', 'پیاز را در نصف روغن تفت دهید، گوشت را سرخ کنید و با برنج، لپه، سبزی، نمک و فلفل مخلوط کنید.'],
      ['Place 1 tbsp filling on each leaf, fold the sides and roll tightly.', 'روی هر برگ ۱ قاشق مایه بگذارید، کناره‌ها را تا کنید و محکم بپیچید.'],
      ['Pack rolls in a pot, add 2 cups water mixed with lemon juice, tomato paste and the remaining oil. Put a plate on top and simmer 50–60 minutes.', 'دلمه‌ها را در قابلمه بچینید، ۲ لیوان آب با آب لیمو، رب و باقی روغن اضافه کنید. یک بشقاب رویشان بگذارید و ۵۰ تا ۶۰ دقیقه بپزید.'],
    ],
    portion: ['8 rolls', '۸ عدد دلمه'],
    eq: ['stove'], tags: ['traditional'], cooked: 1100,
  }),
  r({
    id: 'sabzi_polo_mahi', en: 'Sabzi Polo ba Mahi (herb rice with fish)', fa: 'سبزی‌پلو با ماهی',
    den: 'Herb rice with pan-seared white fish – a Nowruz classic made with Canadian haddock or cod.', dfa: 'سبزی‌پلو با ماهی سفید سرخ‌شده – غذای نوروزی با ماهی هادوک یا کاد کانادایی.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 50, diff: 'medium', emoji: '🐟',
    ing: [['basmati_raw', 280], ['herbs', 200], ['dill', 30], ['garlic', 12], ['white_fish', 600], ['canola_oil', 20], ['turmeric', 2], ['lemon_juice', 30]],
    steps: [
      ['Parboil rice 6–7 minutes, drain and mix with chopped herbs, dill and minced garlic. Steam with 2 tsp oil for 40 minutes.', 'برنج را ۶ تا ۷ دقیقه بجوشانید، آبکش و با سبزی، شوید و سیر خردشده مخلوط کنید. با ۲ قاشق چای‌خوری روغن ۴۰ دقیقه دم کنید.'],
      ['Pat fish dry, season with turmeric, salt and pepper.', 'ماهی را خشک و با زردچوبه، نمک و فلفل مزه‌دار کنید.'],
      ['Sear in the remaining oil 3–4 minutes per side (or bake 12 minutes at 200 °C). Squeeze lemon over.', 'در باقی روغن هر طرف ۳ تا ۴ دقیقه سرخ کنید (یا ۱۲ دقیقه در فر ۲۰۰ درجه). آب لیمو بریزید.'],
    ],
    portion: ['1 fillet (≈150 g raw) + 4 spoonfuls (kafgir) of rice', '۱ تکه ماهی (≈۱۵۰ گرم خام) + ۴ کفگیر پلو'],
    eq: ['stove'], tags: ['traditional', 'high_protein'], cooked: 1500,
  }),
  r({
    id: 'kashk_bademjan', en: 'Kashk-e Bademjan (eggplant & kashk dip)', fa: 'کشک بادمجان',
    den: 'Roasted eggplant with kashk, onion, garlic and walnuts. Greek yogurt + feta can replace kashk.', dfa: 'بادمجان با کشک، پیاز، سیر و گردو. ماست یونانی و فتا می‌تواند جایگزین کشک شود.',
    cuisine: 'iranian', meal: ['lunch', 'dinner', 'snack'], servings: 4, prep: 15, cook: 40, diff: 'easy', emoji: '🍆',
    ing: [['eggplant', 900], ['kashk', 96], ['onion', 150], ['walnuts', 20], ['canola_oil', 20], ['garlic', 12], ['flatbread', 135]],
    steps: [
      ['Peel and slice the eggplant, brush lightly with half the oil and roast at 220 °C for 25 minutes (instead of frying).', 'بادمجان را پوست بگیرید و ورقه کنید، کمی با نصف روغن چرب و در فر ۲۲۰ درجه ۲۵ دقیقه بپزید (به‌جای سرخ‌کردن).'],
      ['Fry sliced onion and garlic in the remaining oil until golden.', 'پیاز و سیر را در باقی روغن طلایی کنید.'],
      ['Mash eggplant with most of the onion and ½ cup water; simmer 10 minutes. Stir in kashk (or Greek yogurt + feta) off the heat.', 'بادمجان را با بیشتر پیاز داغ و نصف لیوان آب له کنید و ۱۰ دقیقه بپزید. کشک (یا ماست یونانی و فتا) را بیرون از حرارت اضافه کنید.'],
      ['Top with remaining onion, chopped walnuts and dried mint. Serve with bread.', 'با باقی پیاز داغ، گردو و نعناع خشک تزئین و با نان سرو کنید.'],
    ],
    portion: ['1 small plate (≈¾ cup) + ⅓ flatbread', '۱ بشقاب کوچک (≈۳/۴ لیوان) + یک‌سوم نان'],
    eq: ['oven', 'stove'], tags: ['traditional', 'vegetarian'], cooked: 1000,
  }),
  r({
    id: 'kotlet', en: 'Kotlet (Persian beef & potato patties)', fa: 'کتلت',
    den: 'Pan-fried beef and potato patties made with extra-lean beef and less oil.', dfa: 'کتلت گوشت و سیب‌زمینی با گوشت کم‌چرب و روغن کمتر.',
    cuisine: 'iranian', meal: ['lunch', 'dinner', 'snack'], servings: 4, prep: 25, cook: 25, diff: 'easy', emoji: '🥔',
    ing: [['ground_beef', 400], ['potato', 300], ['egg', 50], ['onion', 150], ['canola_oil', 20], ['turmeric', 2], ['tomato', 250], ['pita_ww', 120]],
    steps: [
      ['Boil potatoes until tender, cool and grate. Grate onion and squeeze out the juice.', 'سیب‌زمینی را بپزید، خنک و رنده کنید. پیاز را رنده و آب آن را بگیرید.'],
      ['Knead beef, potato, onion, egg, turmeric, salt and pepper. Shape into 12 oval patties.', 'گوشت، سیب‌زمینی، پیاز، تخم‌مرغ، زردچوبه، نمک و فلفل را ورز دهید. ۱۲ کتلت بیضی شکل دهید.'],
      ['Pan-fry in a non-stick pan with the oil, 4 minutes per side (or air-fry 12 minutes at 200 °C).', 'در تابه نچسب با روغن هر طرف ۴ دقیقه سرخ کنید (یا ۱۲ دقیقه هواپز ۲۰۰ درجه).'],
      ['Serve with sliced tomatoes, pickles and bread.', 'با گوجه، خیارشور و نان سرو کنید.'],
    ],
    portion: ['3 patties + ½ pita + tomato', '۳ عدد کتلت + نصف نان + گوجه'],
    eq: ['stove'], tags: ['traditional', 'high_protein', 'meal_prep'], cooked: 1150,
  }),
  r({
    id: 'adasi', en: 'Adasi (Persian lentil stew) with bread', fa: 'عدسی با نان',
    den: 'Warming breakfast lentil stew with onion and turmeric.', dfa: 'عدسی گرم صبحانه با پیاز و زردچوبه.',
    cuisine: 'iranian', meal: ['breakfast', 'lunch'], servings: 4, prep: 5, cook: 40, diff: 'easy', emoji: '🥣',
    ing: [['lentils', 200], ['onion', 150], ['olive_oil', 10], ['turmeric', 2], ['pita_ww', 120]],
    steps: [
      ['Rinse lentils and simmer in 4 cups water for 30–35 minutes until very soft.', 'عدس را بشویید و در ۴ لیوان آب ۳۰ تا ۳۵ دقیقه بپزید تا خیلی نرم شود.'],
      ['Fry diced onion with turmeric in the oil until golden; stir half into the lentils.', 'پیاز را با زردچوبه در روغن طلایی کنید؛ نصف آن را به عدس اضافه کنید.'],
      ['Season with salt, cumin and angelica (golpar) if available; top with the rest of the onion and serve with bread.', 'با نمک، زیره و گلپر (در صورت وجود) مزه‌دار کنید؛ با باقی پیاز داغ و نان سرو کنید.'],
    ],
    portion: ['1 bowl (≈1 ladle) + ½ pita', '۱ کاسه (≈۱ ملاقه) + نصف نان'],
    eq: ['stove'], tags: ['traditional', 'vegan', 'vegetarian', 'meal_prep'], cooked: 1100,
  }),
  r({
    id: 'omelette_goje', en: 'Omelette-e Gojeh (Persian tomato eggs)', fa: 'املت گوجه‌فرنگی',
    den: 'Classic Iranian tomato and egg breakfast with bread.', dfa: 'املت گوجه کلاسیک ایرانی با نان.',
    cuisine: 'iranian', meal: ['breakfast', 'lunch'], servings: 2, prep: 5, cook: 15, diff: 'easy', emoji: '🍳',
    ing: [['egg', 200], ['tomato', 375], ['onion', 75], ['olive_oil', 9], ['turmeric', 1], ['flatbread', 90]],
    steps: [
      ['Sauté diced onion in the oil for 4 minutes; add turmeric and diced or grated tomatoes and cook 8 minutes until saucy.', 'پیاز خردشده را ۴ دقیقه در روغن تفت دهید؛ زردچوبه و گوجه را اضافه و ۸ دقیقه بپزید تا سس شود.'],
      ['Crack in the eggs, season, and stir gently until just set.', 'تخم‌مرغ‌ها را بشکنید، نمک بزنید و آرام هم بزنید تا ببندد.'],
      ['Serve with bread and fresh herbs.', 'با نان و سبزی تازه سرو کنید.'],
    ],
    portion: ['½ pan + 1 slice of bread', 'نصف تابه + ۱ تکه نان'],
    eq: ['stove'], tags: ['traditional', 'vegetarian', 'quick'], cooked: 650,
  }),
  r({
    id: 'nan_panir_sabzi', en: 'Nan-o Panir-o Sabzi (bread, cheese & herbs)', fa: 'نان و پنیر و سبزی',
    den: 'Traditional Iranian breakfast plate with feta, walnuts, fresh herbs and vegetables.', dfa: 'صبحانه سنتی ایرانی با پنیر، گردو، سبزی تازه و صیفی‌جات.',
    cuisine: 'iranian', meal: ['breakfast', 'snack'], servings: 2, prep: 5, cook: 0, diff: 'easy', emoji: '🧀',
    ing: [['flatbread', 90], ['feta', 60], ['herbs', 60], ['walnuts', 20], ['cucumber', 100], ['tomato', 125]],
    steps: [
      ['Arrange feta, walnuts, washed herbs (basil, mint, tarragon or parsley) and sliced cucumber and tomato on a plate.', 'پنیر، گردو، سبزی شسته‌شده (ریحان، نعناع، ترخون یا جعفری) و خیار و گوجه ورقه‌ای را در بشقاب بچینید.'],
      ['Warm the bread and make small wraps (loghmeh). Pair with unsweetened tea.', 'نان را گرم کنید و لقمه بگیرید. با چای بدون قند میل کنید.'],
    ],
    portion: ['1 slice of bread + 30 g cheese + herbs', '۱ تکه نان + ۳۰ گرم پنیر + سبزی'],
    tags: ['traditional', 'vegetarian', 'quick'], cooked: 455,
  }),
  r({
    id: 'shirazi_salad', en: 'Salad Shirazi', fa: 'سالاد شیرازی',
    den: 'Fresh cucumber, tomato and onion salad with lemon and dried mint.', dfa: 'سالاد تازه خیار، گوجه و پیاز با آب لیمو و نعناع خشک.',
    cuisine: 'iranian', meal: ['lunch', 'dinner', 'snack'], servings: 4, prep: 10, cook: 0, diff: 'easy', emoji: '🥗',
    ing: [['cucumber', 300], ['tomato', 250], ['onion', 75], ['lemon_juice', 45], ['olive_oil', 9]],
    steps: [
      ['Dice cucumber, tomato and onion finely (about 5 mm).', 'خیار، گوجه و پیاز را ریز (حدود ۵ میلی‌متر) خرد کنید.'],
      ['Toss with lemon juice (or verjuice), olive oil, dried mint, salt and pepper. Serve cold.', 'با آب لیمو (یا آبغوره)، روغن زیتون، نعناع خشک، نمک و فلفل مخلوط کنید. سرد سرو کنید.'],
    ],
    portion: ['1 small bowl (≈1 cup)', '۱ کاسه کوچک (≈۱ لیوان)'],
    tags: ['traditional', 'vegan', 'vegetarian', 'low_calorie', 'quick'], cooked: 680,
  }),
  r({
    id: 'mast_o_khiar', en: 'Mast-o Khiar (yogurt & cucumber)', fa: 'ماست و خیار',
    den: 'High-protein Greek yogurt with cucumber, mint, walnuts and raisins.', dfa: 'ماست یونانی پرپروتئین با خیار، نعناع، گردو و کشمش.',
    cuisine: 'iranian', meal: ['snack', 'lunch'], servings: 4, prep: 10, cook: 0, diff: 'easy', emoji: '🥒',
    ing: [['greek_yogurt', 450], ['cucumber', 200], ['walnuts', 15], ['raisins', 18], ['dill', 5]],
    steps: [
      ['Grate or finely dice the cucumber and squeeze out excess water.', 'خیار را رنده یا ریز خرد کنید و آب اضافه را بگیرید.'],
      ['Mix with yogurt, dill, dried mint and a pinch of salt; top with walnuts and raisins.', 'با ماست، شوید، نعناع خشک و کمی نمک مخلوط کنید؛ با گردو و کشمش تزئین کنید.'],
    ],
    portion: ['1 small bowl (piale) ≈ 170 g', '۱ پیاله ≈ ۱۷۰ گرم'],
    tags: ['traditional', 'vegetarian', 'high_protein', 'quick'], cooked: 690,
  }),

  // ════════════ MEDITERRANEAN
  r({
    id: 'med_chicken_bowl', en: 'Greek chicken souvlaki bowl', fa: 'کاسه مرغ سوولاکی یونانی',
    den: 'Lemon-garlic chicken with quinoa, cucumber, tomato, feta and tzatziki.', dfa: 'مرغ لیمویی با سیر، کینوا، خیار، گوجه، فتا و تزاتزیکی.',
    cuisine: 'mediterranean', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 20, diff: 'easy', emoji: '🥙',
    ing: [['chicken_breast', 500], ['quinoa', 180], ['cucumber', 200], ['tomato', 250], ['onion', 75], ['feta', 60], ['greek_yogurt', 150], ['lemon_juice', 30], ['olive_oil', 14], ['garlic', 8]],
    steps: [
      ['Marinate chicken cubes in lemon juice, half the garlic, olive oil, oregano, salt and pepper for 20+ minutes.', 'مرغ را با آب لیمو، نصف سیر، روغن زیتون، پونه کوهی، نمک و فلفل حداقل ۲۰ دقیقه مرینیت کنید.'],
      ['Rinse quinoa and simmer in 2× water for 15 minutes; fluff.', 'کینوا را بشویید و با ۲ برابر آب ۱۵ دقیقه بپزید.'],
      ['Grill or pan-sear the chicken 10–12 minutes.', 'مرغ را ۱۰ تا ۱۲ دقیقه گریل یا در تابه سرخ کنید.'],
      ['Make tzatziki: yogurt, a little grated cucumber, remaining garlic and dill. Assemble bowls.', 'تزاتزیکی: ماست، کمی خیار رنده‌شده، باقی سیر و شوید. کاسه‌ها را بچینید.'],
    ],
    portion: ['1 bowl', '۱ کاسه'],
    eq: ['stove'], tags: ['high_protein', 'meal_prep'], cooked: 1600,
  }),
  r({
    id: 'med_chickpea_salad', en: 'Mediterranean chickpea salad', fa: 'سالاد نخود مدیترانه‌ای',
    den: 'Chickpeas, crunchy vegetables, herbs and feta with lemon dressing.', dfa: 'نخود، سبزیجات ترد، سبزی تازه و فتا با سس لیمو.',
    cuisine: 'mediterranean', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 0, diff: 'easy', emoji: '🥗',
    ing: [['chickpeas', 480], ['cucumber', 200], ['tomato', 250], ['bell_pepper', 120], ['onion', 75], ['feta', 60], ['olive_oil', 18], ['lemon_juice', 30], ['herbs', 30]],
    steps: [
      ['Rinse and drain chickpeas.', 'نخود را بشویید و آبکش کنید.'],
      ['Dice vegetables and chop herbs.', 'سبزیجات را خرد و سبزی را ریز کنید.'],
      ['Toss everything with olive oil, lemon juice, salt and pepper; top with crumbled feta.', 'همه را با روغن زیتون، آب لیمو، نمک و فلفل مخلوط و فتا را روی آن بریزید.'],
    ],
    portion: ['1½ cups', '۱٫۵ لیوان'],
    tags: ['vegetarian', 'quick', 'meal_prep'], cooked: 1260,
  }),
  r({
    id: 'med_salmon_veg', en: 'Lemon-herb salmon with roasted vegetables', fa: 'سالمون لیمویی با سبزیجات تنوری',
    den: 'Sheet-pan salmon with potatoes, zucchini and peppers.', dfa: 'سالمون در سینی فر با سیب‌زمینی، کدو و فلفل.',
    cuisine: 'mediterranean', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 35, diff: 'easy', emoji: '🐠',
    ing: [['salmon', 600], ['potato', 500], ['zucchini', 400], ['bell_pepper', 240], ['onion', 150], ['olive_oil', 18], ['lemon_juice', 30], ['garlic', 8]],
    steps: [
      ['Heat oven to 220 °C (425 °F). Cube potatoes and roast with half the oil for 15 minutes.', 'فر را روی ۲۲۰ درجه گرم کنید. سیب‌زمینی مکعبی را با نصف روغن ۱۵ دقیقه بپزید.'],
      ['Add chopped zucchini, peppers and onion; roast 10 minutes.', 'کدو، فلفل و پیاز خردشده را اضافه و ۱۰ دقیقه بپزید.'],
      ['Place salmon on the tray, brush with remaining oil, garlic, lemon and herbs; roast 12–14 minutes until it flakes.', 'سالمون را در سینی بگذارید، با باقی روغن، سیر، لیمو و سبزی بپوشانید؛ ۱۲ تا ۱۴ دقیقه بپزید.'],
    ],
    portion: ['1 fillet (≈150 g raw) + 1½ cups vegetables', '۱ تکه (≈۱۵۰ گرم خام) + ۱٫۵ لیوان سبزیجات'],
    eq: ['oven'], tags: ['high_protein'], cooked: 1650,
  }),

  // ════════════ ITALIAN
  r({
    id: 'it_bolognese', en: 'Whole wheat spaghetti bolognese', fa: 'اسپاگتی بولونیز سبوس‌دار',
    den: 'Lean beef and vegetable ragù with whole wheat pasta.', dfa: 'سس گوشت کم‌چرب و سبزیجات با ماکارونی سبوس‌دار.',
    cuisine: 'italian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 40, diff: 'easy', emoji: '🍝',
    ing: [['ww_pasta', 340], ['ground_beef', 450], ['passata', 700], ['onion', 150], ['carrot', 120], ['garlic', 12], ['olive_oil', 14], ['parmesan', 20], ['mushroom', 140]],
    steps: [
      ['Sauté finely diced onion, carrot and mushrooms in the oil for 8 minutes; add garlic.', 'پیاز، هویج و قارچ ریز را ۸ دقیقه در روغن تفت دهید؛ سیر را اضافه کنید.'],
      ['Brown the beef, add passata, oregano, salt and pepper; simmer 25 minutes.', 'گوشت را سرخ کنید، پاساتا، پونه، نمک و فلفل را اضافه و ۲۵ دقیقه بپزید.'],
      ['Cook pasta al dente, toss with sauce and top with parmesan.', 'ماکارونی را آل‌دنته بپزید، با سس مخلوط و پارمزان بریزید.'],
    ],
    portion: ['1 plate ≈ 2 cups', '۱ بشقاب ≈ ۲ لیوان'],
    eq: ['stove'], tags: ['high_protein', 'meal_prep'], cooked: 1900,
  }),
  r({
    id: 'it_minestrone', en: 'Minestrone soup', fa: 'سوپ مینسترونه',
    den: 'Vegetable, bean and pasta soup – fibre-rich and filling.', dfa: 'سوپ سبزیجات، لوبیا و ماکارونی – پرفیبر و سیرکننده.',
    cuisine: 'italian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 35, diff: 'easy', emoji: '🍜',
    ing: [['kidney_beans', 260], ['ww_pasta', 100], ['carrot', 120], ['zucchini', 200], ['onion', 150], ['canned_tomatoes', 400], ['spinach', 60], ['broth', 1200], ['olive_oil', 14], ['parmesan', 20]],
    steps: [
      ['Sauté onion and carrot in the oil 6 minutes.', 'پیاز و هویج را ۶ دقیقه در روغن تفت دهید.'],
      ['Add broth, tomatoes, beans and zucchini; simmer 15 minutes.', 'آب سبزیجات، گوجه، لوبیا و کدو را اضافه و ۱۵ دقیقه بپزید.'],
      ['Add pasta and cook 10 minutes; stir in spinach. Serve with parmesan.', 'ماکارونی را اضافه و ۱۰ دقیقه بپزید؛ اسفناج را اضافه کنید. با پارمزان سرو کنید.'],
    ],
    portion: ['1 large bowl ≈ 2 ladles', '۱ کاسه بزرگ ≈ ۲ ملاقه'],
    eq: ['stove'], tags: ['vegetarian', 'low_calorie', 'meal_prep'], cooked: 2300,
  }),
  r({
    id: 'it_caprese_chicken', en: 'Caprese chicken with green salad', fa: 'مرغ کاپرزه با سالاد سبز',
    den: 'Baked chicken topped with tomato and mozzarella, served with spinach and romaine.', dfa: 'مرغ تنوری با گوجه و موتزارلا، همراه اسفناج و کاهو.',
    cuisine: 'italian', meal: ['lunch', 'dinner'], servings: 4, prep: 10, cook: 25, diff: 'easy', emoji: '🍅',
    ing: [['chicken_breast', 600], ['mozzarella', 120], ['tomato', 250], ['olive_oil', 14], ['garlic', 8], ['spinach', 120], ['lettuce', 200]],
    steps: [
      ['Butterfly chicken breasts; season with garlic, salt, pepper, basil and half the oil.', 'سینه مرغ را باز کنید؛ با سیر، نمک، فلفل، ریحان و نصف روغن مزه‌دار کنید.'],
      ['Bake at 210 °C (410 °F) for 15 minutes, top with tomato slices and mozzarella, bake 8 more minutes.', 'در فر ۲۱۰ درجه ۱۵ دقیقه بپزید، گوجه و موتزارلا را روی آن بگذارید و ۸ دقیقه دیگر بپزید.'],
      ['Toss greens with the remaining oil and balsamic vinegar.', 'سبزی‌ها را با باقی روغن و سرکه بالزامیک مخلوط کنید.'],
    ],
    portion: ['1 chicken breast (≈150 g raw) + 2 cups salad', '۱ سینه مرغ (≈۱۵۰ گرم خام) + ۲ لیوان سالاد'],
    eq: ['oven'], tags: ['high_protein', 'low_calorie'], cooked: 1100,
  }),

  // ════════════ ASIAN
  r({
    id: 'as_chicken_stirfry', en: 'Chicken & broccoli stir-fry with brown rice', fa: 'مرغ و بروکلی تفت‌داده با برنج قهوه‌ای',
    den: 'Quick garlic-ginger stir-fry with crisp vegetables.', dfa: 'استیرفرای سریع با سیر و زنجبیل و سبزیجات ترد.',
    cuisine: 'asian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 15, diff: 'easy', emoji: '🥦',
    ing: [['chicken_breast', 500], ['broccoli', 300], ['bell_pepper', 240], ['carrot', 120], ['garlic', 12], ['ginger', 10], ['soy_sauce', 48], ['canola_oil', 14], ['brown_rice_cooked', 600], ['honey', 14]],
    steps: [
      ['Slice chicken thinly. Mix soy sauce, honey, grated ginger, garlic and 2 tbsp water.', 'مرغ را نازک ببرید. سس سویا، عسل، زنجبیل، سیر و ۲ قاشق آب را مخلوط کنید.'],
      ['Stir-fry chicken in half the oil over high heat 5 minutes; remove.', 'مرغ را در نصف روغن روی حرارت زیاد ۵ دقیقه تفت دهید و بردارید.'],
      ['Stir-fry vegetables 4 minutes in the remaining oil, return chicken, add sauce and toss 1 minute. Serve over rice.', 'سبزیجات را ۴ دقیقه در باقی روغن تفت دهید، مرغ و سس را اضافه و ۱ دقیقه هم بزنید. با برنج سرو کنید.'],
    ],
    portion: ['1½ cups stir-fry + ¾ cup rice', '۱٫۵ لیوان + ۳/۴ لیوان برنج'],
    eq: ['stove'], tags: ['high_protein', 'quick', 'meal_prep'], cooked: 1800,
  }),
  r({
    id: 'as_teriyaki_salmon', en: 'Teriyaki salmon rice bowl', fa: 'کاسه برنج و سالمون تریاکی',
    den: 'Glazed salmon with rice, edamame and cucumber.', dfa: 'سالمون لعاب‌دار با برنج، ادامامه و خیار.',
    cuisine: 'asian', meal: ['lunch', 'dinner'], servings: 4, prep: 10, cook: 15, diff: 'easy', emoji: '🍣',
    ing: [['salmon', 480], ['rice_cooked', 600], ['edamame', 200], ['cucumber', 200], ['soy_sauce', 32], ['honey', 14], ['ginger', 6], ['green_onion', 30]],
    steps: [
      ['Mix soy sauce, honey and grated ginger.', 'سس سویا، عسل و زنجبیل رنده‌شده را مخلوط کنید.'],
      ['Sear salmon 3 minutes per side, add sauce and let it glaze for 1 minute (or bake 12 minutes at 200 °C).', 'سالمون را هر طرف ۳ دقیقه سرخ کنید، سس را اضافه و ۱ دقیقه لعاب دهید (یا ۱۲ دقیقه فر ۲۰۰ درجه).'],
      ['Cook edamame 4 minutes. Build bowls with rice, salmon, edamame, sliced cucumber and green onion.', 'ادامامه را ۴ دقیقه بپزید. کاسه را با برنج، سالمون، ادامامه، خیار و پیازچه بچینید.'],
    ],
    portion: ['1 bowl', '۱ کاسه'],
    eq: ['stove'], tags: ['high_protein', 'quick'], cooked: 1500,
  }),
  r({
    id: 'as_tofu_stirfry', en: 'Crispy tofu & vegetable stir-fry', fa: 'توفوی ترد با سبزیجات',
    den: 'Plant-based stir-fry with calcium-set tofu, mushrooms and broccoli.', dfa: 'استیرفرای گیاهی با توفو، قارچ و بروکلی.',
    cuisine: 'asian', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 20, diff: 'easy', emoji: '🥢',
    ing: [['tofu', 450], ['broccoli', 200], ['mushroom', 140], ['bell_pepper', 120], ['soy_sauce', 32], ['garlic', 8], ['ginger', 6], ['canola_oil', 14], ['brown_rice_cooked', 600]],
    steps: [
      ['Press tofu 10 minutes, cube, and pan-fry in half the oil until golden on all sides (or air-fry 15 minutes).', 'توفو را ۱۰ دقیقه پرس کنید، مکعبی ببرید و در نصف روغن طلایی کنید (یا ۱۵ دقیقه هواپز).'],
      ['Stir-fry vegetables with garlic and ginger 5 minutes.', 'سبزیجات را با سیر و زنجبیل ۵ دقیقه تفت دهید.'],
      ['Add tofu and soy sauce; toss and serve over brown rice.', 'توفو و سس سویا را اضافه کنید و با برنج قهوه‌ای سرو کنید.'],
    ],
    portion: ['1½ cups + ¾ cup rice', '۱٫۵ لیوان + ۳/۴ لیوان برنج'],
    eq: ['stove'], tags: ['vegan', 'vegetarian', 'high_protein'], cooked: 1500,
  }),
  r({
    id: 'as_shrimp_rice', en: 'Shrimp & egg fried brown rice', fa: 'برنج سرخ‌شده با میگو و تخم‌مرغ',
    den: 'Leftover-rice friendly fried rice with shrimp, peas and carrots.', dfa: 'برنج سرخ‌شده با میگو، نخودفرنگی و هویج – مناسب برنج باقی‌مانده.',
    cuisine: 'asian', meal: ['lunch', 'dinner'], servings: 4, prep: 10, cook: 15, diff: 'easy', emoji: '🍤',
    ing: [['shrimp', 400], ['brown_rice_cooked', 600], ['egg', 100], ['peas', 145], ['carrot', 60], ['green_onion', 30], ['soy_sauce', 32], ['canola_oil', 14], ['garlic', 8]],
    steps: [
      ['Scramble eggs in 1 tsp oil; remove. Cook shrimp 3 minutes; remove.', 'تخم‌مرغ را با ۱ قاشق چای‌خوری روغن هم بزنید و بردارید. میگو را ۳ دقیقه بپزید و بردارید.'],
      ['Stir-fry garlic, carrot and peas 3 minutes, add cold rice and fry 4 minutes.', 'سیر، هویج و نخودفرنگی را ۳ دقیقه تفت دهید، برنج سرد را اضافه و ۴ دقیقه سرخ کنید.'],
      ['Return eggs and shrimp, add soy sauce and green onions.', 'تخم‌مرغ و میگو را برگردانید، سس سویا و پیازچه را اضافه کنید.'],
    ],
    portion: ['1½ cups', '۱٫۵ لیوان'],
    eq: ['stove'], tags: ['high_protein', 'quick'], cooked: 1350,
  }),

  // ════════════ AMERICAN
  r({
    id: 'am_turkey_chili', en: 'Turkey & bean chili', fa: 'چیلی بوقلمون و لوبیا',
    den: 'High-protein, high-fibre chili – freezes well for meal prep.', dfa: 'چیلی پرپروتئین و پرفیبر – برای آماده‌سازی هفتگی فریز شود.',
    cuisine: 'american', meal: ['lunch', 'dinner'], servings: 6, prep: 15, cook: 40, diff: 'easy', emoji: '🌶️',
    ing: [['ground_turkey', 500], ['kidney_beans', 350], ['black_beans', 350], ['canned_tomatoes', 800], ['onion', 150], ['bell_pepper', 120], ['garlic', 12], ['canola_oil', 10], ['corn', 145]],
    steps: [
      ['Sauté onion, pepper and garlic in the oil 5 minutes; brown the turkey.', 'پیاز، فلفل و سیر را ۵ دقیقه در روغن تفت دهید؛ بوقلمون را سرخ کنید.'],
      ['Add chili powder, cumin, tomatoes, beans and corn. Simmer 30 minutes.', 'پودر چیلی، زیره، گوجه، لوبیاها و ذرت را اضافه و ۳۰ دقیقه بپزید.'],
      ['Serve topped with Greek yogurt instead of sour cream if desired.', 'در صورت تمایل به‌جای خامه ترش، ماست یونانی روی آن بریزید.'],
    ],
    portion: ['1½ cups ≈ 1½ ladles', '۱٫۵ لیوان ≈ ۱٫۵ ملاقه'],
    eq: ['stove'], tags: ['high_protein', 'meal_prep'], cooked: 2400,
  }),
  r({
    id: 'am_chicken_salad', en: 'Grilled chicken & avocado salad', fa: 'سالاد مرغ گریل و آووکادو',
    den: 'Big green salad with grilled chicken and avocado.', dfa: 'سالاد سبز بزرگ با مرغ گریل و آووکادو.',
    cuisine: 'american', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 12, diff: 'easy', emoji: '🥑',
    ing: [['chicken_breast', 500], ['lettuce', 400], ['tomato', 250], ['cucumber', 200], ['avocado', 150], ['olive_oil', 18], ['lemon_juice', 30]],
    steps: [
      ['Season and grill or pan-sear chicken 5–6 minutes per side; rest and slice.', 'مرغ را مزه‌دار و هر طرف ۵ تا ۶ دقیقه گریل کنید؛ استراحت دهید و برش بزنید.'],
      ['Chop vegetables and avocado.', 'سبزیجات و آووکادو را خرد کنید.'],
      ['Toss with olive oil, lemon, salt and pepper; top with chicken.', 'با روغن زیتون، لیمو، نمک و فلفل مخلوط و مرغ را رویش بگذارید.'],
    ],
    portion: ['1 large bowl', '۱ کاسه بزرگ'],
    eq: ['stove'], tags: ['high_protein', 'low_calorie', 'quick'], cooked: 1500,
  }),
  r({
    id: 'am_overnight_oats', en: 'Berry overnight oats', fa: 'جو دوسر شبانه با توت',
    den: 'Make-ahead oats with milk, Greek yogurt, chia and berries.', dfa: 'جو دوسر آماده با شیر، ماست یونانی، چیا و توت.',
    cuisine: 'american', meal: ['breakfast', 'snack'], servings: 4, prep: 10, cook: 0, diff: 'easy', emoji: '🫐',
    ing: [['oats', 160], ['milk', 516], ['greek_yogurt', 300], ['chia', 24], ['berries', 280], ['honey', 14]],
    steps: [
      ['Mix oats, milk, yogurt, chia and honey; divide into 4 jars.', 'جو، شیر، ماست، چیا و عسل را مخلوط و در ۴ شیشه تقسیم کنید.'],
      ['Top with frozen berries and refrigerate overnight (keeps 4 days).', 'توت منجمد را روی آن بریزید و یک شب در یخچال بگذارید (تا ۴ روز می‌ماند).'],
    ],
    portion: ['1 jar', '۱ شیشه'],
    tags: ['vegetarian', 'meal_prep', 'quick'], cooked: 1290,
  }),
  r({
    id: 'am_protein_pancakes', en: 'Banana oat protein pancakes', fa: 'پنکیک پروتئینی موز و جو',
    den: 'Blender pancakes with oats, egg whites and whey.', dfa: 'پنکیک مخلوط‌کنی با جو، سفیده و پروتئین وی.',
    cuisine: 'american', meal: ['breakfast'], servings: 2, prep: 5, cook: 10, diff: 'easy', emoji: '🥞',
    ing: [['oats', 80], ['banana', 118], ['egg', 100], ['egg_whites', 125], ['whey_concentrate', 31], ['berries', 140], ['canola_oil', 5]],
    steps: [
      ['Blend oats, banana, eggs, egg whites, whey and ½ tsp baking powder until smooth.', 'جو، موز، تخم‌مرغ، سفیده، وی و نصف قاشق بکینگ پودر را در مخلوط‌کن صاف کنید.'],
      ['Cook ¼-cup portions in a lightly oiled non-stick pan 2 minutes per side.', 'هر بار یک‌چهارم لیوان را در تابه نچسب کمی چرب، هر طرف ۲ دقیقه بپزید.'],
      ['Serve with warmed berries.', 'با توت گرم‌شده سرو کنید.'],
    ],
    portion: ['4 small pancakes + ½ cup berries', '۴ پنکیک کوچک + نصف لیوان توت'],
    eq: ['blender', 'stove'], tags: ['vegetarian', 'high_protein', 'quick'], cooked: 560,
  }),
  r({
    id: 'am_egg_toast', en: 'Spinach egg scramble on whole-grain toast', fa: 'تخم‌مرغ و اسفناج روی نان تست سبوس‌دار',
    den: 'Eggs plus egg whites for a high-protein, quick breakfast.', dfa: 'تخم‌مرغ و سفیده برای صبحانه سریع و پرپروتئین.',
    cuisine: 'american', meal: ['breakfast'], servings: 2, prep: 5, cook: 8, diff: 'easy', emoji: '🍞',
    ing: [['egg', 200], ['egg_whites', 125], ['spinach', 60], ['ww_bread', 140], ['tomato', 125], ['olive_oil', 9]],
    steps: [
      ['Wilt spinach in the oil 1 minute.', 'اسفناج را ۱ دقیقه در روغن تفت دهید.'],
      ['Add whisked eggs and egg whites; stir gently until just set. Season.', 'تخم‌مرغ و سفیده زده‌شده را اضافه و آرام هم بزنید تا ببندد. نمک بزنید.'],
      ['Serve on toast with sliced tomato.', 'روی نان تست با گوجه سرو کنید.'],
    ],
    portion: ['2 slices of toast + ½ of the eggs', '۲ تکه نان + نصف تخم‌مرغ‌ها'],
    eq: ['stove'], tags: ['vegetarian', 'high_protein', 'quick'], cooked: 640,
  }),

  // ════════════ MEXICAN
  r({
    id: 'mx_burrito_bowl', en: 'Chicken burrito bowl', fa: 'کاسه بوریتو مرغ',
    den: 'Chili-lime chicken with brown rice, black beans, corn, salsa and avocado.', dfa: 'مرغ لیمویی-چیلی با برنج قهوه‌ای، لوبیا سیاه، ذرت، سالسا و آووکادو.',
    cuisine: 'mexican', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 15, diff: 'easy', emoji: '🌯',
    ing: [['chicken_breast', 500], ['brown_rice_cooked', 600], ['black_beans', 260], ['corn', 145], ['salsa', 160], ['lettuce', 100], ['avocado', 150], ['lime_juice', 30], ['canola_oil', 10]],
    steps: [
      ['Season chicken with chili powder, cumin, lime, salt; cook in the oil 6 minutes per side and slice.', 'مرغ را با پودر چیلی، زیره، لیمو و نمک مزه‌دار و هر طرف ۶ دقیقه در روغن بپزید و برش بزنید.'],
      ['Warm beans and corn.', 'لوبیا و ذرت را گرم کنید.'],
      ['Build bowls: rice, beans, corn, lettuce, chicken, salsa and sliced avocado.', 'کاسه‌ها را بچینید: برنج، لوبیا، ذرت، کاهو، مرغ، سالسا و آووکادو.'],
    ],
    portion: ['1 bowl', '۱ کاسه'],
    eq: ['stove'], tags: ['high_protein', 'meal_prep'], cooked: 1950,
  }),
  r({
    id: 'mx_bean_tacos', en: 'Black bean & slaw tacos', fa: 'تاکوی لوبیا سیاه و کلم',
    den: 'Vegetarian tacos with spiced black beans, crunchy cabbage and yogurt-lime sauce.', dfa: 'تاکوی گیاهی با لوبیا سیاه، کلم ترد و سس ماست و لیمو.',
    cuisine: 'mexican', meal: ['lunch', 'dinner'], servings: 4, prep: 15, cook: 10, diff: 'easy', emoji: '🌮',
    ing: [['black_beans', 430], ['tortilla_ww', 496], ['cabbage', 180], ['avocado', 150], ['salsa', 128], ['greek_yogurt', 100], ['lime_juice', 15], ['onion', 75]],
    steps: [
      ['Warm beans with diced onion, cumin and chili; mash lightly.', 'لوبیا را با پیاز خردشده، زیره و چیلی گرم و کمی له کنید.'],
      ['Mix shredded cabbage with lime juice and salt. Mix yogurt with a squeeze of lime.', 'کلم خردشده را با آب لیمو و نمک مخلوط کنید. ماست را با کمی لیمو مخلوط کنید.'],
      ['Warm tortillas and fill with beans, slaw, avocado, salsa and yogurt sauce.', 'تورتیلا را گرم و با لوبیا، کلم، آووکادو، سالسا و سس ماست پر کنید.'],
    ],
    portion: ['2 tacos', '۲ عدد تاکو'],
    eq: ['stove'], tags: ['vegetarian', 'quick'], cooked: 1570,
  }),

  // ════════════ MIDDLE EASTERN
  r({
    id: 'me_shakshuka', en: 'Shakshuka with feta', fa: 'شکشوکا با فتا',
    den: 'Eggs poached in spiced tomato and pepper sauce, served with whole wheat pita.', dfa: 'تخم‌مرغ پخته در سس گوجه و فلفل ادویه‌دار، با نان پیتای سبوس‌دار.',
    cuisine: 'middle_eastern', meal: ['breakfast', 'lunch', 'dinner'], servings: 4, prep: 10, cook: 25, diff: 'easy', emoji: '🍳',
    ing: [['egg', 300], ['canned_tomatoes', 800], ['bell_pepper', 240], ['onion', 150], ['garlic', 8], ['olive_oil', 14], ['feta', 40], ['pita_ww', 180]],
    steps: [
      ['Sauté onion and peppers in the oil 8 minutes; add garlic, cumin and paprika.', 'پیاز و فلفل را ۸ دقیقه در روغن تفت دهید؛ سیر، زیره و پاپریکا را اضافه کنید.'],
      ['Add tomatoes and simmer 10 minutes until thick.', 'گوجه را اضافه و ۱۰ دقیقه بپزید تا غلیظ شود.'],
      ['Make 6 wells, crack in eggs, cover and cook 6–8 minutes. Top with feta and herbs; serve with pita.', '۶ گودی ایجاد کنید، تخم‌مرغ‌ها را بشکنید، درب را بگذارید و ۶ تا ۸ دقیقه بپزید. فتا و سبزی بریزید و با پیتا سرو کنید.'],
    ],
    portion: ['1½ eggs with sauce + ¾ pita', '۱٫۵ تخم‌مرغ با سس + ۳/۴ نان پیتا'],
    eq: ['stove'], tags: ['vegetarian'], cooked: 1600,
  }),
  r({
    id: 'me_shawarma_bowl', en: 'Chicken shawarma bowl with bulgur', fa: 'کاسه شاورما مرغ با بلغور',
    den: 'Spiced chicken thighs, bulgur, salad and tahini-yogurt sauce.', dfa: 'ران مرغ ادویه‌دار، بلغور، سالاد و سس ارده و ماست.',
    cuisine: 'middle_eastern', meal: ['lunch', 'dinner'], servings: 4, prep: 20, cook: 25, diff: 'easy', emoji: '🥙',
    ing: [['chicken_thigh', 600], ['bulgur', 180], ['lettuce', 150], ['tomato', 250], ['cucumber', 200], ['tahini', 30], ['greek_yogurt', 150], ['lemon_juice', 30], ['garlic', 8], ['olive_oil', 14], ['onion', 75]],
    steps: [
      ['Marinate chicken in olive oil, lemon, garlic, cumin, paprika, cinnamon and turmeric for 30+ minutes.', 'مرغ را با روغن زیتون، لیمو، سیر، زیره، پاپریکا، دارچین و زردچوبه حداقل ۳۰ دقیقه مرینیت کنید.'],
      ['Roast at 220 °C (425 °F) for 22–25 minutes; slice.', 'در فر ۲۲۰ درجه ۲۲ تا ۲۵ دقیقه بپزید و برش بزنید.'],
      ['Pour 1½ cups boiling water over bulgur, cover 15 minutes. Whisk tahini, yogurt and water into a sauce.', '۱٫۵ لیوان آب جوش روی بلغور بریزید و ۱۵ دقیقه بپوشانید. ارده، ماست و آب را هم بزنید تا سس شود.'],
      ['Build bowls with bulgur, salad, chicken and sauce.', 'کاسه را با بلغور، سالاد، مرغ و سس بچینید.'],
    ],
    portion: ['1 bowl', '۱ کاسه'],
    eq: ['oven'], tags: ['high_protein', 'meal_prep'], cooked: 1700,
  }),
  r({
    id: 'me_lentil_soup', en: 'Red lentil & lemon soup', fa: 'سوپ عدس قرمز و لیمو',
    den: 'Silky Middle Eastern lentil soup with cumin and lemon.', dfa: 'سوپ عدس خاورمیانه‌ای با زیره و لیمو.',
    cuisine: 'middle_eastern', meal: ['lunch', 'dinner'], servings: 5, prep: 10, cook: 30, diff: 'easy', emoji: '🍋',
    ing: [['lentils', 300], ['onion', 150], ['carrot', 120], ['garlic', 8], ['olive_oil', 14], ['broth', 1500], ['lemon_juice', 30]],
    steps: [
      ['Sauté onion, carrot and garlic in the oil 6 minutes; add cumin.', 'پیاز، هویج و سیر را ۶ دقیقه در روغن تفت دهید؛ زیره اضافه کنید.'],
      ['Add rinsed lentils and broth; simmer 20–25 minutes.', 'عدس شسته و آب سبزیجات را اضافه و ۲۰ تا ۲۵ دقیقه بپزید.'],
      ['Blend until smooth and finish with lemon juice.', 'با مخلوط‌کن صاف کنید و آب لیمو بریزید.'],
    ],
    portion: ['1 large bowl ≈ 1½ ladles', '۱ کاسه بزرگ ≈ ۱٫۵ ملاقه'],
    eq: ['stove', 'blender'], tags: ['vegan', 'vegetarian', 'meal_prep', 'low_calorie'], cooked: 2000,
  }),
  r({
    id: 'me_hummus_plate', en: 'Hummus & veggie snack plate', fa: 'بشقاب حمص و سبزیجات',
    den: 'Hummus with crunchy vegetables and whole wheat pita.', dfa: 'حمص با سبزیجات ترد و نان پیتای سبوس‌دار.',
    cuisine: 'middle_eastern', meal: ['snack'], servings: 4, prep: 10, cook: 0, diff: 'easy', emoji: '🥕',
    ing: [['hummus', 240], ['carrot', 240], ['cucumber', 200], ['bell_pepper', 120], ['pita_ww', 120]],
    steps: [
      ['Cut vegetables into sticks and pita into wedges.', 'سبزیجات را خلالی و پیتا را مثلثی ببرید.'],
      ['Serve with hummus.', 'با حمص سرو کنید.'],
    ],
    portion: ['¼ cup hummus + 1 cup vegetables + ½ pita', 'یک‌چهارم لیوان حمص + ۱ لیوان سبزیجات + نصف پیتا'],
    tags: ['vegan', 'vegetarian', 'quick'], cooked: 920,
  }),

  // ════════════ BREAKFASTS & SNACKS
  r({
    id: 'sn_yogurt_parfait', en: 'Greek yogurt berry parfait', fa: 'پارفه ماست یونانی و توت',
    den: 'High-protein yogurt with berries, almonds and chia.', dfa: 'ماست پرپروتئین با توت، بادام و چیا.',
    cuisine: 'american', meal: ['breakfast', 'snack'], servings: 1, prep: 3, cook: 0, diff: 'easy', emoji: '🍨',
    ing: [['greek_yogurt', 200], ['berries', 70], ['almonds', 10], ['honey', 7], ['chia', 6]],
    steps: [['Layer yogurt, berries, chopped almonds and chia; drizzle with honey.', 'ماست، توت، بادام خردشده و چیا را لایه‌لایه بریزید و عسل اضافه کنید.']],
    portion: ['1 bowl', '۱ کاسه'], tags: ['vegetarian', 'high_protein', 'quick'], cooked: 293,
  }),
  r({
    id: 'sn_protein_shake', en: 'Banana whey protein shake', fa: 'شیک پروتئین وی و موز',
    den: 'Quick post-workout shake with milk, banana and whey.', dfa: 'شیک سریع بعد از تمرین با شیر، موز و وی.',
    cuisine: 'american', meal: ['snack', 'breakfast'], servings: 1, prep: 3, cook: 0, diff: 'easy', emoji: '🥤',
    ing: [['whey_concentrate', 31], ['banana', 118], ['milk', 258]],
    steps: [['Blend milk, banana, whey and a few ice cubes for 30 seconds.', 'شیر، موز، وی و چند تکه یخ را ۳۰ ثانیه مخلوط کنید.']],
    portion: ['1 shake (≈400 ml)', '۱ لیوان (≈۴۰۰ میلی‌لیتر)'], eq: ['blender'], tags: ['vegetarian', 'high_protein', 'quick'], cooked: 407,
  }),
  r({
    id: 'sn_cottage_fruit', en: 'Cottage cheese with berries & walnuts', fa: 'پنیر کاتیج با توت و گردو',
    den: 'Slow-digesting protein snack.', dfa: 'میان‌وعده پروتئینی با هضم آهسته.',
    cuisine: 'american', meal: ['snack', 'breakfast'], servings: 1, prep: 2, cook: 0, diff: 'easy', emoji: '🍓',
    ing: [['cottage_cheese', 200], ['berries', 100], ['walnuts', 10]],
    steps: [['Top cottage cheese with berries and chopped walnuts.', 'روی پنیر کاتیج توت و گردوی خردشده بریزید.']],
    portion: ['1 bowl', '۱ کاسه'], tags: ['vegetarian', 'high_protein', 'quick'], cooked: 310,
  }),
  r({
    id: 'sn_apple_pb', en: 'Apple with peanut butter', fa: 'سیب با کره بادام‌زمینی',
    den: 'Simple fibre + healthy-fat snack.', dfa: 'میان‌وعده ساده با فیبر و چربی سالم.',
    cuisine: 'american', meal: ['snack'], servings: 1, prep: 2, cook: 0, diff: 'easy', emoji: '🍎',
    ing: [['apple', 182], ['peanut_butter', 16]],
    steps: [['Slice the apple and serve with 1 tbsp natural peanut butter.', 'سیب را برش بزنید و با ۱ قاشق کره بادام‌زمینی سرو کنید.']],
    portion: ['1 apple + 1 tbsp', '۱ سیب + ۱ قاشق غذاخوری'], tags: ['vegan', 'vegetarian', 'quick'], cooked: 198,
  }),
  r({
    id: 'sn_tuna_wrap', en: 'Tuna & yogurt wrap', fa: 'رپ تن ماهی و ماست',
    den: 'High-protein wrap with light tuna and Greek yogurt instead of mayo.', dfa: 'رپ پرپروتئین با تن ماهی و ماست یونانی به‌جای سس مایونز.',
    cuisine: 'american', meal: ['lunch', 'snack'], servings: 1, prep: 5, cook: 0, diff: 'easy', emoji: '🌯',
    ing: [['tuna_canned', 120], ['greek_yogurt', 50], ['tortilla_ww', 62], ['lettuce', 30], ['tomato', 60], ['cucumber', 50], ['lemon_juice', 5]],
    steps: [
      ['Mix drained tuna with yogurt, lemon juice, pepper and dill.', 'تن ماهی آبکش‌شده را با ماست، آب لیمو، فلفل و شوید مخلوط کنید.'],
      ['Fill the tortilla with lettuce, tomato, cucumber and tuna; roll up.', 'تورتیلا را با کاهو، گوجه، خیار و تن ماهی پر و رول کنید.'],
    ],
    portion: ['1 wrap', '۱ رپ'], tags: ['high_protein', 'quick'], cooked: 377,
  }),
  r({
    id: 'sn_ricecake_pb', en: 'Rice cakes with peanut butter & banana', fa: 'کیک برنجی با کره بادام‌زمینی و موز',
    den: 'Easy-to-digest carbs – a good pre-workout snack.', dfa: 'کربوهیدرات زودهضم – میان‌وعده مناسب قبل از تمرین.',
    cuisine: 'american', meal: ['snack'], servings: 1, prep: 2, cook: 0, diff: 'easy', emoji: '🍌',
    ing: [['rice_cakes', 18], ['peanut_butter', 16], ['banana', 59]],
    steps: [['Spread peanut butter on 2 rice cakes and top with banana slices.', 'روی ۲ کیک برنجی کره بادام‌زمینی بمالید و موز ورقه‌ای بگذارید.']],
    portion: ['2 rice cakes', '۲ عدد'], tags: ['vegan', 'vegetarian', 'quick'], cooked: 93,
  }),
  r({
    id: 'sn_dates_almonds', en: 'Dates & almonds', fa: 'خرما و بادام',
    den: 'Classic quick-energy pre-workout bite.', dfa: 'انرژی سریع قبل از تمرین.',
    cuisine: 'iranian', meal: ['snack'], servings: 1, prep: 1, cook: 0, diff: 'easy', emoji: '🌴',
    ing: [['dates', 48], ['almonds', 14]],
    steps: [['Pit 2 dates and enjoy with ~12 almonds.', '۲ خرما را با حدود ۱۲ عدد بادام میل کنید.']],
    portion: ['2 dates + 12 almonds', '۲ خرما + ۱۲ بادام'], tags: ['vegan', 'vegetarian', 'quick'], cooked: 62,
  }),
  r({
    id: 'sn_boiled_eggs', en: 'Hard-boiled eggs & cucumber', fa: 'تخم‌مرغ آب‌پز و خیار',
    den: 'Portable protein snack.', dfa: 'میان‌وعده پروتئینی قابل حمل.',
    cuisine: 'american', meal: ['snack', 'breakfast'], servings: 1, prep: 1, cook: 10, diff: 'easy', emoji: '🥚',
    ing: [['egg', 100], ['cucumber', 100]],
    steps: [['Boil eggs 9–10 minutes, cool in cold water and peel. Serve with cucumber, salt and pepper.', 'تخم‌مرغ را ۹ تا ۱۰ دقیقه بپزید، در آب سرد خنک و پوست بگیرید. با خیار، نمک و فلفل سرو کنید.']],
    portion: ['2 eggs + 1 cucumber', '۲ تخم‌مرغ + ۱ خیار'], eq: ['stove'], tags: ['vegetarian', 'high_protein', 'quick'], cooked: 200,
  }),
  r({
    id: 'sn_edamame', en: 'Steamed edamame', fa: 'ادامامه بخارپز',
    den: 'Plant protein snack with fibre.', dfa: 'میان‌وعده پروتئین گیاهی با فیبر.',
    cuisine: 'asian', meal: ['snack'], servings: 1, prep: 1, cook: 5, diff: 'easy', emoji: '🫛',
    ing: [['edamame', 150]],
    steps: [['Microwave or boil frozen shelled edamame 4–5 minutes; sprinkle with a little salt and chili flakes.', 'ادامامه منجمد را ۴ تا ۵ دقیقه در مایکروویو یا آب جوش بپزید؛ کمی نمک و پولک چیلی بزنید.']],
    portion: ['1 cup', '۱ لیوان'], eq: ['microwave'], tags: ['vegan', 'vegetarian', 'high_protein', 'quick'], cooked: 150,
  }),
  r({
    id: 'br_tofu_scramble', en: 'Turmeric tofu scramble on toast', fa: 'توفوی همزده با زردچوبه روی نان تست',
    den: 'Vegan high-protein breakfast.', dfa: 'صبحانه گیاهی پرپروتئین.',
    cuisine: 'american', meal: ['breakfast', 'lunch'], servings: 2, prep: 5, cook: 10, diff: 'easy', emoji: '🌱',
    ing: [['tofu', 300], ['spinach', 60], ['bell_pepper', 120], ['onion', 75], ['turmeric', 2], ['olive_oil', 9], ['ww_bread', 140]],
    steps: [
      ['Sauté onion and pepper in the oil 4 minutes.', 'پیاز و فلفل را ۴ دقیقه در روغن تفت دهید.'],
      ['Crumble in tofu with turmeric, salt and pepper; cook 4 minutes, then wilt in spinach.', 'توفو را خرد کنید و با زردچوبه، نمک و فلفل ۴ دقیقه بپزید و اسفناج را اضافه کنید.'],
      ['Serve on toast.', 'روی نان تست سرو کنید.'],
    ],
    portion: ['½ pan + 2 slices of toast', 'نصف تابه + ۲ تکه نان'], eq: ['stove'], tags: ['vegan', 'vegetarian', 'high_protein', 'quick'], cooked: 680,
  }),
  r({
    id: 'br_date_oatmeal', en: 'Oatmeal with dates & walnuts', fa: 'فرنی جو دوسر با خرما و گردو',
    den: 'Warm oats cooked in milk with cinnamon, dates and walnuts.', dfa: 'جو دوسر گرم پخته در شیر با دارچین، خرما و گردو.',
    cuisine: 'iranian', meal: ['breakfast'], servings: 1, prep: 2, cook: 6, diff: 'easy', emoji: '🥣',
    ing: [['oats', 50], ['milk', 258], ['dates', 24], ['walnuts', 10]],
    steps: [['Simmer oats in milk 5 minutes (or microwave 2½ minutes); top with chopped date, walnuts and cinnamon.', 'جو را ۵ دقیقه در شیر بپزید (یا ۲٫۵ دقیقه مایکروویو)؛ خرما و گردوی خردشده و دارچین بریزید.']],
    portion: ['1 bowl', '۱ کاسه'], eq: ['stove'], tags: ['vegetarian', 'quick'], cooked: 330,
  }),
  // ── Quick high-protein recipes (≤ 20 minutes) ──
  r({
    id: 'qk_eggwhite_omelette', en: 'Egg-white spinach omelette with feta', fa: 'املت سفیده تخم‌مرغ با اسفناج و پنیر فتا',
    den: 'Fluffy egg-white omelette with spinach, tomato and a little feta, served with toast.', dfa: 'املت پفکی سفیده با اسفناج، گوجه و کمی پنیر فتا، همراه نان تست.',
    cuisine: 'mediterranean', meal: ['breakfast', 'lunch'], servings: 1, prep: 3, cook: 6, diff: 'easy', emoji: '🍳',
    ing: [['egg_whites', 200], ['egg', 50], ['spinach', 60], ['tomato', 60], ['feta', 20], ['olive_oil', 3], ['ww_bread', 35]],
    steps: [
      ['Whisk the egg whites and the egg with a pinch of salt and pepper.', 'سفیده‌ها و تخم‌مرغ را با کمی نمک و فلفل هم بزنید.'],
      ['Wilt the spinach and diced tomato in the oil for 1 minute, pour in the eggs and cook on medium-low 3–4 minutes.', 'اسفناج و گوجه خردشده را ۱ دقیقه در روغن تفت دهید، تخم‌مرغ را بریزید و ۳ تا ۴ دقیقه روی حرارت ملایم بپزید.'],
      ['Crumble feta on top, fold and serve with toast.', 'فتا را رویش خرد کنید، املت را تا کنید و با نان تست سرو کنید.'],
    ],
    portion: ['1 omelette + 1 slice of toast', '۱ املت + ۱ تکه نان تست'], eq: ['stove'], tags: ['high_protein', 'quick', 'vegetarian', 'low_calorie'], cooked: 400,
  }),
  r({
    id: 'qk_cottage_toast', en: 'Cottage cheese & tomato toast', fa: 'نان تست با پنیر کاتیج و گوجه',
    den: 'Two-minute savoury toast topped with cottage cheese, tomato, cucumber and herbs.', dfa: 'نان تست شور دودقیقه‌ای با پنیر کاتیج، گوجه، خیار و سبزی.',
    cuisine: 'american', meal: ['breakfast', 'snack'], servings: 1, prep: 4, cook: 2, diff: 'easy', emoji: '🍞',
    ing: [['ww_bread', 70], ['cottage_cheese', 200], ['tomato', 80], ['cucumber', 60], ['herbs', 5]],
    steps: [
      ['Toast the bread.', 'نان را تست کنید.'],
      ['Spread cottage cheese on top, add sliced tomato and cucumber, then herbs, salt and pepper.', 'پنیر کاتیج را روی نان بمالید، گوجه و خیار حلقه‌شده، سبزی، نمک و فلفل اضافه کنید.'],
    ],
    portion: ['2 slices of toast', '۲ تکه نان تست'], tags: ['high_protein', 'quick', 'vegetarian'], cooked: 415,
  }),
  r({
    id: 'qk_yogurt_bowl', en: 'Greek yogurt protein bowl', fa: 'کاسه ماست یونانی پرپروتئین',
    den: 'Thick Greek yogurt mixed with whey, topped with berries, oats and chia. No cooking.', dfa: 'ماست یونانی غلیظ مخلوط با پودر پروتئین، با توت، جو دوسر و چیا. بدون پخت.',
    cuisine: 'american', meal: ['breakfast', 'snack'], servings: 1, prep: 4, cook: 0, diff: 'easy', emoji: '🥣',
    ing: [['greek_yogurt', 250], ['whey_isolate', 15], ['berries', 100], ['oats', 20], ['chia', 10]],
    steps: [
      ['Stir the whey into the yogurt until smooth.', 'پودر پروتئین را در ماست هم بزنید تا یکدست شود.'],
      ['Top with berries, oats and chia.', 'توت، جو دوسر و چیا را رویش بریزید.'],
    ],
    portion: ['1 bowl', '۱ کاسه'], tags: ['high_protein', 'quick', 'vegetarian'], cooked: 395,
  }),
  r({
    id: 'qk_tuna_chickpea', en: 'Tuna & chickpea salad', fa: 'سالاد تن ماهی و نخود',
    den: 'Canned tuna and chickpeas with cucumber, tomato, herbs and lemon. Ready in 10 minutes.', dfa: 'تن ماهی و نخود کنسروی با خیار، گوجه، سبزی و آب لیمو. آماده در ۱۰ دقیقه.',
    cuisine: 'mediterranean', meal: ['lunch', 'dinner'], servings: 1, prep: 10, cook: 0, diff: 'easy', emoji: '🥗',
    ing: [['tuna_canned', 120], ['chickpeas', 120], ['cucumber', 100], ['tomato', 100], ['herbs', 10], ['lemon_juice', 15], ['olive_oil', 7]],
    steps: [
      ['Drain the tuna and rinse the chickpeas.', 'آب تن ماهی را بگیرید و نخود را آبکشی کنید.'],
      ['Dice cucumber and tomato, chop the herbs and mix everything with lemon juice, oil, salt and pepper.', 'خیار و گوجه را خرد کنید، سبزی را ریز کنید و همه را با آب لیمو، روغن، نمک و فلفل مخلوط کنید.'],
    ],
    portion: ['1 large bowl', '۱ کاسه بزرگ'], tags: ['high_protein', 'quick', 'meal_prep'], cooked: 470,
  }),
  r({
    id: 'qk_chicken_pita', en: 'Chicken & garlic yogurt pita', fa: 'پیتای مرغ با ماست سیر',
    den: 'Pan-seared chicken strips in a whole-wheat pita with garlic yogurt and salad.', dfa: 'نوارهای مرغ تفت‌داده در نان پیتای سبوس‌دار با ماست سیر و سالاد.',
    cuisine: 'middle_eastern', meal: ['lunch', 'dinner'], servings: 1, prep: 6, cook: 8, diff: 'easy', emoji: '🥙',
    ing: [['chicken_breast', 150], ['pita_ww', 60], ['greek_yogurt', 60], ['garlic', 3], ['lettuce', 30], ['tomato', 60], ['cucumber', 50], ['olive_oil', 5]],
    steps: [
      ['Slice the chicken thinly, season with salt, pepper and paprika and sear in the oil 6–7 minutes until cooked through.', 'مرغ را نازک ببرید، با نمک، فلفل و پاپریکا مزه‌دار کنید و ۶ تا ۷ دقیقه در روغن تفت دهید تا کاملاً بپزد.'],
      ['Mix the yogurt with grated garlic.', 'ماست را با سیر رنده‌شده مخلوط کنید.'],
      ['Warm the pita and fill with chicken, salad and garlic yogurt.', 'پیتا را گرم کنید و با مرغ، سالاد و ماست سیر پر کنید.'],
    ],
    portion: ['1 stuffed pita', '۱ پیتای پر'], eq: ['stove'], tags: ['high_protein', 'quick'], cooked: 380,
  }),
  r({
    id: 'qk_garlic_shrimp', en: 'Garlic shrimp stir-fry with rice', fa: 'میگوی سیر با سبزیجات و برنج',
    den: 'Shrimp and frozen vegetables stir-fried with garlic and soy sauce, over a small portion of rice.', dfa: 'میگو و سبزیجات منجمد تفت‌داده با سیر و سس سویا، همراه مقدار کمی برنج.',
    cuisine: 'asian', meal: ['lunch', 'dinner'], servings: 1, prep: 3, cook: 9, diff: 'easy', emoji: '🍤',
    ing: [['shrimp', 180], ['frozen_veg', 200], ['garlic', 6], ['soy_sauce', 15], ['olive_oil', 7], ['rice_cooked', 120]],
    steps: [
      ['Heat the oil, add the garlic for 30 seconds, then the frozen vegetables for 4 minutes.', 'روغن را داغ کنید، سیر را ۳۰ ثانیه و بعد سبزیجات منجمد را ۴ دقیقه تفت دهید.'],
      ['Add shrimp and soy sauce; cook 3 minutes until pink. Serve over warm rice.', 'میگو و سس سویا را اضافه کنید و ۳ دقیقه بپزید تا صورتی شود. روی برنج گرم سرو کنید.'],
    ],
    portion: ['1 plate', '۱ بشقاب'], eq: ['stove'], tags: ['high_protein', 'quick'], cooked: 520,
  }),
  r({
    id: 'qk_turkey_wraps', en: 'Turkey taco lettuce wraps', fa: 'رپ کاهو با گوشت چرخ‌کرده بوقلمون',
    den: 'Spiced ground turkey and black beans in crunchy lettuce cups with salsa and yogurt.', dfa: 'بوقلمون چرخ‌کرده ادویه‌دار و لوبیا سیاه در برگ کاهو با سالسا و ماست.',
    cuisine: 'mexican', meal: ['lunch', 'dinner'], servings: 1, prep: 5, cook: 10, diff: 'easy', emoji: '🌮',
    ing: [['ground_turkey', 150], ['black_beans', 60], ['salsa', 40], ['lettuce', 80], ['tomato', 60], ['greek_yogurt', 30]],
    steps: [
      ['Brown the turkey in a non-stick pan 6 minutes with cumin, chili, salt and pepper.', 'بوقلمون را در تابه نچسب ۶ دقیقه با زیره، فلفل قرمز، نمک و فلفل سیاه تفت دهید.'],
      ['Add the beans and half the salsa; heat 2 minutes.', 'لوبیا و نصف سالسا را اضافه کنید و ۲ دقیقه گرم کنید.'],
      ['Spoon into lettuce leaves; top with tomato, the rest of the salsa and yogurt.', 'در برگ‌های کاهو بریزید و گوجه، بقیه سالسا و ماست را رویش بگذارید.'],
    ],
    portion: ['4 lettuce wraps', '۴ رپ کاهو'], eq: ['stove'], tags: ['high_protein', 'quick', 'low_calorie'], cooked: 400,
  }),
  r({
    id: 'qk_nargesi', en: 'Nargesi (spinach & eggs)', fa: 'نرگسی اسفناج',
    den: 'Classic Persian spinach with onion and eggs, made lighter with extra egg whites.', dfa: 'نرگسی اسفناج کلاسیک ایرانی با پیاز و تخم‌مرغ، سبک‌تر با سفیده اضافه.',
    cuisine: 'iranian', meal: ['breakfast', 'lunch', 'dinner'], servings: 1, prep: 4, cook: 10, diff: 'easy', emoji: '🥬',
    ing: [['spinach', 200], ['onion', 60], ['egg', 100], ['egg_whites', 100], ['olive_oil', 7], ['turmeric', 1], ['flatbread', 30, true]],
    steps: [
      ['Sauté sliced onion in the oil with turmeric 4 minutes.', 'پیاز خلالی را با زردچوبه ۴ دقیقه در روغن تفت دهید.'],
      ['Add chopped spinach and cook 3 minutes until wilted; season with salt and pepper.', 'اسفناج خردشده را اضافه کنید و ۳ دقیقه بپزید تا بخوابد؛ نمک و فلفل بزنید.'],
      ['Make 2 wells, add the eggs and pour the whites around; cover and cook 3–4 minutes.', 'دو گودی باز کنید، تخم‌مرغ‌ها را بشکنید و سفیده را اطراف بریزید؛ درب را بگذارید و ۳ تا ۴ دقیقه بپزید.'],
    ],
    portion: ['1 small pan', '۱ تابه کوچک'], eq: ['stove'], tags: ['high_protein', 'quick', 'vegetarian', 'traditional', 'low_calorie'], cooked: 420,
  }),
  r({
    id: 'qk_joojeh_tabei', en: 'Pan joojeh (saffron chicken)', fa: 'جوجه تابه‌ای',
    den: 'Saffron-lemon chicken pieces cooked in a pan with tomato, served with a little lavash.', dfa: 'تکه‌های مرغ زعفرانی و لیمویی پخته در تابه با گوجه، همراه کمی نان لواش.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 1, prep: 5, cook: 12, diff: 'easy', emoji: '🍢',
    ing: [['chicken_breast', 200], ['onion', 60], ['greek_yogurt', 30], ['lemon_juice', 10], ['saffron', 0.2], ['olive_oil', 5], ['tomato', 100], ['flatbread', 40]],
    steps: [
      ['Cut the chicken into cubes; mix with grated onion, yogurt, lemon juice, bloomed saffron and salt (5 minutes is enough).', 'مرغ را مکعبی ببرید و با پیاز رنده‌شده، ماست، آب لیمو، زعفران دم‌کرده و نمک مخلوط کنید (۵ دقیقه کافی است).'],
      ['Sear in a hot pan with the oil 8–10 minutes, turning, until golden and cooked through.', 'در تابه داغ با روغن ۸ تا ۱۰ دقیقه، با چرخاندن، بپزید تا طلایی و کاملاً پخته شود.'],
      ['Sear halved tomatoes in the same pan 2 minutes and serve with lavash.', 'گوجه‌های نصف‌شده را ۲ دقیقه در همان تابه تفت دهید و با لواش سرو کنید.'],
    ],
    portion: ['1 plate', '۱ بشقاب'], eq: ['stove'], tags: ['high_protein', 'quick', 'traditional'], cooked: 380,
  }),
  r({
    id: 'qk_salmon_spinach', en: 'Lemon salmon with garlic spinach', fa: 'سالمون لیمویی با اسفناج سیر',
    den: 'Pan-seared salmon fillet with lemon and quickly wilted garlic spinach.', dfa: 'فیله سالمون تفت‌داده با لیمو و اسفناج سیر.',
    cuisine: 'mediterranean', meal: ['lunch', 'dinner'], servings: 1, prep: 3, cook: 10, diff: 'easy', emoji: '🐟',
    ing: [['salmon', 150], ['spinach', 100], ['garlic', 3], ['lemon_juice', 10], ['olive_oil', 4]],
    steps: [
      ['Pat salmon dry, season and sear skin-side down 5 minutes, flip and cook 3 minutes more.', 'سالمون را خشک کنید، مزه‌دار کنید و ۵ دقیقه از سمت پوست، سپس ۳ دقیقه سمت دیگر بپزید.'],
      ['Remove the fish, add garlic and spinach to the pan for 1–2 minutes. Squeeze lemon over everything.', 'ماهی را بردارید، سیر و اسفناج را ۱ تا ۲ دقیقه در تابه تفت دهید و آب لیمو رویش بریزید.'],
    ],
    portion: ['1 fillet + spinach', '۱ فیله + اسفناج'], eq: ['stove'], tags: ['high_protein', 'quick', 'low_calorie'], cooked: 230,
  }),
  r({
    id: 'qk_tofu_edamame', en: 'Tofu & edamame rice bowl', fa: 'کاسه برنج با توفو و ادامامه',
    den: 'Crispy tofu and edamame over rice with soy-tahini sauce. Fully plant-based.', dfa: 'توفوی ترد و ادامامه روی برنج با سس سویا و ارده. کاملاً گیاهی.',
    cuisine: 'asian', meal: ['lunch', 'dinner'], servings: 1, prep: 4, cook: 10, diff: 'easy', emoji: '🍱',
    ing: [['tofu', 170], ['edamame', 80], ['rice_cooked', 100], ['soy_sauce', 10], ['tahini', 10], ['green_onion', 10]],
    steps: [
      ['Cube the tofu and brown it in a non-stick pan 7–8 minutes.', 'توفو را مکعبی ببرید و ۷ تا ۸ دقیقه در تابه نچسب طلایی کنید.'],
      ['Microwave the edamame 2 minutes. Whisk soy sauce, tahini and 1 tbsp water.', 'ادامامه را ۲ دقیقه مایکروویو کنید. سس سویا، ارده و ۱ قاشق آب را هم بزنید.'],
      ['Build the bowl: rice, tofu, edamame, sauce and green onion.', 'برنج، توفو، ادامامه، سس و پیازچه را در کاسه بچینید.'],
    ],
    portion: ['1 bowl', '۱ کاسه'], eq: ['stove', 'microwave'], tags: ['high_protein', 'quick', 'vegan', 'vegetarian'], cooked: 380,
  }),
  r({
    id: 'qk_protein_oats', en: 'Microwave protein oats', fa: 'جو دوسر پروتئینی مایکروویوی',
    den: 'Oats cooked in skim milk in the microwave, then stirred with whey and topped with banana.', dfa: 'جو دوسر پخته در شیر بدون چربی در مایکروویو، با پودر پروتئین و موز.',
    cuisine: 'american', meal: ['breakfast'], servings: 1, prep: 2, cook: 3, diff: 'easy', emoji: '🥣',
    ing: [['oats', 50], ['skim_milk', 200], ['whey_isolate', 25], ['banana', 60]],
    steps: [
      ['Microwave oats and milk in a large bowl 2–2½ minutes, stirring once.', 'جو و شیر را در کاسه بزرگ ۲ تا ۲٫۵ دقیقه مایکروویو کنید و یک بار هم بزنید.'],
      ['Let it cool 1 minute, then stir in the whey (so it does not clump) and top with sliced banana.', '۱ دقیقه صبر کنید تا کمی خنک شود، پودر پروتئین را هم بزنید (تا گلوله نشود) و موز حلقه‌شده رویش بگذارید.'],
    ],
    portion: ['1 bowl', '۱ کاسه'], eq: ['microwave'], tags: ['high_protein', 'quick', 'vegetarian'], cooked: 330,
  }),
  r({
    id: 'qk_egg_wrap', en: 'Egg & cheese breakfast wrap', fa: 'رپ صبحانه تخم‌مرغ و پنیر',
    den: 'Scrambled eggs and whites with spinach, mozzarella and salsa in a whole-wheat tortilla.', dfa: 'تخم‌مرغ و سفیده همزده با اسفناج، موزارلا و سالسا در نان تورتیلای سبوس‌دار.',
    cuisine: 'mexican', meal: ['breakfast', 'lunch'], servings: 1, prep: 3, cook: 5, diff: 'easy', emoji: '🌯',
    ing: [['egg', 100], ['egg_whites', 100], ['spinach', 30], ['mozzarella', 20], ['salsa', 30], ['tortilla_ww', 62]],
    steps: [
      ['Scramble the eggs and whites with spinach in a non-stick pan 3 minutes.', 'تخم‌مرغ‌ها و سفیده را با اسفناج در تابه نچسب ۳ دقیقه همزده بپزید.'],
      ['Warm the tortilla, add eggs, mozzarella and salsa, then roll up.', 'تورتیلا را گرم کنید، تخم‌مرغ، موزارلا و سالسا را بریزید و بپیچید.'],
    ],
    portion: ['1 wrap', '۱ رپ'], eq: ['stove'], tags: ['high_protein', 'quick', 'vegetarian'], cooked: 330,
  }),
  r({
    id: 'qk_beef_rice_bowl', en: 'Persian-spiced beef & rice bowl', fa: 'کاسه برنج و گوشت چرخ‌کرده با ادویه ایرانی',
    den: 'Lean ground beef with onion, turmeric and tomato over rice, with fresh herbs.', dfa: 'گوشت چرخ‌کرده کم‌چرب با پیاز، زردچوبه و گوجه روی برنج، همراه سبزی تازه.',
    cuisine: 'iranian', meal: ['lunch', 'dinner'], servings: 1, prep: 4, cook: 12, diff: 'easy', emoji: '🍚',
    ing: [['ground_beef', 150], ['onion', 60], ['turmeric', 1], ['tomato', 100], ['rice_cooked', 150], ['herbs', 5]],
    steps: [
      ['Sauté the onion in a non-stick pan 3 minutes, add the beef and turmeric and brown 6 minutes, breaking it up.', 'پیاز را ۳ دقیقه در تابه نچسب تفت دهید، گوشت و زردچوبه را اضافه کنید و ۶ دقیقه، با خرد کردن، سرخ کنید.'],
      ['Add diced tomato, salt and pepper; cook 3 minutes. Serve over warm rice with herbs.', 'گوجه خردشده، نمک و فلفل را اضافه کنید و ۳ دقیقه بپزید. روی برنج گرم با سبزی سرو کنید.'],
    ],
    portion: ['1 bowl', '۱ کاسه'], eq: ['stove'], tags: ['high_protein', 'quick', 'traditional'], cooked: 430,
  }),
  r({
    id: 'qk_date_smoothie', en: 'Date & banana protein shake', fa: 'شیک پروتئینی خرما و موز',
    den: 'Creamy shake with skim milk, whey, dates and banana. Great after a workout.', dfa: 'شیک خامه‌ای با شیر بدون چربی، پودر پروتئین، خرما و موز. عالی برای بعد از تمرین.',
    cuisine: 'iranian', meal: ['breakfast', 'snack'], servings: 1, prep: 3, cook: 0, diff: 'easy', emoji: '🥤',
    ing: [['skim_milk', 250], ['whey_isolate', 30], ['dates', 25], ['banana', 60]],
    steps: [['Blend everything with a few ice cubes for 30 seconds.', 'همه مواد را با چند تکه یخ ۳۰ ثانیه در مخلوط‌کن بزنید.']],
    portion: ['1 large glass', '۱ لیوان بزرگ'], eq: ['blender'], tags: ['high_protein', 'quick', 'vegetarian'], cooked: 365,
  }),
]

export type RecipeWithWeight = (typeof RECIPES)[number]
export const RECIPE_MAP: Record<string, RecipeWithWeight> = Object.fromEntries(RECIPES.map((x) => [x.id, x]))
