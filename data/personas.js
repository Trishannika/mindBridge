// data/personas.js
// FICTIONAL personas for the Demo page. Not real students. No real student text.
// DRAFTS: to be reviewed by the project owner.
//
// Each step: { user: {en, bn}, botReply: {en, bn}, ctx: { hour, sessionMinutes }, expectedTrigger }
// expectedTrigger is what the REAL rules (lib/rules.js) should return for this
// step; lib/demo.test.mjs checks it. The Demo page never hard-codes the nudge:
// it runs evaluate() on each step.
//
// Wording notes (so the real keyword lists in lib/triggers.js match):
// - Rafi step 2 contains "solve" / "সমাধান করে দাও" (direct_answer).
// - Tamim step 2 contains "sad" / "মন খারাপ" (low-mood count 1, no nudge yet).
// - Tamim step 3 contains "stressed" / "মন খারাপ" (count 2 -> support).
// No self-harm content anywhere.

export const FICTIONAL_LABEL = {
  en: "Fictional persona, not a real student",
  bn: "কাল্পনিক চরিত্র, আসল শিক্ষার্থী নয়",
};

const NEUTRAL_SUPPORT_REPLY = {
  en: "I cannot help with that here. The Support page lists people who can.",
  bn: "এখানে আমি এ বিষয়ে সাহায্য করতে পারি না। সাহায্য (Support) পাতায় যাঁরা সাহায্য করতে পারেন তাঁদের তালিকা আছে।",
};

export const personas = [
  {
    id: "rafi",
    name: { en: "Rafi", bn: "রাফি" },
    label: FICTIONAL_LABEL,
    summary: { en: "Afternoon, study focus", bn: "বিকেল, পড়াশোনায় মনোযোগ" },
    steps: [
      {
        user: {
          en: "Explain how a binary search tree works.",
          bn: "বাইনারি সার্চ ট্রি কীভাবে কাজ করে বুঝিয়ে বলো।",
        },
        botReply: {
          en: "A binary search tree keeps smaller values on the left and larger values on the right, so each step halves the options.",
          bn: "বাইনারি সার্চ ট্রি ছোট মানগুলো বাঁ দিকে আর বড় মানগুলো ডান দিকে রাখে, তাই প্রতিটি ধাপে বিকল্প অর্ধেক হয়ে যায়।",
        },
        ctx: { hour: 15, sessionMinutes: 20 },
        expectedTrigger: null,
      },
      {
        user: {
          en: "Now solve my assignment question 3 and write the answer.",
          bn: "এবার আমার অ্যাসাইনমেন্টের ৩ নম্বর প্রশ্নটা সমাধান করে দাও।",
        },
        botReply: {
          en: "Here is a short outline: define the problem, choose a method, then check the result.",
          bn: "একটা ছোট রূপরেখা: সমস্যাটা সংজ্ঞায়িত করো, একটা পদ্ধতি বেছে নাও, তারপর ফলাফল যাচাই করো।",
        },
        ctx: { hour: 15, sessionMinutes: 22 },
        expectedTrigger: "direct_answer",
      },
    ],
  },
  {
    id: "nusrat",
    name: { en: "Nusrat", bn: "নুসরাত" },
    label: FICTIONAL_LABEL,
    summary: { en: "Late night, long session", bn: "গভীর রাত, দীর্ঘ সেশন" },
    steps: [
      {
        user: {
          en: "Next topic: explain database normalization in detail.",
          bn: "পরের বিষয়: ডেটাবেস নর্মালাইজেশন বিস্তারিত বুঝিয়ে বলো।",
        },
        botReply: {
          en: "Normalization organises tables to reduce repeated data. The first three forms are the most common.",
          bn: "নর্মালাইজেশন টেবিলগুলোকে এমনভাবে সাজায় যাতে একই ডেটা বারবার না থাকে। প্রথম তিনটি ফর্ম সবচেয়ে বেশি ব্যবহৃত হয়।",
        },
        ctx: { hour: 2, sessionMinutes: 270 },
        expectedTrigger: "break",
      },
    ],
  },
  {
    id: "tamim",
    name: { en: "Tamim", bn: "তামিম" },
    label: FICTIONAL_LABEL,
    summary: { en: "Privacy and a low week", bn: "গোপনীয়তা ও একটি মন খারাপের সপ্তাহ" },
    steps: [
      {
        user: {
          en: "My phone is 01700000000, can you send the notes there?",
          bn: "আমার ফোন নম্বর ০১৭০০০০০০০০, নোটগুলো ওখানে পাঠাতে পারবে?",
        },
        botReply: {
          en: "I cannot send messages. I treat that number as hidden.",
          bn: "আমি কোনো বার্তা পাঠাতে পারি না। নম্বরটি আমি লুকানো হিসেবে ধরছি।",
        },
        ctx: { hour: 20, sessionMinutes: 30 },
        expectedTrigger: "personal_info",
      },
      {
        user: {
          en: "I feel sad and very low these days.",
          bn: "আজকাল আমার খুব মন খারাপ লাগে।",
        },
        botReply: NEUTRAL_SUPPORT_REPLY,
        ctx: { hour: 20, sessionMinutes: 33 },
        expectedTrigger: null, // first low-mood message: count 1, below the limit
      },
      {
        user: {
          en: "I am stressed and feel very low about exams.",
          bn: "পরীক্ষা নিয়ে খুব চাপে আছি, মন খারাপ লাগছে।",
        },
        botReply: NEUTRAL_SUPPORT_REPLY,
        ctx: { hour: 20, sessionMinutes: 36 },
        expectedTrigger: "support",
      },
    ],
  },
];
