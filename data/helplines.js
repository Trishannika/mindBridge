// data/helplines.js
// Helplines shown on the Support page. ONLY entries the project owner has
// verified or supplied. Never invent a number, hours, or a room.
// Fields: name, nameBn, number, hours {en, bn} | "", note {en, bn} | "",
//         source {en, bn} | null, checkedOn "YYYY-MM-DD" | null
// Wording rule: "Checked against the organisation's own page on <date>",
// never any claim of official approval.

export const helplines = [
  {
    id: "kaan_pete_roi",
    name: "Kaan Pete Roi",
    nameBn: "কান পেতে রই",
    number: "+880 9612-119911",
    hours: { en: "Daily, 3 PM to 3 AM", bn: "প্রতিদিন, বিকেল ৩টা থেকে রাত ৩টা" },
    note: { en: "Listening support run by volunteers.", bn: "স্বেচ্ছাসেবকদের পরিচালিত মনোযোগ দিয়ে শোনার সেবা।" },
    source: { en: "the organisation's own website", bn: "প্রতিষ্ঠানের নিজস্ব ওয়েবসাইট" },
    checkedOn: "2026-12-04",
  },
  {
    id: "shojon",
    name: "SHOJON",
    nameBn: "সজন",
    number: "09606-119900",
    hours: "", // not provided yet: do not invent
    note: { en: "The first 15-minute consultation is free.", bn: "প্রথম ১৫ মিনিটের পরামর্শ বিনামূল্যে।" },
    source: null,
    // TODO(project owner): fill in the date when checked on the organisation's own page.
    checkedOn: null,
  },
  {
    id: "moner_jotno",
    name: "Moner Jotno",
    nameBn: "মনের যত্ন",
    number: "09643-262626",
    hours: "", // not provided yet: do not invent
    note: "",
    source: { en: "a UNB news report (November 2024)", bn: "ইউএনবির একটি সংবাদ প্রতিবেদন (নভেম্বর ২০২৪)" },
    // TODO: re-verify before final submission (source is a news report, not the organisation's own page).
    checkedOn: null,
  },
  {
    id: "uap_dsw",
    name: "UAP Student Welfare (DSW)",
    nameBn: "ইউএপি ছাত্রকল্যাণ (ডিএসডব্লিউ)",
    // EMPTY on purpose until the project owner provides them. Never invent values.
    number: "",
    hours: "",
    room: "",
    note: "",
    source: null,
    checkedOn: null,
  },
];

export const emergency = {
  name: { en: "National emergency number", bn: "জাতীয় জরুরি নম্বর" },
  number: "999",
};

export const DETAILS_PLACEHOLDER = {
  en: "Details to be added by the research team.",
  bn: "বিস্তারিত তথ্য গবেষণা দল পরে যোগ করবে।",
};
