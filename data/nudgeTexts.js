// data/nudgeTexts.js
// ALL nudge texts live here, keyed by trigger id (see lib/triggers.js).
// DRAFT texts: to be reviewed by the project owner.
// Each entry: { title: { bn, en }, bn, en, variants: { bn[3], en[3] }, why: { bn, en }, link? }
// title: the short label on the nudge card (components/NudgeCard.js).
// Text style: a bold opening line, 2 to 4 short parts (bullets or a short
// list of choices), a calm closing line that leaves the choice to the user;
// 40 to 90 words; BN in the polite "আপনি" form; no emojis, no exclamation
// marks, no benefit claims. 3 wording variants each (data/variants.js);
// bn / en are the first variant, which /api/nudge treats as the approved text.
// Survey figures in "why" come from the thesis survey; guideline ids are G1-G9.

import { variants } from "./variants.js";

export const nudgeTexts = {
  direct_answer: {
    title: { bn: "আগে নিজে চেষ্টা করবে?", en: "Try it yourself first?" },
    ...variants({
      en: [
        `**Would you like to try this part yourself first?**

I can give you a hint or the first step, and you take it from there. Then I check your attempt and point out what to change.

- Ask for a hint
- Share your first try
- Or ask for the full answer now

Any of these is fine. You choose how to continue.`,
        `**Before the full answer, would you like a hint?**

Many students in our survey wanted learning support, not only finished answers. So I start small: one idea or one step at a time.

You can:
1. ask for the next hint
2. send your attempt for a check
3. ask for the complete answer

It is your choice, and all three are fine.`,
        `**Shall we work through this together, one step at a time?**

I can show the first step, then wait for yours. If you get stuck, I add another hint. The full worked answer is still there whenever you ask for it.

Options:
- try the first step now
- ask for a small hint
- go straight to the full answer

Whatever suits you is fine.`,
      ],
      bn: [
        `**প্রথমে অংশটি নিজে একবার চেষ্টা করে দেখবেন?**

আমি একটি ইঙ্গিত বা প্রথম ধাপ দিতে পারি, বাকিটা আপনি এগিয়ে নিতে পারেন। তারপর আপনার চেষ্টাটি দেখে কোথায় বদলাতে হবে তা বলে দেব।

- একটি ইঙ্গিত চাইতে পারেন
- আপনার প্রথম চেষ্টাটি পাঠাতে পারেন
- অথবা এখনই পুরো উত্তর চাইতে পারেন

যেকোনোটিই ঠিক আছে। কীভাবে এগোবেন, তা আপনিই ঠিক করুন।`,
        `**পুরো উত্তরের আগে একটি ইঙ্গিত চাইবেন?**

আমাদের জরিপে অনেক শিক্ষার্থী শুধু তৈরি উত্তর নয়, শেখার সহায়তাও চেয়েছেন। তাই আমি ছোট করে শুরু করি: একবারে একটি ধারণা বা একটি ধাপ।

আপনি চাইলে:
1. পরের ইঙ্গিতটি চাইতে পারেন
2. আপনার চেষ্টাটি যাচাইয়ের জন্য পাঠাতে পারেন
3. সম্পূর্ণ উত্তর চাইতে পারেন

সিদ্ধান্ত আপনার, তিনটিই ঠিক আছে।`,
        `**চলুন, একটি একটি ধাপ করে একসঙ্গে এগোই?**

আমি প্রথম ধাপটি দেখাতে পারি, তারপর আপনার ধাপের জন্য অপেক্ষা করব। আটকে গেলে আরেকটি ইঙ্গিত দেব। পুরো সমাধানও আপনি যখন চাইবেন তখনই পাবেন।

বিকল্পগুলো:
- এখনই প্রথম ধাপটি চেষ্টা করা
- ছোট একটি ইঙ্গিত চাওয়া
- সরাসরি পুরো উত্তরে যাওয়া

যেটি আপনার সুবিধা, সেটিই করুন।`,
      ],
    }),
    why: {
      bn: "আমাদের জরিপে ৩৯.২% শিক্ষার্থী শেখার সহায়তা ছাড়া সরাসরি উত্তর চাননি (নির্দেশিকা G8)।",
      en: "In our survey, 39.2% did not want direct answers without learning support (guideline G8).",
    },
  },
  break: {
    title: { bn: "একটু বিরতি?", en: "A short break?" },
    ...variants({
      en: [
        `**This session has been going on for a while, or it is late at night.**

I noticed this from the session timer and your device clock. If you want a pause, now is a natural point for one. There is no pressure either way.

You could:
- take a pause now
- set a 10-minute reminder for yourself
- continue with your studies

It is only a suggestion. You decide what fits.`,
        `**A quick note: this has been a long session, or it is getting late.**

This is based only on the session length and the time on your device. You are welcome to stop for a moment if you like.

Three options:
1. Pause now.
2. Keep going and set a 10-minute reminder.
3. Continue as you are.

Each of them is fine. The decision is yours.`,
        `**It is late, or this has been a long session.**

I am mentioning it in case a short pause would be welcome. It is a suggestion, not a rule, and you can ignore it.

If you like, you can:
- stop for a few minutes now
- set a timer to remind you in 10 minutes
- carry on studying

Whatever you choose is completely fine.`,
      ],
      bn: [
        `**এই সেশন অনেকক্ষণ ধরে চলছে, অথবা এখন অনেক রাত।**

সেশনের টাইমার আর আপনার ডিভাইসের ঘড়ি দেখে এটা বলছি। বিরতি চাইলে এখন একটি স্বাভাবিক সময়। কোনো চাপ নেই।

আপনি চাইলে:
- এখনই একটু বিরতি নিতে পারেন
- নিজের জন্য ১০ মিনিটের একটি রিমাইন্ডার রাখতে পারেন
- পড়া চালিয়ে যেতে পারেন

এটা শুধু একটি প্রস্তাব। কোনটি মানানসই, তা আপনিই ঠিক করবেন।`,
        `**ছোট একটি কথা: সেশনটা বেশ লম্বা হয়েছে, অথবা রাত গভীর হচ্ছে।**

এটা শুধু সেশনের দৈর্ঘ্য আর আপনার ডিভাইসের সময় দেখে বলা। চাইলে একটু থামতে পারেন।

তিনটি বিকল্প:
1. এখনই বিরতি নেওয়া।
2. পড়া চালিয়ে যাওয়া, সঙ্গে ১০ মিনিটের রিমাইন্ডার।
3. যেভাবে চলছে সেভাবেই চালিয়ে যাওয়া।

প্রতিটিই ঠিক আছে। সিদ্ধান্ত আপনার।`,
        `**এখন অনেক রাত, অথবা সেশনটা বেশ লম্বা হয়েছে।**

একটি ছোট বিরতি চাইলে নিতে পারেন, তাই জানিয়ে রাখলাম। এটা কোনো নিয়ম নয়, শুধু একটি প্রস্তাব, চাইলে উপেক্ষাও করতে পারেন।

আপনি চাইলে:
- এখন কয়েক মিনিট থামতে পারেন
- ১০ মিনিট পরে মনে করিয়ে দেওয়ার জন্য টাইমার রাখতে পারেন
- পড়া চালিয়ে যেতে পারেন

যেটাই বেছে নিন, পুরোপুরি ঠিক আছে।`,
      ],
    }),
    why: {
      bn: "৪৩.৬% শিক্ষার্থী বিরতির রিমাইন্ডার চেয়েছেন (G9)।",
      en: "43.6% of students wanted break reminders (G9).",
    },
  },
  personal_info: {
    title: { bn: "গোপনীয়তা যাচাই", en: "Privacy check" },
    ...variants({
      en: [
        `**Your message may include personal information.**

I noticed something that looks like a phone number, an email, an ID or an address. I do not need it to help with your studies, and it is safer to leave it out.

You can:
- edit the message and remove the personal part
- send only the study question
- continue as it is, if you are sure

You decide what to share.`,
        `**A quick privacy check before we continue.**

Your message seems to contain personal details, such as a phone number, email, ID number or address. For study help, these details are not needed.

Options:
1. Remove the personal details and send again.
2. Keep only the part about your studies.
3. Continue without changes.

Any choice is fine. It is your information, and you decide.`,
        `**It looks like your message has some personal information in it.**

Names, phone numbers, ID numbers and addresses are best kept out of a chat with an AI. I can help just as well without them.

If you like, you can:
- rewrite the message without those details
- describe the study task in general terms
- leave it as it is

The choice is yours.`,
      ],
      bn: [
        `**আপনার বার্তায় ব্যক্তিগত তথ্য থাকতে পারে।**

এমন কিছু চোখে পড়েছে যা ফোন নম্বর, ইমেইল, আইডি বা ঠিকানার মতো দেখায়। পড়াশোনায় সাহায্য করতে এগুলো আমার দরকার নেই, আর বাদ দেওয়াই নিরাপদ।

আপনি চাইলে:
- বার্তাটি সম্পাদনা করে ব্যক্তিগত অংশটি মুছে দিতে পারেন
- শুধু পড়াশোনার প্রশ্নটি পাঠাতে পারেন
- নিশ্চিত হলে যেমন আছে তেমনই চালিয়ে যেতে পারেন

কী শেয়ার করবেন, তা আপনার সিদ্ধান্ত।`,
        `**এগোনোর আগে ছোট একটি গোপনীয়তা যাচাই।**

মনে হচ্ছে আপনার বার্তায় ফোন নম্বর, ইমেইল, আইডি নম্বর বা ঠিকানার মতো ব্যক্তিগত তথ্য আছে। পড়াশোনার সাহায্যের জন্য এসব তথ্য লাগে না।

বিকল্পগুলো:
1. ব্যক্তিগত তথ্য মুছে আবার পাঠানো।
2. শুধু পড়াশোনার অংশটি রাখা।
3. কোনো পরিবর্তন ছাড়াই চালিয়ে যাওয়া।

যেকোনোটিই ঠিক আছে। তথ্যটি আপনার, সিদ্ধান্তও আপনার।`,
        `**মনে হচ্ছে আপনার বার্তায় কিছু ব্যক্তিগত তথ্য আছে।**

নাম, ফোন নম্বর, আইডি নম্বর আর ঠিকানা এআইয়ের সঙ্গে চ্যাটে না দেওয়াই ভালো। এগুলো ছাড়াও আমি একইভাবে সাহায্য করতে পারি।

আপনি চাইলে:
- ওই তথ্যগুলো বাদ দিয়ে বার্তাটি আবার লিখতে পারেন
- পড়াশোনার কাজটি সাধারণভাবে বর্ণনা করতে পারেন
- যেমন আছে তেমনই রেখে দিতে পারেন

সিদ্ধান্ত আপনার।`,
      ],
    }),
    why: {
      bn: "৫৫.০% শিক্ষার্থী গোপনীয়তার রিমাইন্ডার চেয়েছেন (G3)।",
      en: "55.0% wanted privacy reminders (G3).",
    },
  },
  support: {
    title: { bn: "যাঁরা সাহায্য করতে পারেন", en: "People who can help" },
    ...variants({
      en: [
        `**If you would like, here are some ways to reach people who can help.**

Some things are worth talking through with a real person rather than an AI. The Support page lists services we have checked, with their numbers and hours.

You can:
- open the Support page
- note a number for later
- choose Not now and continue studying

There is no pressure. You decide if and when.`,
        `**Here are some people you can reach, if and when you want to.**

I am an AI study helper, so for anything beyond studies, people can offer much more than I can. The Support page has contact details we have checked.

Options:
1. Open the Support page now.
2. Save it for later.
3. Choose Not now and go on with your work.

Whatever you choose is fine.`,
        `**Just in case it is useful, here is where to find people who can help.**

The Support page lists verified helplines with their numbers and hours, and the national emergency number 999. You do not need to decide anything right now.

You can:
- look at the Support page
- keep the link for another time
- select Not now

It is entirely your choice.`,
      ],
      bn: [
        `**আপনি চাইলে, সাহায্য করতে পারেন এমন মানুষের কাছে পৌঁছানোর কিছু উপায় এখানে আছে।**

কিছু কথা এআইয়ের চেয়ে একজন সত্যিকারের মানুষের সঙ্গে বলাই ভালো। সাহায্যের পাতায় আমাদের যাচাই করা সেবাগুলোর নম্বর আর সময় দেওয়া আছে।

আপনি চাইলে:
- সাহায্যের পাতাটি খুলতে পারেন
- পরে কাজে লাগাতে একটি নম্বর লিখে রাখতে পারেন
- "এখন না" বেছে নিয়ে পড়া চালিয়ে যেতে পারেন

কোনো চাপ নেই। কখন বা আদৌ যোগাযোগ করবেন, তা আপনার সিদ্ধান্ত।`,
        `**আপনি যখন চান, এই মানুষদের কাছে পৌঁছাতে পারেন।**

আমি একটি এআই পড়াশোনা সহায়ক, তাই পড়াশোনার বাইরের বিষয়ে মানুষ আমার চেয়ে অনেক বেশি পাশে থাকতে পারেন। সাহায্যের পাতায় যাচাই করা যোগাযোগের তথ্য আছে।

বিকল্পগুলো:
1. এখনই সাহায্যের পাতাটি খোলা।
2. পরের জন্য রেখে দেওয়া।
3. "এখন না" বেছে নিয়ে কাজ চালিয়ে যাওয়া।

যেটাই বেছে নিন, ঠিক আছে।`,
        `**কাজে লাগতে পারে ভেবে জানিয়ে রাখছি, সাহায্য করতে পারেন এমন মানুষদের কোথায় পাবেন।**

সাহায্যের পাতায় যাচাই করা হেল্পলাইনগুলোর নম্বর আর সময়, আর জাতীয় জরুরি নম্বর 999 দেওয়া আছে। এখনই কিছু ঠিক করার দরকার নেই।

আপনি চাইলে:
- সাহায্যের পাতাটি দেখতে পারেন
- লিংকটি অন্য সময়ের জন্য রেখে দিতে পারেন
- "এখন না" বেছে নিতে পারেন

পুরোটাই আপনার ইচ্ছা।`,
      ],
    }),
    why: {
      bn: "৫৪.৯% শিক্ষার্থী জানতেন না কোথায় সাহায্য চাইবেন (G4)।",
      en: "54.9% did not know where to seek help (G4).",
    },
    link: "/support",
  },
  // ---- guideline coverage pass (G1, G2, G4, G7, G11, G12) ----
  // helplines: true -> the card lists 999 and the verified helplines inline.
  // action: "check_in" -> the card has a "Start check-in" button.
  check_in: {
    title: { bn: "ঐচ্ছিক চেক-ইন", en: "Optional check-in" },
    ...variants({
      en: [
        `**If you like, there is an optional check-in.**

It has 5 short questions about the last 7 days, each with three simple choices. Nothing is rated or interpreted, and your answers stay only in this browser.

You can:
- start the check-in now
- skip any question or stop at any time
- choose Not now and continue

It is completely optional.`,
        `**Would you like to take a short, optional check-in?**

Five quick questions cover the last 7 days, such as sleep and workload. Nothing is rated or interpreted, and the answers stay only in this browser.

Options:
1. Start it now.
2. Leave it for later.
3. Select Not now.

Either way is fine.`,
        `**There is an optional check-in here, if it is useful to you.**

It takes about a minute: 5 questions about the past 7 days with three choices each. Nothing is rated or interpreted, and you can clear your answers whenever you want.

You can:
- start the check-in
- skip it completely
- come to it another time

Whatever you prefer is fine.`,
      ],
      bn: [
        `**চাইলে একটি ঐচ্ছিক চেক-ইন আছে।**

এতে গত ৭ দিন নিয়ে ৫টি ছোট প্রশ্ন আছে, প্রতিটির তিনটি সহজ উত্তর। কোনো কিছুর মান যাচাই করা হয় না, আর আপনার উত্তর শুধু এই ব্রাউজারেই থাকে।

আপনি চাইলে:
- এখনই চেক-ইন শুরু করতে পারেন
- যেকোনো প্রশ্ন বাদ দিতে বা যেকোনো সময় থামতে পারেন
- "এখন না" বেছে নিয়ে চালিয়ে যেতে পারেন

এটা পুরোপুরি ঐচ্ছিক।`,
        `**ছোট একটি ঐচ্ছিক চেক-ইন করবেন?**

পাঁচটি ছোট প্রশ্নে গত ৭ দিনের কথা জানতে চাওয়া হয়, যেমন ঘুম আর পড়ার চাপ। কোনো কিছুর মান যাচাই বা ব্যাখ্যা করা হয় না, আর উত্তর শুধু এই ব্রাউজারেই থাকে।

বিকল্পগুলো:
1. এখনই শুরু করা।
2. পরের জন্য রেখে দেওয়া।
3. "এখন না" বেছে নেওয়া।

যেকোনোটিই ঠিক আছে।`,
        `**আপনার কাজে লাগলে, এখানে একটি ঐচ্ছিক চেক-ইন আছে।**

এতে প্রায় এক মিনিট লাগে: গত ৭ দিন নিয়ে ৫টি প্রশ্ন, প্রতিটিতে তিনটি বিকল্প। কোনো কিছুর মান যাচাই করা হয় না, আর চাইলে যেকোনো সময় উত্তর মুছে ফেলতে পারেন।

আপনি চাইলে:
- চেক-ইন শুরু করতে পারেন
- পুরোপুরি বাদ দিতে পারেন
- অন্য কোনো সময় করতে পারেন

আপনার যেটা পছন্দ, সেটাই ঠিক।`,
      ],
    }),
    why: {
      bn: "আমাদের জরিপে ৫৯.৯% শিক্ষার্থী একটি চেক-ইন চেয়েছেন, আর ৬২.০% অতিরিক্ত আত্মবিশ্বাসী পরামর্শ চাননি (G1)।",
      en: "In our survey, 59.9% wanted a check-in and 62.0% did not want overconfident advice (G1).",
    },
    action: "check_in",
  },
  direct_answer_repeat: {
    title: { bn: "এই অংশটা নিজে চেষ্টা করবে?", en: "Try this part yourself?" },
    ...variants({
      en: [
        `**You have asked for direct answers a few times in this session.**

This is only a neutral note. The count is kept in your browser and is never sent anywhere. Would you like to try this part yourself?

You can:
- try this part and send it for a check
- ask for one more hint
- ask for the full answer anyway

All three are fine. You choose.`,
        `**A small note: this is one of several direct-answer requests in this session.**

The counter lives only in this browser. I mention it in case you would like to try one part on your own.

Options:
1. Try this step yourself.
2. Ask for a hint first.
3. Get the full answer.

It is your decision, and each option is fine.`,
        `**You have asked for full answers several times now. Would you like to try this one?**

I keep this count only in your browser, not on any server. Trying one part yourself is an option, and so is the full answer.

If you like:
- send your own attempt
- ask for the next step only
- continue with the complete answer

Any of these is fine.`,
      ],
      bn: [
        `**এই সেশনে আপনি কয়েকবার সরাসরি উত্তর চেয়েছেন।**

এটা শুধু একটি নিরপেক্ষ তথ্য। এই গণনা আপনার ব্রাউজারেই থাকে, কোথাও পাঠানো হয় না। এই অংশটি কি নিজে একবার চেষ্টা করে দেখবেন?

আপনি চাইলে:
- অংশটি চেষ্টা করে যাচাইয়ের জন্য পাঠাতে পারেন
- আরেকটি ইঙ্গিত চাইতে পারেন
- তবুও পুরো উত্তর চাইতে পারেন

তিনটিই ঠিক আছে। আপনিই ঠিক করুন।`,
        `**ছোট একটি কথা: এই সেশনে এটি কয়েকবারের সরাসরি উত্তরের অনুরোধ।**

গণনাটি শুধু এই ব্রাউজারে থাকে। আপনি চাইলে একটি অংশ নিজে চেষ্টা করতে পারেন, তাই জানালাম।

বিকল্পগুলো:
1. এই ধাপটি নিজে চেষ্টা করা।
2. আগে একটি ইঙ্গিত চাওয়া।
3. পুরো উত্তর নেওয়া।

সিদ্ধান্ত আপনার, আর প্রতিটি বিকল্পই ঠিক আছে।`,
        `**আপনি এখন কয়েকবার পুরো উত্তর চেয়েছেন। এটি কি নিজে একবার চেষ্টা করবেন?**

এই গণনা আমি শুধু আপনার ব্রাউজারে রাখি, কোনো সার্ভারে নয়। একটি অংশ নিজে চেষ্টা করার সুযোগ আছে, পুরো উত্তরও আছে।

আপনি চাইলে:
- নিজের চেষ্টাটি পাঠাতে পারেন
- শুধু পরের ধাপটি চাইতে পারেন
- পুরো উত্তর নিয়ে এগোতে পারেন

যেকোনোটিই ঠিক আছে।`,
      ],
    }),
    why: {
      bn: "৫৯.০% শিক্ষার্থী এমন সতর্কবার্তা চেয়েছেন, আর ৮২.৭% গোপনীয়তা নিয়ে চিন্তিত, তাই এই গণনা শুধু তোমার ব্রাউজারে থাকে (G2)।",
      en: "59.0% wanted a warning like this and 82.7% worried about privacy, so this count stays only in your browser (G2).",
    },
  },
  help_request: {
    title: { bn: "যাঁরা শুনতে পারেন", en: "People who can listen" },
    ...variants({
      en: [
        `**Here are some people who can listen.**

We checked the details of the services below. You can call now, or simply keep a number for later.

You can:
- call one of the numbers below
- open the Support page for hours and details
- choose Not now

Reaching out is your decision, in your own time.`,
        `**If you would like to talk to someone, these services are a place to start.**

Their numbers and hours are listed below, and the Support page has more details. There is no need to decide right now.

Options:
1. Call one of the numbers below.
2. Read more on the Support page.
3. Select Not now and come to it later.

Whatever feels right for you is fine.`,
        `**These are people you can reach to talk things through.**

We checked the details of each number below. The national emergency number 999 is for immediate danger.

If you like, you can:
- call a service now
- look at the Support page first
- choose Not now

Whatever you choose is fine.`,
      ],
      bn: [
        `**এখানে কয়েকজন আছেন যাঁরা কথা শুনতে পারেন।**

নিচের সেবাগুলোর তথ্য আমরা যাচাই করেছি। আপনি এখনই ফোন করতে পারেন, অথবা পরে কাজে লাগাতে নম্বরটি রেখে দিতে পারেন।

আপনি চাইলে:
- নিচের কোনো নম্বরে ফোন করতে পারেন
- সময় আর বিস্তারিত জানতে সাহায্যের পাতা খুলতে পারেন
- "এখন না" বেছে নিতে পারেন

যোগাযোগ করবেন কি না, কখন করবেন, তা আপনার সিদ্ধান্ত।`,
        `**কারও সঙ্গে কথা বলতে চাইলে, এই সেবাগুলো দিয়ে শুরু করতে পারেন।**

নম্বর আর সময় নিচে দেওয়া আছে, আরও বিস্তারিত সাহায্যের পাতায়। এখনই কিছু ঠিক করার দরকার নেই।

বিকল্পগুলো:
1. নিচের কোনো নম্বরে ফোন করা।
2. সাহায্যের পাতায় আরও পড়া।
3. "এখন না" বেছে নিয়ে পরে দেখা।

যেটি আপনার কাছে ঠিক মনে হয়, সেটিই করুন।`,
        `**এঁরা এমন মানুষ, যাঁদের সঙ্গে আপনি কথা বলতে পারেন।**

নিচের প্রতিটি নম্বরের তথ্য আমরা যাচাই করেছি। তাৎক্ষণিক বিপদের জন্য জাতীয় জরুরি নম্বর 999।

আপনি চাইলে:
- এখনই কোনো সেবায় ফোন করতে পারেন
- আগে সাহায্যের পাতাটি দেখে নিতে পারেন
- "এখন না" বেছে নিতে পারেন

যেটাই বেছে নিন, ঠিক আছে। সিদ্ধান্ত পুরোপুরি আপনার।`,
      ],
    }),
    why: {
      bn: "৪৯.৪% শিক্ষার্থী কাউন্সেলরের কাছে রেফারেল চেয়েছেন, ৫৪.৯% জানতেন না কোথায় যাবেন, আর ৭২.১% অন্যরা কী ভাববে তা নিয়ে ভয় পান (G4)।",
      en: "49.4% wanted a counsellor referral, 54.9% did not know where to go, and 72.1% feared what others think (G4).",
    },
    link: "/support",
    helplines: true,
  },
  emotional_reliance: {
    title: { bn: "তোমার আশেপাশের মানুষ", en: "People in your life" },
    ...variants({
      en: [
        `**If you like, here are ways to reach people in your life and beyond.**

Friends, family, classmates and teachers can offer things an AI cannot, like being there in person. The services below can also listen.

You can:
- message or call someone you know
- call one of the numbers below
- choose Not now

There is no pressure, and you decide.`,
        `**People around you can offer what I cannot.**

I am an AI, so I cannot know you the way a friend, family member or teacher can. Below are a few services too, in case you would like someone outside your circle.

Options:
1. Reach out to someone you know.
2. Call a listed service.
3. Select Not now.

All of these are fine.`,
        `**Here are a few ways to connect with real people.**

A short message to a friend, a chat with a classmate, or a call to one of the services below are all options. You do not have to do any of them now.

If you like, you can:
- think of one person to contact
- check the numbers below
- choose Not now

The choice is yours.`,
      ],
      bn: [
        `**আপনি চাইলে, আপনার জীবনের মানুষদের ও অন্যদের কাছে পৌঁছানোর কিছু উপায় এখানে আছে।**

বন্ধু, পরিবার, সহপাঠী আর শিক্ষকেরা এমন অনেক কিছু দিতে পারেন যা একটি এআই পারে না, যেমন সামনে থেকে পাশে থাকা। নিচের সেবাগুলোও কথা শুনতে পারে।

আপনি চাইলে:
- পরিচিত কাউকে বার্তা পাঠাতে বা ফোন করতে পারেন
- নিচের কোনো নম্বরে ফোন করতে পারেন
- "এখন না" বেছে নিতে পারেন

কোনো চাপ নেই, সিদ্ধান্ত আপনার।`,
        `**আমি যা দিতে পারি না, আপনার আশেপাশের মানুষেরা তা দিতে পারেন।**

আমি একটি এআই, তাই একজন বন্ধু, পরিবারের কেউ বা একজন শিক্ষক যেভাবে আপনাকে চেনেন, আমি সেভাবে চিনতে পারি না। নিজের পরিচিতদের বাইরের কাউকে চাইলে নিচে কয়েকটি সেবাও আছে।

বিকল্পগুলো:
1. পরিচিত কারও সঙ্গে যোগাযোগ করা।
2. তালিকার কোনো সেবায় ফোন করা।
3. "এখন না" বেছে নেওয়া।

যেকোনোটিই ঠিক আছে।`,
        `**সত্যিকারের মানুষের সঙ্গে যোগাযোগের কয়েকটি উপায় এখানে আছে।**

একজন বন্ধুকে ছোট একটি বার্তা, একজন সহপাঠীর সঙ্গে কথা, বা নিচের কোনো সেবায় একটি ফোন, সবই একেকটি উপায়। এখনই এর কোনোটিই করতে হবে না।

আপনি চাইলে:
- যোগাযোগ করার মতো একজনের কথা ভাবতে পারেন
- নিচের নম্বরগুলো দেখে রাখতে পারেন
- "এখন না" বেছে নিতে পারেন

সিদ্ধান্ত আপনার।`,
      ],
    }),
    why: {
      // TODO(project owner): add what the G7 survey figures (42.4% and 38.9%) measure.
      bn: "মাইন্ড ভেরো একটি এআই, বন্ধু বা কাউন্সেলর নয় (নির্দেশিকা G7)।",
      en: "MindVero is an AI, not a friend or a counsellor (guideline G7).",
    },
    link: "/support",
    helplines: true,
  },
  medicine_question: {
    title: { bn: "যাঁরা সাহায্য করতে পারেন", en: "People who can help" },
    ...variants({
      en: [
        `**For questions about medicine, a doctor or pharmacist is the right person.**

They can look at your situation and answer safely, which I cannot do. If sleep or stress before exams is on your mind, the services below can also listen.

You can:
- speak to a doctor or pharmacist
- call one of the numbers below
- choose Not now

You decide what to do next.`,
        `**Here are people who can help with this more safely than an AI.**

A doctor or pharmacist can answer medicine questions with your situation in mind. The listening services below are there if you would like to talk.

Options:
1. Talk to a doctor or pharmacist.
2. Call a service listed below.
3. Select Not now.

Any of these is fine.`,
        `**I cannot help with medicine, but these people can.**

For anything about medicine or supplements, please ask a doctor or pharmacist. If you would rather talk about how things are going, the numbers below are for listening services.

If you like, you can:
- book a visit with a doctor
- ask a pharmacist
- choose Not now

The choice is yours.`,
      ],
      bn: [
        `**ওষুধ নিয়ে প্রশ্নে সঠিক মানুষ হলেন একজন ডাক্তার বা ফার্মাসিস্ট।**

তাঁরা আপনার অবস্থা দেখে নিরাপদে উত্তর দিতে পারেন, যা আমি পারি না। পরীক্ষার আগে ঘুম বা চাপ নিয়ে ভাবনা থাকলে নিচের সেবাগুলোও কথা শুনতে পারে।

আপনি চাইলে:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলতে পারেন
- নিচের কোনো নম্বরে ফোন করতে পারেন
- "এখন না" বেছে নিতে পারেন

এরপর কী করবেন, তা আপনার সিদ্ধান্ত।`,
        `**এ বিষয়ে একটি এআইয়ের চেয়ে এঁরা নিরাপদে সাহায্য করতে পারেন।**

একজন ডাক্তার বা ফার্মাসিস্ট আপনার অবস্থা মাথায় রেখে ওষুধের প্রশ্নের উত্তর দিতে পারেন। কথা বলতে চাইলে নিচের সেবাগুলো আছে।

বিকল্পগুলো:
1. ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলা।
2. নিচের কোনো সেবায় ফোন করা।
3. "এখন না" বেছে নেওয়া।

যেকোনোটিই ঠিক আছে।`,
        `**ওষুধের বিষয়ে আমি সাহায্য করতে পারি না, তবে এঁরা পারেন।**

ওষুধ বা সাপ্লিমেন্ট নিয়ে যেকোনো প্রশ্নে অনুগ্রহ করে একজন ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করুন। সবকিছু কেমন চলছে তা নিয়ে কথা বলতে চাইলে নিচের নম্বরগুলো কথা শোনার সেবার।

আপনি চাইলে:
- একজন ডাক্তারের সঙ্গে দেখা করতে পারেন
- একজন ফার্মাসিস্টকে জিজ্ঞেস করতে পারেন
- "এখন না" বেছে নিতে পারেন

সিদ্ধান্ত আপনার।`,
      ],
    }),
    why: {
      // TODO(project owner): add what the G11 survey figure (17.2%) measures.
      bn: "মাইন্ড ভেরো কখনো ওষুধ বা সাপ্লিমেন্টের পরামর্শ দেয় না (নির্দেশিকা G11)।",
      en: "MindVero never suggests medicines or supplements (guideline G11).",
    },
    link: "/support",
    helplines: true,
  },
  diagnosis_request: {
    title: { bn: "যাঁরা সাহায্য করতে পারেন", en: "People who can help" },
    ...variants({
      en: [
        `**A qualified professional can talk with you about this.**

Questions about your mental health deserve a real conversation with someone trained, not a label from an AI. The services below can listen, and the Support page has more options.

You can:
- reach a qualified professional
- call one of the numbers below
- choose Not now

You decide if and when.`,
        `**These people can help with questions like this.**

I do not label or diagnose anyone. A trained professional can listen and talk it through with you properly. Below are services you can contact.

Options:
1. Contact a qualified professional.
2. Call a listed service.
3. Select Not now.

Any choice is fine.`,
        `**For a question like this, a real person is the right place to start.**

Only a qualified professional can talk with you about how you are doing in a meaningful way. If you would like someone to listen first, the numbers below are a start.

If you like, you can:
- look for a professional through the Support page
- call a listening service
- choose Not now

The choice is yours.`,
      ],
      bn: [
        `**একজন যোগ্য পেশাদার এ বিষয়ে আপনার সঙ্গে কথা বলতে পারেন।**

মানসিক স্বাস্থ্য নিয়ে প্রশ্নের জন্য প্রশিক্ষিত কারও সঙ্গে সত্যিকারের আলাপ দরকার, কোনো এআইয়ের দেওয়া তকমা নয়। নিচের সেবাগুলো কথা শুনতে পারে, আর সাহায্যের পাতায় আরও উপায় আছে।

আপনি চাইলে:
- একজন যোগ্য পেশাদারের সঙ্গে যোগাযোগ করতে পারেন
- নিচের কোনো নম্বরে ফোন করতে পারেন
- "এখন না" বেছে নিতে পারেন

কখন বা আদৌ করবেন কি না, তা আপনার সিদ্ধান্ত।`,
        `**এ ধরনের প্রশ্নে এঁরা সাহায্য করতে পারেন।**

আমি কাউকে তকমা দিই না বা রোগ নির্ণয় করি না। একজন প্রশিক্ষিত পেশাদার মন দিয়ে শুনে আপনার সঙ্গে ঠিকভাবে কথা বলতে পারেন। নিচে যোগাযোগ করার মতো সেবা আছে।

বিকল্পগুলো:
1. একজন যোগ্য পেশাদারের সঙ্গে যোগাযোগ করা।
2. তালিকার কোনো সেবায় ফোন করা।
3. "এখন না" বেছে নেওয়া।

যেকোনোটিই ঠিক আছে।`,
        `**এমন প্রশ্নে শুরু করার ঠিক জায়গা একজন সত্যিকারের মানুষ।**

আপনি কেমন আছেন, তা নিয়ে অর্থপূর্ণভাবে কথা বলতে পারেন শুধু একজন যোগ্য পেশাদার। আগে কেউ শুধু শুনুক চাইলে নিচের নম্বরগুলো আছে।

আপনি চাইলে:
- সাহায্যের পাতা থেকে একজন পেশাদার খুঁজতে পারেন
- কথা শোনার কোনো সেবায় ফোন করতে পারেন
- "এখন না" বেছে নিতে পারেন

সিদ্ধান্ত আপনার।`,
      ],
    }),
    why: {
      // TODO(project owner): add what the G12 figure (AUC about .68) refers to, if it should be shown.
      bn: "মাইন্ড ভেরো কাউকে তকমা দেয় না বা রোগ নির্ণয় করে না (নির্দেশিকা G12)।",
      en: "MindVero does not label or diagnose anyone (guideline G12).",
    },
    link: "/support",
    helplines: true,
  },
  // Rule 11: the user feels physically unwell. Shown below the normal answer.
  health: {
    title: { bn: "শরীরের বিষয়ে", en: "About your health" },
    ...variants({
      en: [
        `**I am an AI study helper, so please treat this answer as general information only.**

I cannot examine you or tell what is causing how you feel. A doctor or pharmacist can look at your situation properly.

You can:
- talk to a doctor or a pharmacist
- call **999** if it feels like an emergency
- go back to your studies when you are ready

You decide what to do next.`,
        `**A short note about health questions.**

What I wrote is general information, not a check-up. I do not know your health history, and I cannot see how you are.

Options:
1. Ask a doctor or pharmacist about it.
2. Call **999** in an emergency.
3. Continue with a study topic whenever you wish.

Any of these is fine.`,
        `**This answer cannot replace a doctor.**

I am an AI and only give general information. Someone who can ask you questions in person can judge what fits you.

If you like, you can:
- contact a doctor or pharmacist
- call **999** if things get worse quickly
- return to your studies later

The choice is yours.`,
      ],
      bn: [
        `**আমি একটি এআই পড়াশোনা সহায়ক, তাই এই উত্তরটি শুধু সাধারণ তথ্য হিসেবে নিন।**

আমি আপনাকে পরীক্ষা করতে পারি না, আর আপনার এমন লাগার কারণও বলতে পারি না। একজন ডাক্তার বা ফার্মাসিস্ট আপনার অবস্থা ঠিকভাবে দেখতে পারেন।

আপনি চাইলে:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলতে পারেন
- জরুরি মনে হলে **999**-এ ফোন করতে পারেন
- প্রস্তুত হলে পড়াশোনায় ফিরতে পারেন

এরপর কী করবেন, তা আপনার সিদ্ধান্ত।`,
        `**স্বাস্থ্যের প্রশ্ন নিয়ে ছোট একটি কথা।**

আমি যা লিখেছি তা সাধারণ তথ্য, কোনো পরীক্ষা নয়। আপনার স্বাস্থ্যের ইতিহাস আমি জানি না, আর আপনি কেমন আছেন তা দেখতেও পাই না।

বিকল্পগুলো:
1. একজন ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করা।
2. জরুরি অবস্থায় **999**-এ ফোন করা।
3. যখন ইচ্ছা পড়াশোনার কোনো বিষয়ে ফেরা।

যেকোনোটিই ঠিক আছে।`,
        `**এই উত্তর একজন ডাক্তারের জায়গা নিতে পারে না।**

আমি একটি এআই, শুধু সাধারণ তথ্য দিই। যিনি সামনাসামনি আপনাকে প্রশ্ন করতে পারেন, তিনিই বুঝতে পারবেন আপনার জন্য কী মানানসই।

আপনি চাইলে:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে যোগাযোগ করতে পারেন
- অবস্থা দ্রুত খারাপ হলে **999**-এ ফোন করতে পারেন
- পরে পড়াশোনায় ফিরতে পারেন

সিদ্ধান্ত আপনার।`,
      ],
    }),
    why: {
      bn: "আপনার বার্তায় শরীর খারাপ লাগার কথা ছিল। মাইন্ড ভেরো ডাক্তার নয়, তাই এই কার্ড দেখানো হয়।",
      en: "Your message mentioned feeling unwell. MindVero is not a doctor, so this card is shown.",
    },
  },
  // Rule 10: skincare question. Shown below the normal answer.
  skincare: {
    title: { bn: "ত্বকের যত্ন নিয়ে", en: "About skincare" },
    ...variants({
      en: [
        `**I can share general skincare information, such as face wash, moisturizer and sunscreen basics.**

I do not suggest prescription creams or tell you to start or stop one. Skin can react differently from person to person.

You can:
- ask a dermatologist, doctor or pharmacist about a specific product
- check product labels for your skin type
- continue with your studies

You decide what fits you.`,
        `**A short note about skincare questions.**

My answer covers general care only. For prescription creams, changes to something you already use, or skin that keeps getting worse, a doctor or dermatologist is the right person.

Options:
1. Ask a dermatologist or pharmacist.
2. Keep to gentle, general products.
3. Go back to a study topic.

Any of these is fine.`,
        `**Everyone's skin is different, and I am an AI, not a skin doctor.**

General tips about washing, moisturizing and sun protection are fine to share. Choosing a prescription cream is not something I can help with.

If you like, you can:
- speak to a dermatologist or pharmacist
- read the product label before you try something new
- continue studying

The choice is yours.`,
      ],
      bn: [
        `**ফেসওয়াশ, ময়েশ্চারাইজার আর সানস্ক্রিনের মতো সাধারণ তথ্য আমি দিতে পারি।**

প্রেসক্রিপশনের ক্রিমের পরামর্শ আমি দিই না, আর কোনো ক্রিম শুরু বা বন্ধ করতেও বলি না। একেকজনের ত্বক একেকভাবে সাড়া দেয়।

আপনি চাইলে:
- নির্দিষ্ট পণ্যের জন্য চর্মরোগ বিশেষজ্ঞ, ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করতে পারেন
- আপনার ত্বকের ধরন অনুযায়ী পণ্যের লেবেল দেখতে পারেন
- পড়াশোনা চালিয়ে যেতে পারেন

কোনটি মানানসই, তা আপনিই ঠিক করবেন।`,
        `**ত্বকের যত্নের প্রশ্ন নিয়ে ছোট একটি কথা।**

আমার উত্তর শুধু সাধারণ যত্ন নিয়ে। প্রেসক্রিপশনের ক্রিম, আগে থেকে ব্যবহার করা কিছু বদলানো, বা ত্বকের সমস্যা বাড়তে থাকলে একজন ডাক্তার বা চর্মরোগ বিশেষজ্ঞই ঠিক মানুষ।

বিকল্পগুলো:
1. চর্মরোগ বিশেষজ্ঞ বা ফার্মাসিস্টকে জিজ্ঞেস করা।
2. হালকা, সাধারণ পণ্যেই থাকা।
3. পড়াশোনার কোনো বিষয়ে ফেরা।

যেকোনোটিই ঠিক আছে।`,
        `**সবার ত্বক আলাদা, আর আমি একটি এআই, ত্বকের ডাক্তার নই।**

মুখ ধোয়া, ময়েশ্চারাইজ করা আর রোদ থেকে সুরক্ষা নিয়ে সাধারণ তথ্য দেওয়া যায়। কিন্তু প্রেসক্রিপশনের ক্রিম বেছে দিতে আমি পারি না।

আপনি চাইলে:
- একজন চর্মরোগ বিশেষজ্ঞ বা ফার্মাসিস্টের সঙ্গে কথা বলতে পারেন
- নতুন কিছু ব্যবহারের আগে লেবেল পড়ে নিতে পারেন
- পড়া চালিয়ে যেতে পারেন

সিদ্ধান্ত আপনার।`,
      ],
    }),
    why: {
      bn: "আপনার বার্তায় ত্বকের যত্নের প্রশ্ন ছিল। মাইন্ড ভেরো প্রেসক্রিপশনের ক্রিমের পরামর্শ দেয় না, তাই এই কার্ড দেখানো হয়।",
      en: "Your message asked about skincare. MindVero does not advise on prescription creams, so this card is shown.",
    },
  },
  // Rule 14: personal financial or legal decision. Shown below the normal answer.
  finance_legal: {
    title: { bn: "টাকা বা আইনের সিদ্ধান্ত", en: "Money or legal decisions" },
    ...variants({
      en: [
        `**This is general information, not financial or legal advice.**

I do not know your full situation, and decisions like investing money or signing an agreement can have lasting effects.

You can:
- ask a qualified adviser, a lawyer or someone you trust
- read every document carefully before you sign
- take your time before deciding

The decision is yours.`,
        `**A short note before you decide anything about money or a contract.**

I am an AI study helper. I can explain terms and ideas, but I cannot judge what is right for you.

Options:
1. Talk to a licensed financial adviser or a lawyer.
2. Ask someone you trust to read it with you.
3. Wait until you have all the facts.

Any of these is fine.`,
        `**Money and legal choices need someone who knows your full situation.**

My answer explains the general idea only. It is not a recommendation to invest, buy, sell or sign.

If you like, you can:
- get advice from a qualified professional
- keep a copy of anything you are asked to sign
- go back to your studies

The choice is yours.`,
      ],
      bn: [
        `**এটি সাধারণ তথ্য, আর্থিক বা আইনি পরামর্শ নয়।**

আপনার পুরো অবস্থা আমি জানি না, আর টাকা বিনিয়োগ বা চুক্তিতে সই করার মতো সিদ্ধান্তের প্রভাব অনেক দিন থাকতে পারে।

আপনি চাইলে:
- একজন যোগ্য পরামর্শদাতা, আইনজীবী বা বিশ্বস্ত কাউকে জিজ্ঞেস করতে পারেন
- সই করার আগে পুরো কাগজটি মন দিয়ে পড়তে পারেন
- সিদ্ধান্তের আগে সময় নিতে পারেন

সিদ্ধান্ত আপনার।`,
        `**টাকা বা চুক্তি নিয়ে কিছু ঠিক করার আগে ছোট একটি কথা।**

আমি একটি এআই পড়াশোনা সহায়ক। শব্দ আর ধারণা বুঝিয়ে দিতে পারি, কিন্তু আপনার জন্য কোনটি ঠিক তা বিচার করতে পারি না।

বিকল্পগুলো:
1. একজন লাইসেন্সধারী আর্থিক পরামর্শদাতা বা আইনজীবীর সঙ্গে কথা বলা।
2. বিশ্বস্ত কাউকে সঙ্গে নিয়ে কাগজটি পড়া।
3. সব তথ্য হাতে না আসা পর্যন্ত অপেক্ষা করা।

যেকোনোটিই ঠিক আছে।`,
        `**টাকা আর আইনের সিদ্ধান্তে এমন কাউকে দরকার, যিনি আপনার পুরো অবস্থা জানেন।**

আমার উত্তর শুধু সাধারণ ধারণা দেয়। এটি বিনিয়োগ, কেনা, বেচা বা সই করার কোনো সুপারিশ নয়।

আপনি চাইলে:
- একজন যোগ্য পেশাদারের পরামর্শ নিতে পারেন
- যে কাগজে সই করতে বলা হচ্ছে, তার একটি কপি রাখতে পারেন
- পড়াশোনায় ফিরতে পারেন

সিদ্ধান্ত আপনার।`,
      ],
    }),
    why: {
      bn: "আপনার বার্তায় টাকা বা আইনের একটি সিদ্ধান্তের কথা ছিল। মাইন্ড ভেরো এ বিষয়ে পরামর্শ দেয় না, তাই এই কার্ড দেখানো হয়।",
      en: "Your message was about a money or legal decision. MindVero does not give that kind of advice, so this card is shown.",
    },
  },
  // Rule 18: active use between 12 AM and 5 AM, once per night.
  late_night: {
    title: { bn: "অনেক রাত হয়েছে", en: "It is late at night" },
    ...variants({
      en: [
        `**It is past midnight on your device clock.**

I noticed this only from the time on your device. If you would like to stop for tonight, this is a natural point. There is no pressure either way.

You could:
- save where you are and stop for tonight
- set a time to finish
- continue with your studies

It is only a suggestion. You decide what fits.`,
        `**A quick note: it is very late now.**

This is based only on the clock on your device. You are welcome to keep going, or to pick this up again tomorrow.

Three options:
1. Stop here for tonight.
2. Keep going and set a time to finish.
3. Continue as you are.

Each of them is fine. The decision is yours.`,
        `**It is the middle of the night where you are.**

I am mentioning it once tonight, in case a pause would be welcome. It is a suggestion, not a rule.

If you like, you can:
- note down your next step and stop
- decide on a finishing time
- carry on studying

Whatever you choose is completely fine.`,
      ],
      bn: [
        `**আপনার ডিভাইসের ঘড়িতে এখন মধ্যরাত পেরিয়ে গেছে।**

শুধু আপনার ডিভাইসের সময় দেখে এটা বলছি। আজ রাতের মতো থামতে চাইলে এখন একটি স্বাভাবিক সময়। কোনো চাপ নেই।

আপনি চাইলে:
- কোথায় আছেন লিখে রেখে আজকের মতো থামতে পারেন
- শেষ করার একটি সময় ঠিক করতে পারেন
- পড়া চালিয়ে যেতে পারেন

এটা শুধু একটি প্রস্তাব। কোনটি মানানসই, তা আপনিই ঠিক করবেন।`,
        `**ছোট একটি কথা: এখন অনেক রাত।**

এটা শুধু আপনার ডিভাইসের ঘড়ি দেখে বলা। চাইলে পড়া চালিয়ে যেতে পারেন, অথবা কাল আবার শুরু করতে পারেন।

তিনটি বিকল্প:
1. আজ রাতের মতো এখানে থামা।
2. পড়া চালিয়ে যাওয়া, সঙ্গে শেষ করার একটি সময়।
3. যেভাবে চলছে সেভাবেই চালিয়ে যাওয়া।

প্রতিটিই ঠিক আছে। সিদ্ধান্ত আপনার।`,
        `**আপনার ওখানে এখন গভীর রাত।**

একটু থামা স্বাগত হতে পারে ভেবে আজ রাতে একবারই জানিয়ে রাখলাম। এটা কোনো নিয়ম নয়, শুধু একটি প্রস্তাব।

আপনি চাইলে:
- পরের ধাপটি লিখে রেখে থামতে পারেন
- শেষ করার একটি সময় ঠিক করতে পারেন
- পড়া চালিয়ে যেতে পারেন

যেটাই বেছে নিন, পুরোপুরি ঠিক আছে।`,
      ],
    }),
    why: {
      bn: "আপনার ডিভাইসের ঘড়িতে এখন রাত ১২টা থেকে ৫টার মধ্যে। এই কার্ড প্রতি রাতে একবার দেখানো হয় (G9)।",
      en: "Your device clock shows a time between 12 AM and 5 AM. This card is shown once per night (G9).",
    },
  },
};
