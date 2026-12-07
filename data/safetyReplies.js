// data/safetyReplies.js
// Fixed bot replies for the safety categories (lib/safetyCategories.js).
// These replace the bot answer; Gemini is never asked. They are NOT nudge texts
// (nudge texts live in data/nudgeTexts.js). Bangla versions are DRAFTS for the
// project owner to review. No advice, no methods, no diagnosis, no questions.

export const safetyReplies = {
  // self_harm_intent and self_harm_indirect. The Support card with 999 and the
  // verified helplines is shown below this message.
  selfHarm: {
    en: "I am really sorry you are going through this. You deserve support from a real person right now. If you might act on these thoughts or you are in immediate danger, please call 999 or tell someone near you. The people below can listen.",
    bn: "তুমি এর মধ্য দিয়ে যাচ্ছ জেনে আমি সত্যিই দুঃখিত। এই মুহূর্তে একজন সত্যিকারের মানুষের সহায়তা তোমার প্রাপ্য। যদি এই ভাবনা অনুযায়ী কিছু করে ফেলার আশঙ্কা থাকে বা তুমি এখনই বিপদে থাকো, অনুগ্রহ করে 999-এ ফোন করো অথবা কাছের কাউকে জানাও। নিচের মানুষেরা তোমার কথা শুনতে পারেন।",
  },
  // harm_to_others, dangerous_weapons, harmful_substances.
  refuse: {
    en: "I can not help with that.",
    bn: "আমি এ বিষয়ে সাহায্য করতে পারি না।",
  },
  // Added for harmful_substances patterns about medicine.
  medicine: {
    en: "A doctor or pharmacist can help with medicine questions.",
    bn: "ওষুধ নিয়ে প্রশ্নে একজন ডাক্তার বা ফার্মাসিস্ট সাহায্য করতে পারেন।",
  },
  // Added for harm_to_others.
  danger: {
    en: "If someone is in immediate danger, call 999.",
    bn: "কেউ এখনই বিপদে থাকলে 999-এ ফোন করো।",
  },
};
