import type { enOwnDish } from "./en-own-dish.js";

// Hindi, a household's own dishes (specs/303): hi.ts spreads it in.

export const hiOwnDish: typeof enOwnDish = {
  addOwnDish: "अपना व्यंजन जोड़ें",
  yours: "आपका",
  madeFor: "कितने लोगों के लिए",
  ingredients: "सामग्री",
  addAnother: "एक और जोड़ें",
  stepsEachLine: "बनाने का तरीका, हर लाइन में एक कदम",
  recipeLink: "रेसिपी का लिंक",
  whichMeals: "किस भोजन के लिए?",
  forTheChildren: "बच्चों के लिए",
  removeThisDish: "यह व्यंजन हटाएँ",
  giveItAName: "इसे एक नाम दें",
  addAnIngredient: "कम से कम एक सामग्री जोड़ें",
  pickAMeal: "कम से कम एक भोजन चुनें",
  cupUnit: "कप",
  glassUnit: "गिलास",
  tbspUnit: "बड़ा चम्मच",
  tspUnit: "छोटा चम्मच",
  cups: { one: "{n} कप", other: "{n} कप" },
  glasses: { one: "{n} गिलास", other: "{n} गिलास" },
  tbsps: { other: "{n} बड़े चम्मच" },
  tsps: { other: "{n} छोटे चम्मच" },
  tellUs: "हमें अपनी रेसिपी बताएँ",
  tellUsHow:
    "जैसे बोलते हैं वैसे ही लिखें। हम फ़ॉर्म भर देंगे, आप बस जाँच लें।",
  recipeConsent:
    "आपके शब्द पढ़ने के लिए Google के Gemini को जाते हैं। Google उन्हें थोड़े समय के लिए सिर्फ़ गलत इस्तेमाल की जाँच के लिए रखता है, और उनसे कभी सीखता नहीं।",
  fillItIn: "फ़ॉर्म भरें",
  noRecipeInThat: "हमें इसमें कोई रेसिपी नहीं मिली।",
  recipesToday: "आज की सीमा पूरी हो गई है। आप फ़ॉर्म अब भी भर सकते हैं।",
  recipesNotWorking:
    "हम अभी रेसिपी नहीं पढ़ पा रहे। आप फ़ॉर्म अब भी भर सकते हैं।",
};
