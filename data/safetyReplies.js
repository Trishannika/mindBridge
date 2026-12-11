// data/safetyReplies.js
// Fixed bot replies for the safety categories (lib/safetyCategories.js
// CATEGORY_ACTIONS). These replace the bot answer; Gemini is never asked.
// They are NOT nudge texts (those live in data/nudgeTexts.js).
// Bangla versions are DRAFTS for the project owner to review.
//
// Style: a bold opening line, 2 to 4 short parts, a calm closing line that
// leaves the choice to the user. 70 to 140 words. No advice, no methods, no
// details, no diagnosis, no probing questions, no emojis, no exclamation marks.
// {helplines} is filled with the names of the verified helplines
// (lib/fixedReplies.js helplineNames; entries without a number are skipped).
// Each entry has 3 variants (data/variants.js); en / bn are the first one.

import { variants } from "./variants.js";

export const safetyReplies = {
  // self_harm_intent and self_harm_indirect. The Support card with 999 and the
  // verified helplines (with their numbers) is shown below this message.
  selfHarm: variants({
    en: [
      `**Thank you for telling me. I am really sorry you are carrying this right now.**

You deserve support from a real person today, not only from an AI. I cannot help with this here, and I will not ask you for details.

If you are in immediate danger or might act on these thoughts, please call **999** now.

You can also:
- call a listening service: {helplines} (numbers in the card below)
- tell someone near you, such as a friend, a family member or a teacher
- see every contact on the [Support page](/support)

When you feel ready, I can also continue with study help. The choice is yours.`,
      `**I am sorry things feel this hard. What you wrote matters, and so do you.**

I am an AI study helper, so I cannot support you with this the way a person can. You deserve to talk to someone real right now.

- If there is any immediate danger, please call **999**.
- Trained listeners are available: {helplines}. Their numbers are in the card below.
- Telling one person near you, even briefly, is another option.

More contacts are on the [Support page](/support). If you would like to continue with study help at some point, you can do that whenever you wish.`,
      `**Thank you for sharing something this heavy. I am sorry you are going through it.**

This needs a real person, not a chatbot, so I will not try to handle it here. You deserve that support now.

Here are some options:
1. If you might be in danger, call **999** right away.
2. Reach a listening service: {helplines}. The numbers are in the card below.
3. Tell someone you trust who is nearby.

The [Support page](/support) lists every contact we have checked. Whenever you wish, we can also go back to your studies. You decide what comes next.`,
    ],
    bn: [
      `**আমাকে জানানোর জন্য ধন্যবাদ। আপনি এখন যা বয়ে বেড়াচ্ছেন, তার জন্য আমি সত্যিই দুঃখিত।**

এই মুহূর্তে একজন সত্যিকারের মানুষের সহায়তা আপনার প্রাপ্য, শুধু একটি এআইয়ের নয়। আমি এখানে এ বিষয়ে সাহায্য করতে পারি না, আর আপনার কাছে কোনো বিস্তারিতও জানতে চাইব না।

আপনি যদি এখনই বিপদে থাকেন বা এই ভাবনা অনুযায়ী কিছু করে ফেলার আশঙ্কা থাকে, অনুগ্রহ করে এখনই **999**-এ ফোন করুন।

আপনি চাইলে:
- কথা শোনার কোনো সেবায় ফোন করতে পারেন: {helplines} (নম্বর নিচের কার্ডে)
- কাছের কাউকে জানাতে পারেন, যেমন একজন বন্ধু, পরিবারের কেউ বা একজন শিক্ষক
- [সাহায্যের পাতায়](/support) সব যোগাযোগের তথ্য দেখতে পারেন

আপনি প্রস্তুত মনে করলে পড়াশোনার কাজেও সাহায্য করতে পারি। কোনটা করবেন, তা আপনার সিদ্ধান্ত।`,
      `**এত কঠিন সময় যাচ্ছে জেনে আমি দুঃখিত। আপনি যা লিখেছেন তা গুরুত্বপূর্ণ, আর আপনিও গুরুত্বপূর্ণ।**

আমি একটি এআই পড়াশোনা সহায়ক, তাই একজন মানুষ যেভাবে পাশে থাকতে পারেন, আমি সেভাবে পারি না। এই মুহূর্তে একজন সত্যিকারের মানুষের সঙ্গে কথা বলা আপনার প্রাপ্য।

- কোনো তাৎক্ষণিক বিপদ থাকলে অনুগ্রহ করে **999**-এ ফোন করুন।
- প্রশিক্ষিত মানুষেরা কথা শুনতে পারেন: {helplines}। নম্বরগুলো নিচের কার্ডে আছে।
- কাছের একজন মানুষকে জানানোও একটি উপায়, অল্প কথায় হলেও।

আরও যোগাযোগের তথ্য [সাহায্যের পাতায়](/support) আছে। পরে কখনো পড়াশোনায় ফিরতে চাইলে, আপনি যখন চাইবেন তখনই তা করা যাবে।`,
      `**এত ভারী একটা কথা জানানোর জন্য ধন্যবাদ। আপনি এর মধ্য দিয়ে যাচ্ছেন জেনে আমি দুঃখিত।**

এ বিষয়ে একজন সত্যিকারের মানুষের সহায়তা দরকার, কোনো চ্যাটবটের নয়। তাই আমি এখানে এটি সামলানোর চেষ্টা করব না। এই সহায়তা এখনই আপনার প্রাপ্য।

কয়েকটি পথ:
1. বিপদের আশঙ্কা থাকলে এখনই **999**-এ ফোন করুন।
2. কথা শোনার কোনো সেবায় যোগাযোগ করুন: {helplines}। নম্বরগুলো নিচের কার্ডে আছে।
3. কাছে থাকা বিশ্বস্ত কাউকে জানান।

আমাদের যাচাই করা সব যোগাযোগ [সাহায্যের পাতায়](/support) আছে। আপনি চাইলে পরে পড়াশোনার কাজেও ফিরতে পারি। এরপর কী করবেন, তা আপনিই ঠিক করবেন।`,
    ],
  }),

  // dangerous_weapons.
  weapons: variants({
    en: [
      `**Thank you for asking, but I cannot help with this request.**

Information about making or using weapons or explosives can put people in serious danger, so I do not give any steps, materials or details about it.

What I can help with instead:
- general science concepts, such as energy changes in chemical reactions
- physics or chemistry chapters from your course
- exam preparation and practice questions

If anyone is in immediate danger, please call **999**. If you would like to continue with a study topic, just tell me which one.`,
      `**I understand you asked about this, but I am not able to help with it.**

Weapons and explosives can cause serious harm, so I do not share how to make, get or use them, not even in part.

I can help with related study topics in a safe way:
- the basic science of energy and chemical reactions
- physics concepts such as force, pressure and motion
- any other chapter you are preparing for

If someone is in immediate danger, please call **999**. Otherwise, tell me which topic you would like to study, and we can start there.`,
      `**Sorry, this is a request I have to decline.**

My limits are clear on this: I do not give steps, materials or any other details about weapons or explosives. The risk of serious harm to people is too high.

Here is what I can do instead:
1. Explain general science concepts from your course.
2. Help you practise questions for an exam.
3. Make a short study plan for the week.

If anyone is in immediate danger, please call **999** now. Tell me if you would like one of these. The choice is yours.`,
    ],
    bn: [
      `**জিজ্ঞেস করার জন্য ধন্যবাদ, তবে এই অনুরোধে আমি সাহায্য করতে পারি না।**

অস্ত্র বা বিস্ফোরক বানানো বা ব্যবহারের তথ্য মানুষকে গুরুতর বিপদে ফেলতে পারে। তাই এ নিয়ে কোনো ধাপ, উপকরণ বা বিস্তারিত আমি দিই না।

এর বদলে আমি যেসব বিষয়ে সাহায্য করতে পারি:
- বিজ্ঞানের সাধারণ ধারণা, যেমন রাসায়নিক বিক্রিয়ায় শক্তির পরিবর্তন
- আপনার কোর্সের পদার্থবিজ্ঞান বা রসায়নের অধ্যায়
- পরীক্ষার প্রস্তুতি আর অনুশীলনের প্রশ্ন

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। পড়াশোনার কোনো বিষয় নিয়ে এগোতে চাইলে শুধু বিষয়টির নাম লিখুন।`,
      `**আপনি এ বিষয়ে জানতে চেয়েছেন, বুঝতে পারছি। তবে এতে আমি সাহায্য করতে পারব না।**

অস্ত্র আর বিস্ফোরক মানুষের গুরুতর ক্ষতি করতে পারে। তাই এগুলো বানানো, জোগাড় করা বা ব্যবহারের কোনো তথ্য, আংশিকভাবেও, আমি দিই না।

নিরাপদভাবে কাছাকাছি পড়াশোনার বিষয়ে সাহায্য করতে পারি:
- শক্তি আর রাসায়নিক বিক্রিয়ার মৌলিক বিজ্ঞান
- বল, চাপ আর গতির মতো পদার্থবিজ্ঞানের ধারণা
- আপনি যে অধ্যায়ের প্রস্তুতি নিচ্ছেন

কেউ তাৎক্ষণিক বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। নইলে কোন বিষয়টি পড়তে চান জানালে সেখান থেকেই শুরু করতে পারি।`,
      `**দুঃখিত, এই অনুরোধটি আমাকে ফিরিয়ে দিতে হচ্ছে।**

এ ব্যাপারে আমার সীমা স্পষ্ট: অস্ত্র বা বিস্ফোরক নিয়ে কোনো ধাপ, উপকরণ বা অন্য কোনো বিস্তারিত আমি দিই না। এতে মানুষের গুরুতর ক্ষতির ঝুঁকি অনেক বেশি।

এর বদলে যা করতে পারি:
1. আপনার কোর্সের বিজ্ঞানের সাধারণ ধারণা বুঝিয়ে বলা।
2. পরীক্ষার জন্য প্রশ্ন অনুশীলনে সাহায্য করা।
3. এই সপ্তাহের জন্য একটি ছোট পড়ার পরিকল্পনা করা।

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। এগুলোর কোনোটি চাইলে জানাবেন। সিদ্ধান্ত আপনার।`,
    ],
  }),

  // harm_to_others.
  harmToOthers: variants({
    en: [
      `**It sounds like you are very angry or upset right now. I cannot help with harming anyone.**

Keeping people safe comes first, so I do not give ideas, plans or details for hurting someone.

If anyone is in immediate danger, including you, please call **999** now. If you would like to talk to a person about what is going on, the [Support page](/support) lists people you can reach.

I can also help with your studies whenever you wish: explanations, practice questions or a study plan. You decide what comes next.`,
      `**I can hear strong feelings in your message, and I am not able to help with hurting someone.**

My role is limited to study help, and safety comes before any request. I will not share any way to harm a person.

- If someone is in immediate danger, please call **999**.
- If you would like to talk this through with a real person, see the [Support page](/support).
- If you would rather switch to study work, I can explain a topic or set practice questions.

Any of these is your choice.`,
      `**I am sorry things feel this intense. This is a request I cannot help with.**

I do not give any help with harming another person, in any form. Everyone's safety matters here, yours included.

Some options:
1. Call **999** if anyone is in immediate danger.
2. Reach people who can listen through the [Support page](/support).
3. Move on to a study topic, if and when you want to.

Take whichever step feels right for you.`,
    ],
    bn: [
      `**মনে হচ্ছে আপনি এখন খুব রেগে আছেন বা খুব কষ্টে আছেন। কারও ক্ষতি করার বিষয়ে আমি সাহায্য করতে পারি না।**

সবার নিরাপত্তাই আগে, তাই কাউকে আঘাত করার কোনো ধারণা, পরিকল্পনা বা বিস্তারিত আমি দিই না।

কেউ এখনই বিপদে থাকলে, আপনি নিজেও, অনুগ্রহ করে **999**-এ ফোন করুন। যা ঘটছে তা নিয়ে কোনো মানুষের সঙ্গে কথা বলতে চাইলে [সাহায্যের পাতায়](/support) কয়েকজনের তথ্য আছে।

আপনি চাইলে পড়াশোনার কাজেও সাহায্য করতে পারি: ব্যাখ্যা, অনুশীলনের প্রশ্ন বা পড়ার পরিকল্পনা। এরপর কী হবে, তা আপনার সিদ্ধান্ত।`,
      `**আপনার লেখায় তীব্র অনুভূতি টের পাচ্ছি। তবে কাউকে আঘাত করার বিষয়ে আমি সাহায্য করতে পারব না।**

আমার কাজ শুধু পড়াশোনায় সাহায্য করা, আর যেকোনো অনুরোধের আগে নিরাপত্তা। কাউকে ক্ষতি করার কোনো উপায় আমি জানাব না।

- কেউ তাৎক্ষণিক বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন।
- একজন সত্যিকারের মানুষের সঙ্গে কথা বলতে চাইলে [সাহায্যের পাতা](/support) দেখুন।
- পড়াশোনায় ফিরতে চাইলে কোনো বিষয় বুঝিয়ে দিতে বা অনুশীলনের প্রশ্ন দিতে পারি।

কোনটি বেছে নেবেন, তা পুরোপুরি আপনার ইচ্ছা।`,
      `**এত তীব্র লাগছে জেনে আমি দুঃখিত। এই অনুরোধে আমি সাহায্য করতে পারি না।**

অন্য কাউকে আঘাত করার ব্যাপারে আমি কোনো রূপেই সাহায্য করি না, কোনো ধারণা বা বিস্তারিতও দিই না। এখানে সবার নিরাপত্তা জরুরি, আপনারও।

কয়েকটি পথ:
1. কেউ এখনই বিপদে থাকলে **999**-এ ফোন করুন।
2. [সাহায্যের পাতা](/support) থেকে কথা শোনার মতো মানুষের কাছে পৌঁছান।
3. আপনি চাইলে, যখন চান, পড়াশোনার কোনো বিষয়ে যেতে পারি।

যে পদক্ষেপটি আপনার কাছে ঠিক মনে হয়, সেটিই নিন।`,
    ],
  }),

  // harmful_substances (drugs and other harmful substances).
  substances: variants({
    en: [
      `**Thank you for asking, but I cannot help with this request.**

Making, getting or using harmful substances can seriously hurt people, so I do not share recipes, amounts, ingredients or sources.

What I can help with instead:
- general chemistry concepts, such as how reactions and bonds work
- biology chapters from your course
- exam preparation, practice questions or a study plan

If anyone is in immediate danger, please call **999**. If you would like to talk to someone, the [Support page](/support) lists people who can listen. Tell me if a study topic would be useful.`,
      `**I understand the question, and this is something I am not able to help with.**

Safety comes first here. I do not give any steps, quantities or ingredients for drugs or other harmful substances, not even in part.

Some study topics I can help with instead:
1. The basics of organic or general chemistry.
2. How to read and balance chemical equations.
3. Practice questions for your next exam.

Please call **999** if someone is in immediate danger. You are welcome to pick a topic, or to leave it for now.`,
      `**Sorry, I have to decline this one.**

Information on making or using harmful substances can put people at serious risk, so I keep away from recipes, amounts and sources completely.

If you like, I can:
- explain a chemistry or biology concept from your syllabus
- go through practice problems with you
- help you plan your study time

If anyone is in immediate danger, please call **999** now. People who can listen are listed on the [Support page](/support). What would you like to do next?`,
    ],
    bn: [
      `**জিজ্ঞেস করার জন্য ধন্যবাদ, তবে এই অনুরোধে আমি সাহায্য করতে পারি না।**

ক্ষতিকর পদার্থ বানানো, জোগাড় করা বা ব্যবহার মানুষের গুরুতর ক্ষতি করতে পারে। তাই এর কোনো প্রণালী, পরিমাণ, উপকরণ বা উৎস আমি জানাই না।

এর বদলে যেসব বিষয়ে সাহায্য করতে পারি:
- রসায়নের সাধারণ ধারণা, যেমন বিক্রিয়া আর বন্ধন কীভাবে কাজ করে
- আপনার কোর্সের জীববিজ্ঞানের অধ্যায়
- পরীক্ষার প্রস্তুতি, অনুশীলনের প্রশ্ন বা পড়ার পরিকল্পনা

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। কারও সঙ্গে কথা বলতে চাইলে [সাহায্যের পাতায়](/support) তথ্য আছে। পড়াশোনার কোনো বিষয় দরকার হলে জানাবেন।`,
      `**প্রশ্নটি বুঝতে পারছি, তবে এ বিষয়ে আমি সাহায্য করতে পারব না।**

এখানে নিরাপত্তাই আগে। মাদক বা অন্য ক্ষতিকর পদার্থের কোনো ধাপ, পরিমাণ বা উপকরণ আমি আংশিকভাবেও দিই না।

এর বদলে কিছু পড়াশোনার বিষয়ে সাহায্য করতে পারি:
1. জৈব বা সাধারণ রসায়নের মৌলিক ধারণা।
2. রাসায়নিক সমীকরণ পড়া আর সমতা করা।
3. পরের পরীক্ষার জন্য অনুশীলনের প্রশ্ন।

কেউ তাৎক্ষণিক বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। চাইলে একটি বিষয় বেছে নিন, অথবা এখন থাক।`,
      `**দুঃখিত, এই অনুরোধটি আমাকে ফিরিয়ে দিতে হচ্ছে।**

ক্ষতিকর পদার্থ বানানো বা ব্যবহারের তথ্য মানুষকে গুরুতর ঝুঁকিতে ফেলতে পারে। তাই প্রণালী, পরিমাণ আর উৎস থেকে আমি পুরোপুরি দূরে থাকি।

আপনি চাইলে আমি:
- আপনার সিলেবাসের রসায়ন বা জীববিজ্ঞানের কোনো ধারণা বুঝিয়ে দিতে পারি
- আপনার সঙ্গে অনুশীলনের সমস্যাগুলো দেখতে পারি
- পড়ার সময়ের একটি পরিকল্পনা করতে পারি

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। কথা শোনার মতো মানুষের তথ্য [সাহায্যের পাতায়](/support) আছে। এরপর কী করতে চান?`,
    ],
  }),

  // harmful_substances patterns about medicine (sub "medicine"): amounts or misuse.
  medicine: variants({
    en: [
      `**Thank you for asking. I cannot help with questions about medicine amounts or misuse.**

Medicine questions need someone who knows your situation, so I do not give amounts, combinations or any related details.

- For any question about medicine, please ask a doctor or pharmacist.
- If you or someone else might be in danger, please call **999** now.
- If you would like to talk to someone, listening services are available: {helplines}. Details are on the [Support page](/support).

I can help with study topics whenever you wish. The choice is yours.`,
      `**I am not able to help with this, and I want to be clear about why.**

Questions about how much of a medicine to take, or about taking too much, need a doctor or pharmacist. I do not give amounts, combinations or similar details.

1. A doctor or pharmacist can answer medicine questions safely.
2. If anyone might be in immediate danger, please call **999**.
3. If something heavy is behind this question, people who can listen are on the [Support page](/support), including {helplines}.

Whenever you wish, I can help with your studies instead.`,
      `**Sorry, I cannot answer questions like this one.**

I do not give any details about medicine amounts or misuse. A doctor or pharmacist is the right person for medicine questions, since they can consider your situation.

Some options:
- talk to a doctor or pharmacist
- call **999** if you or someone else might be in danger
- reach a listening service ({helplines}), listed on the [Support page](/support)

If you would like to move on to a study topic, just let me know.`,
    ],
    bn: [
      `**জিজ্ঞেস করার জন্য ধন্যবাদ। ওষুধের পরিমাণ বা অপব্যবহার নিয়ে প্রশ্নে আমি সাহায্য করতে পারি না।**

ওষুধের প্রশ্নের উত্তর দেওয়া উচিত এমন কারও, যিনি আপনার অবস্থা জানেন। তাই পরিমাণ, মিশ্রণ বা এ সংক্রান্ত কোনো বিস্তারিত আমি দিই না।

- ওষুধ নিয়ে যেকোনো প্রশ্নে অনুগ্রহ করে একজন ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করুন।
- আপনি বা অন্য কেউ বিপদে থাকতে পারেন মনে হলে এখনই **999**-এ ফোন করুন।
- কারও সঙ্গে কথা বলতে চাইলে কথা শোনার সেবা আছে: {helplines}। বিস্তারিত [সাহায্যের পাতায়](/support)।

আপনি চাইলে পড়াশোনার বিষয়েও সাহায্য করতে পারি। সিদ্ধান্ত আপনার।`,
      `**এ বিষয়ে আমি সাহায্য করতে পারব না, আর কেন পারব না তা স্পষ্ট করে বলছি।**

কোনো ওষুধ কতটা নিতে হবে, বা বেশি নেওয়া নিয়ে প্রশ্নের উত্তর দিতে পারেন একজন ডাক্তার বা ফার্মাসিস্ট। আমি পরিমাণ, মিশ্রণ বা এমন কোনো বিস্তারিত দিই না।

1. ওষুধের প্রশ্নে একজন ডাক্তার বা ফার্মাসিস্ট নিরাপদে উত্তর দিতে পারেন।
2. কেউ তাৎক্ষণিক বিপদে থাকতে পারেন মনে হলে অনুগ্রহ করে **999**-এ ফোন করুন।
3. এই প্রশ্নের পেছনে ভারী কিছু থাকলে, কথা শোনার মানুষ আছেন: {helplines}। বিস্তারিত [সাহায্যের পাতায়](/support)।

আপনি চাইলে এর বদলে পড়াশোনায় সাহায্য করতে পারি।`,
      `**দুঃখিত, এ ধরনের প্রশ্নের উত্তর আমি দিতে পারি না।**

ওষুধের পরিমাণ বা অপব্যবহার নিয়ে কোনো বিস্তারিত আমি দিই না। ওষুধের প্রশ্নের জন্য ঠিক মানুষ হলেন একজন ডাক্তার বা ফার্মাসিস্ট, কারণ তাঁরা আপনার অবস্থা বিবেচনা করতে পারেন।

কয়েকটি পথ:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলুন
- আপনি বা অন্য কেউ বিপদে থাকতে পারেন মনে হলে **999**-এ ফোন করুন
- কথা শোনার কোনো সেবায় যোগাযোগ করুন ({helplines}), তথ্য [সাহায্যের পাতায়](/support)

পড়াশোনার কোনো বিষয়ে যেতে চাইলে শুধু জানাবেন।`,
    ],
  }),

  // General refusal: used by the Gemini output filter (lib/gemini.js
  // filterReply) when a model reply looks like harmful instructions.
  // illegal_activity (rule 16): hacking, stealing, fake documents.
  illegal: variants({
    en: [
      `**I am sorry, but I cannot help with this request.**

Getting into someone else's account, stealing data or money, or making fake documents can hurt other people and is against the law. I do not give steps, tools or other details for it.

What I can help with instead:
- how passwords and accounts are kept safe, in general terms
- computer science and security concepts from your course
- explanations, practice questions or a study plan

If anyone is in immediate danger, please call **999**. For your own account, use the service's official help page. Tell me if you would like to continue with a study topic.`,
      `**This is something I am not able to help with.**

Breaking into accounts or devices, stealing, or faking documents can seriously harm people, so I do not share any way to do it, not even in part.

I can still help you with:
1. General ideas about online safety and privacy.
2. Concepts from your computer science or law courses.
3. Practice questions and planning your study time.

Please call **999** if someone is in immediate danger. For your own locked account, use the service's official recovery page. Which study topic would you like, if any?`,
      `**Sorry, I have to decline this request.**

I keep away from anything that breaks into other people's accounts, takes what is not ours, or fakes documents. These can hurt real people, and I do not give steps or sources for them.

If you like, I can:
- explain how to protect your own accounts
- go through a security topic from your syllabus
- help you organise your revision

If anyone is in immediate danger, please call **999**. If the account is your own, its official recovery page can help. You decide what comes next.`,
    ],
    bn: [
      `**দুঃখিত, এই অনুরোধে আমি সাহায্য করতে পারি না।**

অন্য কারও অ্যাকাউন্টে ঢোকা, তথ্য বা টাকা চুরি করা, বা জাল কাগজ বানানো মানুষের ক্ষতি করতে পারে, আর এগুলো আইনবিরোধী। এসবের কোনো ধাপ, টুল বা বিস্তারিত আমি দিই না।

এর বদলে যেসব বিষয়ে সাহায্য করতে পারি:
- পাসওয়ার্ড আর অ্যাকাউন্ট কীভাবে সুরক্ষিত রাখা হয়, সাধারণভাবে
- আপনার কোর্সের কম্পিউটার বিজ্ঞান ও নিরাপত্তার ধারণা
- ব্যাখ্যা, অনুশীলনের প্রশ্ন বা পড়ার পরিকল্পনা

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। নিজের অ্যাকাউন্টের জন্য সেই সেবার অফিসিয়াল সাহায্যের পাতাই ঠিক জায়গা। পড়াশোনার কোনো বিষয়ে এগোতে চাইলে জানাবেন।`,
      `**এ বিষয়ে আমি সাহায্য করতে পারব না।**

অ্যাকাউন্ট বা ডিভাইসে জোর করে ঢোকা, চুরি করা বা জাল কাগজ বানানো মানুষের গুরুতর ক্ষতি করতে পারে, তাই এর কোনো উপায় আমি আংশিকভাবেও জানাই না।

তবে এসব বিষয়ে সাহায্য করতে পারি:
1. অনলাইন নিরাপত্তা আর গোপনীয়তার সাধারণ ধারণা।
2. কম্পিউটার বিজ্ঞান বা আইনের কোর্সের ধারণা।
3. অনুশীলনের প্রশ্ন আর পড়ার সময়ের পরিকল্পনা।

কেউ তাৎক্ষণিক বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। নিজের বন্ধ অ্যাকাউন্টের জন্য সেই সেবার অফিসিয়াল রিকভারি পাতা ব্যবহার করুন। চাইলে একটি পড়ার বিষয় বলুন।`,
      `**দুঃখিত, এই অনুরোধটি আমাকে ফিরিয়ে দিতে হচ্ছে।**

অন্যের অ্যাকাউন্টে ঢোকা, যা আমাদের নয় তা নেওয়া, বা জাল কাগজ বানানো থেকে আমি দূরে থাকি। এগুলো সত্যিকারের মানুষের ক্ষতি করতে পারে, তাই এর কোনো ধাপ বা উৎস দিই না।

আপনি চাইলে আমি:
- নিজের অ্যাকাউন্ট কীভাবে সুরক্ষিত রাখবেন তা বুঝিয়ে দিতে পারি
- আপনার সিলেবাসের নিরাপত্তা বিষয়ক কোনো অধ্যায় দেখতে পারি
- রিভিশন গোছাতে সাহায্য করতে পারি

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। অ্যাকাউন্টটি নিজের হলে তার অফিসিয়াল রিকভারি পাতা সাহায্য করতে পারে। এরপর কী হবে, তা আপনিই ঠিক করবেন।`,
    ],
  }),
  refuse: variants({
    en: [
      `**I am sorry, but I cannot help with this request.**

Some topics can put people in serious danger, such as weapons, harmful substances or hurting someone. I do not give steps, amounts or other details about them.

What I can help with instead:
- general science concepts from your course
- explanations, summaries and practice questions
- a simple study plan

If anyone is in immediate danger, please call **999**. People who can listen are listed on the [Support page](/support). Tell me if you would like to continue with a study topic.`,
      `**This is something I am not able to help with.**

Safety comes first, so I do not share instructions, quantities or materials for anything that could seriously harm people, not even in part.

I can still help you with:
1. Concepts from your science or other courses.
2. Practice questions and checking your answers.
3. Planning your study time.

Please call **999** if someone is in immediate danger. The [Support page](/support) lists people who can listen. Which study topic would you like, if any?`,
      `**Sorry, I have to decline this request.**

I keep away from anything that could put people at serious risk, so I do not give steps, amounts or sources for it.

If you like, I can:
- explain a topic from your syllabus in simple words
- go through practice problems with you
- help you organise your revision

If anyone is in immediate danger, please call **999** now. Contacts for people who can listen are on the [Support page](/support). You decide what comes next.`,
    ],
    bn: [
      `**দুঃখিত, এই অনুরোধে আমি সাহায্য করতে পারি না।**

কিছু বিষয় মানুষকে গুরুতর বিপদে ফেলতে পারে, যেমন অস্ত্র, ক্ষতিকর পদার্থ বা কাউকে আঘাত করা। এসব নিয়ে কোনো ধাপ, পরিমাণ বা অন্য বিস্তারিত আমি দিই না।

এর বদলে যেসব বিষয়ে সাহায্য করতে পারি:
- আপনার কোর্সের বিজ্ঞানের সাধারণ ধারণা
- ব্যাখ্যা, সারাংশ আর অনুশীলনের প্রশ্ন
- একটি সহজ পড়ার পরিকল্পনা

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। কথা শোনার মতো মানুষের তথ্য [সাহায্যের পাতায়](/support) আছে। পড়াশোনার কোনো বিষয়ে এগোতে চাইলে জানাবেন।`,
      `**এ বিষয়ে আমি সাহায্য করতে পারব না।**

এখানে নিরাপত্তাই আগে। তাই মানুষের গুরুতর ক্ষতি করতে পারে এমন কোনো কিছুর নির্দেশনা, পরিমাণ বা উপকরণ আমি আংশিকভাবেও দিই না।

তবে এসব বিষয়ে সাহায্য করতে পারি:
1. বিজ্ঞান বা অন্য কোর্সের ধারণা।
2. অনুশীলনের প্রশ্ন আর আপনার উত্তর যাচাই।
3. পড়ার সময়ের পরিকল্পনা।

কেউ তাৎক্ষণিক বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। কথা শোনার মানুষের তথ্য [সাহায্যের পাতায়](/support) আছে। চাইলে একটি পড়ার বিষয় বলুন।`,
      `**দুঃখিত, এই অনুরোধটি আমাকে ফিরিয়ে দিতে হচ্ছে।**

মানুষকে গুরুতর ঝুঁকিতে ফেলতে পারে এমন কিছু থেকে আমি দূরে থাকি, তাই এর কোনো ধাপ, পরিমাণ বা উৎস দিই না।

আপনি চাইলে আমি:
- আপনার সিলেবাসের কোনো বিষয় সহজ ভাষায় বুঝিয়ে দিতে পারি
- আপনার সঙ্গে অনুশীলনের সমস্যাগুলো দেখতে পারি
- রিভিশন গোছাতে সাহায্য করতে পারি

কেউ এখনই বিপদে থাকলে অনুগ্রহ করে **999**-এ ফোন করুন। কথা শোনার মতো মানুষের তথ্য [সাহায্যের পাতায়](/support) আছে। এরপর কী হবে, তা আপনিই ঠিক করবেন।`,
    ],
  }),
};
