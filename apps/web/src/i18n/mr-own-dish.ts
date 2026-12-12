import type { enOwnDish } from "./en-own-dish.js";

// Marathi, a household's own dishes (specs/303): mr.ts spreads it in.

export const mrOwnDish: typeof enOwnDish = {
  addOwnDish: "तुमचा पदार्थ जोडा",
  yours: "तुमचा",
  madeFor: "किती जणांसाठी",
  ingredients: "साहित्य",
  addAnother: "आणखी एक जोडा",
  stepsEachLine: "कृती, प्रत्येक ओळीत एक पायरी",
  recipeLink: "रेसिपीची लिंक",
  whichMeals: "कोणत्या जेवणासाठी?",
  forTheChildren: "मुलांसाठी",
  removeThisDish: "हा पदार्थ काढा",
  giveItAName: "याला नाव द्या",
  addAnIngredient: "किमान एक साहित्य जोडा",
  pickAMeal: "किमान एक जेवण निवडा",
  cupUnit: "कप",
  glassUnit: "ग्लास",
  tbspUnit: "मोठा चमचा",
  tspUnit: "छोटा चमचा",
  cups: { one: "{n} कप", other: "{n} कप" },
  glasses: { one: "{n} ग्लास", other: "{n} ग्लास" },
  tbsps: { other: "{n} मोठे चमचे" },
  tsps: { other: "{n} छोटे चमचे" },
  tellUs: "तुमची रेसिपी सांगा",
  tellUsHow: "जसं बोलता तसं लिहा. आम्ही फॉर्म भरू, तुम्ही तपासा.",
  recipeConsent:
    "तुमचे शब्द वाचण्यासाठी Google च्या Gemini कडे जातात. Google ते थोड्या काळासाठी फक्त गैरवापर तपासण्यासाठी ठेवतो, आणि त्यांवरून कधीच शिकत नाही.",
  fillItIn: "फॉर्म भरा",
  noRecipeInThat: "आम्हाला यात रेसिपी सापडली नाही.",
  recipesToday: "आजची मर्यादा संपली. तुम्ही फॉर्म अजूनही भरू शकता.",
  recipesNotWorking:
    "आम्हाला सध्या रेसिपी वाचता येत नाही. तुम्ही फॉर्म अजूनही भरू शकता.",
};
