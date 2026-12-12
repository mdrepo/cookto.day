import type { Messages } from "./en.js";
import type { enOwnDish } from "./en-own-dish.js";

// Arabic, a household's own dishes (specs/303): ar.ts spreads it in.

export const arOwnDish: Pick<Messages, keyof typeof enOwnDish> = {
  addOwnDish: "أضف طبقك الخاص",
  yours: "طبقك",
  madeFor: "يكفي لكم شخص",
  ingredients: "المكونات",
  addAnother: "أضف مكونًا آخر",
  stepsEachLine: "الخطوات، واحدة في كل سطر",
  recipeLink: "رابط الوصفة",
  whichMeals: "لأي وجبات؟",
  forTheChildren: "للأطفال",
  removeThisDish: "احذف هذا الطبق",
  giveItAName: "أعطه اسمًا",
  addAnIngredient: "أضف مكونًا واحدًا على الأقل",
  pickAMeal: "اختر وجبة واحدة على الأقل",
  cupUnit: "كوب",
  glassUnit: "كأس",
  tbspUnit: "ملعقة كبيرة",
  tspUnit: "ملعقة صغيرة",
  cups: {
    one: "كوب واحد",
    two: "كوبان",
    few: "{n} أكواب",
    many: "{n} كوبًا",
    other: "{n} كوب",
  },
  glasses: {
    one: "كأس واحدة",
    two: "كأسان",
    few: "{n} كؤوس",
    many: "{n} كأسًا",
    other: "{n} كأس",
  },
  tbsps: {
    one: "ملعقة كبيرة",
    two: "ملعقتان كبيرتان",
    few: "{n} ملاعق كبيرة",
    many: "{n} ملعقة كبيرة",
    other: "{n} ملعقة كبيرة",
  },
  tsps: {
    one: "ملعقة صغيرة",
    two: "ملعقتان صغيرتان",
    few: "{n} ملاعق صغيرة",
    many: "{n} ملعقة صغيرة",
    other: "{n} ملعقة صغيرة",
  },
  tellUs: "أخبرنا بوصفتك",
  tellUsHow: "اكتبها كما تقولها. سنملأ النموذج لتراجعه.",
  recipeConsent:
    "تذهب كلماتك إلى Gemini من Google لقراءتها. تحتفظ Google بها لوقت قصير فقط للتحقق من إساءة الاستخدام، ولا تتدرّب عليها أبدًا.",
  fillItIn: "املأ النموذج",
  noRecipeInThat: "لم نجد وصفة في ذلك.",
  recipesToday: "وصلت إلى حد اليوم. ما زال بإمكانك ملء النموذج.",
  recipesNotWorking:
    "لا يمكننا قراءة الوصفات الآن. ما زال بإمكانك ملء النموذج.",
};
