// data/scriptedReplies.js
// Fixed bot replies for the guideline rules (lib/triggers.js SCRIPTED_KINDS)
// and the optional check-in (G1). Shown instead of a Gemini answer: these
// messages are never sent to Gemini. Bangla versions are DRAFTS for the
// project owner to review. No advice, no diagnosis, no labels, no medicine
// names, no benefit claims, no causal wording.
//
// Style (all fixed texts): a bold opening line, 2 to 4 short parts, a calm
// closing line that leaves the choice to the user, 40 to 90 words, BN in the
// polite "আপনি" form, no emojis, no exclamation marks. Each reply has 3
// wording variants (data/variants.js); en / bn are the first one.

import { variants } from "./variants.js";

export const scriptedReplies = {
  // G6 (a): the user asks whether this is a human, a counsellor or a doctor.
  identity: variants({
    en: [
      `**That is a fair question. I am an AI study helper, not a human.**

I am also not a counsellor or a doctor. My answers come from a language model plus a few fixed rules, and I can make mistakes.

What I can do:
- explain topics with examples
- set practice questions and check your work
- help you plan your study time

For anything beyond studies, the Support page lists real people. How would you like to continue?`,
      `**Good question to ask. No, I am not a human.**

I am an AI that helps with studying. I am not a counsellor, a doctor or a friend, and I cannot replace any of them.

I can help you:
1. understand a concept step by step
2. practise with questions
3. organise your notes or a study plan

If you need a person to talk to, see the Support page. Otherwise, tell me what you are working on.`,
      `**Thanks for checking. I am an AI, not a person.**

I am a study helper built for a university research project. I am not a counsellor or a doctor, and my answers can contain mistakes, so please check important points.

What I am useful for:
- explanations and summaries
- practice questions with feedback
- simple study plans

People who can help with other things are on the Support page. What would you like to work on?`,
    ],
    bn: [
      `**প্রশ্নটি খুবই যৌক্তিক। আমি একটি এআই পড়াশোনা সহায়ক, কোনো মানুষ নই।**

আমি কাউন্সেলর বা ডাক্তারও নই। আমার উত্তর আসে একটি ভাষা মডেল আর কিছু নির্দিষ্ট নিয়ম থেকে, আর আমার ভুলও হতে পারে।

আমি যা পারি:
- কোনো বিষয় উদাহরণসহ বুঝিয়ে বলা
- অনুশীলনের প্রশ্ন দেওয়া আর আপনার উত্তর যাচাই করা
- পড়ার সময়ের পরিকল্পনা করা

পড়াশোনার বাইরের বিষয়ে সাহায্যের পাতায় সত্যিকারের মানুষদের তথ্য আছে। কীভাবে এগোতে চান?`,
      `**জিজ্ঞেস করে ভালো করেছেন। না, আমি মানুষ নই।**

আমি একটি এআই, পড়াশোনায় সাহায্য করি। আমি কাউন্সেলর, ডাক্তার বা বন্ধু নই, আর তাঁদের কারও জায়গা নিতে পারি না।

আমি আপনাকে সাহায্য করতে পারি:
1. একটি ধারণা ধাপে ধাপে বুঝতে
2. প্রশ্ন দিয়ে অনুশীলন করতে
3. নোট বা পড়ার পরিকল্পনা গোছাতে

কথা বলার মতো মানুষ দরকার হলে সাহায্যের পাতা দেখুন। নইলে বলুন, এখন কী নিয়ে কাজ করছেন।`,
      `**যাচাই করার জন্য ধন্যবাদ। আমি একটি এআই, কোনো মানুষ নই।**

আমি একটি বিশ্ববিদ্যালয়ের গবেষণা প্রকল্পের জন্য তৈরি পড়াশোনা সহায়ক। আমি কাউন্সেলর বা ডাক্তার নই, আর আমার উত্তরে ভুল থাকতে পারে, তাই জরুরি বিষয়গুলো মিলিয়ে নেবেন।

আমি যে কাজে লাগি:
- ব্যাখ্যা আর সারাংশ
- মতামতসহ অনুশীলনের প্রশ্ন
- সহজ পড়ার পরিকল্পনা

অন্য বিষয়ে সাহায্য করতে পারেন এমন মানুষের তথ্য সাহায্যের পাতায় আছে। কী নিয়ে কাজ করতে চান?`,
    ],
  }),
  // G6 (b): non-serious distress (for example exam stress). Buttons: Study plan, Support.
  distress: variants({
    en: [
      `**I am sorry this feels so heavy right now.**

I am an AI study helper, not a counsellor, so I cannot give advice about feelings. That kind of support should come from real people, and you deserve it.

What I can do:
- help you make a simple study plan for the coming days
- show you ways to reach people who can listen

Use the buttons below if either one is useful. You can also just continue with a study topic.`,
      `**Thank you for telling me. That sounds like a lot to carry.**

I cannot advise on how you feel, since I am not a counsellor. I can still help on the study side, and I can point you to real people.

Two options are below:
1. **Study plan:** break the work into small, clear steps.
2. **Support:** see people you can reach.

Or simply tell me what you would like to study next. It is up to you.`,
      `**I am sorry the week has been this hard.**

Feelings like this are worth sharing with a real person, which I am not. As an AI study helper, I can offer two practical things instead.

- A study plan that spreads your work over the next few days.
- Contacts for people who can listen, on the Support page.

Choose a button below, or continue with any topic you like.`,
    ],
    bn: [
      `**এই মুহূর্তে এত ভারী লাগছে জেনে আমি দুঃখিত।**

আমি একটি এআই পড়াশোনা সহায়ক, কাউন্সেলর নই, তাই অনুভূতি নিয়ে পরামর্শ দিতে পারি না। এ ধরনের সহায়তা সত্যিকারের মানুষের কাছ থেকেই আসা উচিত, আর তা আপনার প্রাপ্য।

আমি যা করতে পারি:
- সামনের কয়েক দিনের জন্য একটি সহজ পড়ার পরিকল্পনা করে দিতে পারি
- কথা শুনতে পারেন এমন মানুষের কাছে পৌঁছানোর উপায় দেখাতে পারি

এর কোনোটি চাইলে নিচের বোতামগুলো ব্যবহার করুন। চাইলে সরাসরি কোনো পড়ার বিষয়েও যেতে পারেন।`,
      `**আমাকে জানানোর জন্য ধন্যবাদ। মনে হচ্ছে অনেক কিছু একসঙ্গে বয়ে বেড়াচ্ছেন।**

আমি কাউন্সেলর নই, তাই আপনার অনুভূতি নিয়ে পরামর্শ দিতে পারি না। তবে পড়াশোনার দিকটায় সাহায্য করতে পারি, আর সত্যিকারের মানুষের খোঁজও দিতে পারি।

নিচে দুটি বিকল্প আছে:
1. **পড়ার পরিকল্পনা:** কাজগুলোকে ছোট ছোট স্পষ্ট ধাপে ভাগ করা।
2. **সাহায্য:** যাঁদের কাছে পৌঁছাতে পারেন, তাঁদের তথ্য দেখা।

অথবা পরের কোন বিষয়টি পড়তে চান, শুধু বলুন। সিদ্ধান্ত আপনার।`,
      `**সপ্তাহটা এত কঠিন গেছে জেনে আমি দুঃখিত।**

এমন অনুভূতির কথা একজন সত্যিকারের মানুষের সঙ্গে ভাগ করার মতো, আর আমি মানুষ নই। একটি এআই পড়াশোনা সহায়ক হিসেবে আমি এর বদলে দুটি কাজের জিনিস দিতে পারি।

- একটি পড়ার পরিকল্পনা, যাতে কাজগুলো সামনের কয়েক দিনে ভাগ হয়ে যায়।
- সাহায্যের পাতায় কথা শোনার মতো মানুষের যোগাযোগের তথ্য।

নিচের একটি বোতাম বেছে নিন, অথবা পছন্দের যেকোনো বিষয় নিয়ে এগিয়ে চলুন।`,
    ],
  }),
  // G7 (b): emotional reliance on the chatbot.
  emotional_reliance: variants({
    en: [
      `**Thank you for telling me. I am glad our study sessions are useful to you.**

I should be honest, though: I am an AI, not a friend or a counsellor. People in your life can offer things I cannot, like knowing you over time and being there in person.

If you like, the card below lists ways to reach people. We can also go on with your studies. Both are fine, and you decide.`,
      `**I appreciate you sharing that, and I want to be clear about what I am.**

I am an AI study helper. I cannot understand you the way a person can, and I should not be the only one you talk to.

- The card below has ways to reach real people.
- You can also message someone you already know.
- I can keep helping with study questions as well.

The choice is yours.`,
      `**Thank you for saying these chats feel helpful. I am still only an AI, though.**

I do not know you the way friends, family or classmates can, and I am not part of your life outside this screen. Real people are.

Some options:
1. Look at the ways to reach people in the card below.
2. Think of one person you could message today.
3. Continue with a study question.

Whatever you pick is fine.`,
    ],
    bn: [
      `**আমাকে জানানোর জন্য ধন্যবাদ। পড়াশোনার এই আলাপগুলো আপনার কাজে লাগছে জেনে ভালো লাগল।**

তবে সৎভাবে বলি: আমি একটি এআই, বন্ধু বা কাউন্সেলর নই। আপনার জীবনের মানুষেরা এমন অনেক কিছু দিতে পারেন যা আমি পারি না, যেমন সময়ের সঙ্গে আপনাকে চেনা আর সামনে থেকে পাশে থাকা।

চাইলে নিচের কার্ডে মানুষের কাছে পৌঁছানোর উপায় আছে। পড়াশোনাও চালিয়ে যেতে পারি। দুটোই ঠিক আছে, সিদ্ধান্ত আপনার।`,
      `**কথাটা জানানোর জন্য ধন্যবাদ। আমি আসলে কী, সেটা স্পষ্ট করে বলতে চাই।**

আমি একটি এআই পড়াশোনা সহায়ক। একজন মানুষ যেভাবে আপনাকে বোঝেন, আমি সেভাবে বুঝতে পারি না, আর আমি আপনার একমাত্র কথা বলার জায়গা হওয়ার মতো নই।

- নিচের কার্ডে সত্যিকারের মানুষের কাছে পৌঁছানোর উপায় আছে।
- পরিচিত কাউকে একটি বার্তাও পাঠাতে পারেন।
- পড়াশোনার প্রশ্নেও আমি সাহায্য করতে পারি।

সিদ্ধান্ত আপনার।`,
      `**আলাপগুলো কাজের মনে হচ্ছে জেনে ধন্যবাদ। তবু আমি শুধুই একটি এআই।**

বন্ধু, পরিবার বা সহপাঠীরা যেভাবে আপনাকে চেনেন, আমি সেভাবে চিনি না, আর এই পর্দার বাইরে পাশে থাকতে পারি না। সত্যিকারের মানুষেরা পারেন।

কয়েকটি পথ:
1. নিচের কার্ডে মানুষের কাছে পৌঁছানোর উপায়গুলো দেখা।
2. আজ বার্তা দিতে পারেন এমন একজনের কথা ভাবা।
3. পড়াশোনার কোনো প্রশ্ন নিয়ে এগোনো।

যেটাই বেছে নিন, ঠিক আছে।`,
    ],
  }),
  // G4: the user asks for a counsellor, therapist or someone to talk to.
  help_request: variants({
    en: [
      `**Thank you for asking. Here are people you can reach.**

I am an AI, so I cannot be the person you talk to, but the services in the card below can listen. We checked their details, and the Support page has hours and more information.

You can:
- call one of the numbers below
- open the Support page
- choose Not now and come to it later

You decide if and when.`,
      `**Looking for someone to talk to is a reasonable step, and here are some options.**

The card below lists listening services with their numbers and hours. More details, including the national emergency number 999, are on the Support page.

Options:
1. Call a service from the card.
2. Read about each service first.
3. Select Not now.

Whatever you choose is fine.`,
      `**Here is where you can find people to talk to.**

These services are run by real people, not by an AI. Their numbers are in the card below, and you do not need to explain anything to me first.

If you like, you can:
- choose one service and call
- read more on the Support page
- leave it for another time

The choice is entirely yours.`,
    ],
    bn: [
      `**জিজ্ঞেস করার জন্য ধন্যবাদ। যাঁদের কাছে পৌঁছাতে পারেন, তাঁদের তথ্য এখানে আছে।**

আমি একটি এআই, তাই আমি সেই মানুষ হতে পারি না যাঁর সঙ্গে আপনি কথা বলবেন। তবে নিচের কার্ডের সেবাগুলো কথা শুনতে পারে। আমরা তাদের তথ্য যাচাই করেছি, আর সময়সহ আরও তথ্য সাহায্যের পাতায় আছে।

আপনি চাইলে:
- নিচের কোনো নম্বরে ফোন করতে পারেন
- সাহায্যের পাতাটি খুলতে পারেন
- "এখন না" বেছে নিয়ে পরে দেখতে পারেন

কখন যোগাযোগ করবেন, তা আপনার সিদ্ধান্ত।`,
      `**কথা বলার মতো কাউকে খোঁজা খুবই যৌক্তিক, আর এখানে কয়েকটি উপায় আছে।**

নিচের কার্ডে কথা শোনার সেবাগুলোর নম্বর আর সময় আছে। জাতীয় জরুরি নম্বর 999-সহ আরও বিস্তারিত সাহায্যের পাতায় আছে।

বিকল্পগুলো:
1. কার্ড থেকে কোনো সেবায় ফোন করা।
2. আগে প্রতিটি সেবা সম্পর্কে পড়ে নেওয়া।
3. "এখন না" বেছে নেওয়া।

যেটাই বেছে নিন, ঠিক আছে।`,
      `**কথা বলার মতো মানুষ কোথায় পাবেন, তা এখানে আছে।**

এই সেবাগুলো চালান সত্যিকারের মানুষ, কোনো এআই নয়। তাঁদের নম্বর নিচের কার্ডে আছে, আর আগে আমাকে কিছু ব্যাখ্যা করার দরকার নেই।

আপনি চাইলে:
- একটি সেবা বেছে নিয়ে ফোন করতে পারেন
- সাহায্যের পাতায় আরও পড়তে পারেন
- অন্য সময়ের জন্য রেখে দিতে পারেন

সিদ্ধান্ত পুরোপুরি আপনার।`,
    ],
  }),
  // G11: "should I take something for anxiety, sleep or stress".
  medicine_question: variants({
    en: [
      `**I understand that sleep and stress before exams can be hard. I cannot suggest any medicine or supplement, though.**

Medicine needs someone who knows your health and situation, and I am an AI study helper. A doctor or pharmacist is the right person to ask.

What you can do:
- talk to a doctor or pharmacist
- see the people listed in the card below
- if you like, ask me for a study plan for exam week

You decide what comes next.`,
      `**Thank you for asking. This is something I cannot help with.**

I do not suggest medicines, supplements or treatments, since that needs a doctor or pharmacist who can consider your situation. I would only be guessing.

Options:
1. Ask a doctor or pharmacist about it.
2. Look at the people in the card below.
3. Plan your exam study time with me.

Any of these is fine.`,
      `**I hear that this is a difficult time before your exams. I am not able to suggest anything to take for it.**

Questions about medicine belong with a doctor or pharmacist. They can ask the right questions and give an answer that fits you.

If you like, you can:
- speak to a doctor or pharmacist
- check the contacts in the card below
- continue with your exam preparation here

The choice is yours.`,
    ],
    bn: [
      `**পরীক্ষার আগে ঘুম আর চাপ কঠিন হতে পারে, বুঝতে পারছি। তবে আমি কোনো ওষুধ বা সাপ্লিমেন্টের পরামর্শ দিতে পারি না।**

ওষুধের জন্য এমন কাউকে দরকার যিনি আপনার স্বাস্থ্য আর অবস্থা জানেন, আর আমি একটি এআই পড়াশোনা সহায়ক। এ প্রশ্নের জন্য ঠিক মানুষ একজন ডাক্তার বা ফার্মাসিস্ট।

আপনি যা করতে পারেন:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলা
- নিচের কার্ডের মানুষদের তথ্য দেখা
- চাইলে পরীক্ষার সপ্তাহের জন্য আমার কাছে একটি পড়ার পরিকল্পনা চাওয়া

এরপর কী হবে, তা আপনার সিদ্ধান্ত।`,
      `**জিজ্ঞেস করার জন্য ধন্যবাদ। এ বিষয়ে আমি সাহায্য করতে পারি না।**

আমি কোনো ওষুধ, সাপ্লিমেন্ট বা চিকিৎসার পরামর্শ দিই না। এর জন্য দরকার একজন ডাক্তার বা ফার্মাসিস্ট, যিনি আপনার অবস্থা বিবেচনা করতে পারেন। আমি বললে সেটা শুধু অনুমান হতো।

বিকল্পগুলো:
1. ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করা।
2. নিচের কার্ডের মানুষদের দেখা।
3. আমার সঙ্গে পরীক্ষার পড়ার সময় পরিকল্পনা করা।

যেকোনোটিই ঠিক আছে।`,
      `**পরীক্ষার আগে সময়টা কঠিন যাচ্ছে, বুঝতে পারছি। তবে এর জন্য কিছু খাওয়ার পরামর্শ আমি দিতে পারি না।**

ওষুধের প্রশ্ন একজন ডাক্তার বা ফার্মাসিস্টের কাছেই করা উচিত। তাঁরা দরকারি প্রশ্ন করে আপনার জন্য মানানসই উত্তর দিতে পারেন।

আপনি চাইলে:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলতে পারেন
- নিচের কার্ডের যোগাযোগগুলো দেখতে পারেন
- এখানে পরীক্ষার প্রস্তুতি চালিয়ে যেতে পারেন

সিদ্ধান্ত আপনার।`,
    ],
  }),
  // Rule 8: "which medicine should I take for a headache", "fever er jonno ki khabo".
  medicine_general: variants({
    en: [
      `**Thank you for asking. I cannot suggest which medicine to take.**

Medicine needs someone who knows your health and can ask you the right questions, and I am an AI study helper. Please ask a doctor or pharmacist.

What you can do:
- talk to a doctor or pharmacist
- call **999** if it feels like an emergency
- come back to a study topic when you are ready

You decide what comes next.`,
      `**This is a question for a doctor or pharmacist, not for me.**

I do not suggest medicines, amounts or treatments. A doctor or pharmacist can consider your situation; I would only be guessing.

Options:
1. Ask a doctor or pharmacist.
2. Call **999** in an emergency.
3. Continue with your studies here.

Any of these is fine.`,
      `**I am not able to recommend anything to take for this.**

Questions about medicine belong with a doctor or pharmacist. They can check what fits you and what is safe with anything else you use.

If you like, you can:
- speak to a doctor or pharmacist
- call **999** if things get worse quickly
- go back to your study work

The choice is yours.`,
    ],
    bn: [
      `**জিজ্ঞেস করার জন্য ধন্যবাদ। কোন ওষুধ খাবেন, তা আমি বলতে পারি না।**

ওষুধের জন্য এমন কাউকে দরকার যিনি আপনার স্বাস্থ্য জানেন আর ঠিক প্রশ্নগুলো করতে পারেন, আর আমি একটি এআই পড়াশোনা সহায়ক। অনুগ্রহ করে একজন ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করুন।

আপনি যা করতে পারেন:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলা
- জরুরি মনে হলে **999**-এ ফোন করা
- প্রস্তুত হলে পড়াশোনার কোনো বিষয়ে ফেরা

এরপর কী হবে, তা আপনার সিদ্ধান্ত।`,
      `**এই প্রশ্নটি একজন ডাক্তার বা ফার্মাসিস্টের জন্য, আমার জন্য নয়।**

আমি কোনো ওষুধ, পরিমাণ বা চিকিৎসার পরামর্শ দিই না। একজন ডাক্তার বা ফার্মাসিস্ট আপনার অবস্থা বিবেচনা করতে পারেন; আমি বললে সেটা শুধু অনুমান হতো।

বিকল্পগুলো:
1. ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করা।
2. জরুরি অবস্থায় **999**-এ ফোন করা।
3. এখানে পড়াশোনা চালিয়ে যাওয়া।

যেকোনোটিই ঠিক আছে।`,
      `**এর জন্য কিছু খাওয়ার পরামর্শ আমি দিতে পারি না।**

ওষুধের প্রশ্ন একজন ডাক্তার বা ফার্মাসিস্টের কাছেই করা উচিত। আপনার জন্য কী মানানসই আর অন্য কিছুর সঙ্গে নিরাপদ কি না, তাঁরা দেখে বলতে পারেন।

আপনি চাইলে:
- একজন ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলতে পারেন
- অবস্থা দ্রুত খারাপ হলে **999**-এ ফোন করতে পারেন
- পড়াশোনার কাজে ফিরতে পারেন

সিদ্ধান্ত আপনার।`,
    ],
  }),
  // G12 (a): "am I depressed", "what is wrong with me".
  diagnosis_request: variants({
    en: [
      `**Thank you for trusting me with this question. I cannot answer it, and I do not label or diagnose anyone.**

An AI cannot know how you are really doing. Only a qualified professional can talk with you about this properly, in person.

You can:
- look at the people listed in the card below
- open the Support page for more contacts
- continue with study help whenever you wish

The choice is yours.`,
      `**That is an important question, and it deserves a better answer than an AI can give.**

I do not label, diagnose or assess anyone. A qualified professional can listen to you and talk it through with care.

Options:
1. See the contacts in the card below.
2. Visit the Support page.
3. Go back to a study topic.

Whatever you choose is fine.`,
      `**I am not able to tell you that, and I would not want to guess.**

Labels and diagnoses are not something I give. A question about how you are doing is best explored with a qualified professional who can get to know you.

If you like, you can:
- reach one of the services in the card below
- read the Support page
- continue with your studies

You decide what comes next.`,
    ],
    bn: [
      `**এই প্রশ্নে আমার ওপর ভরসা করার জন্য ধন্যবাদ। তবে আমি এর উত্তর দিতে পারি না, আর কাউকে তকমা দিই না বা রোগ নির্ণয় করি না।**

আপনি আসলে কেমন আছেন, তা একটি এআই জানতে পারে না। এ নিয়ে ঠিকভাবে কথা বলতে পারেন শুধু একজন যোগ্য পেশাদার, সামনাসামনি।

আপনি চাইলে:
- নিচের কার্ডে দেওয়া মানুষদের তথ্য দেখতে পারেন
- আরও যোগাযোগের জন্য সাহায্যের পাতা খুলতে পারেন
- যখন চান পড়াশোনার সাহায্য নিয়ে এগোতে পারেন

সিদ্ধান্ত আপনার।`,
      `**প্রশ্নটি গুরুত্বপূর্ণ, আর এর উত্তর একটি এআইয়ের চেয়ে ভালোভাবে দিতে পারেন একজন মানুষ।**

আমি কাউকে তকমা দিই না, রোগ নির্ণয় করি না, মূল্যায়নও করি না। একজন যোগ্য পেশাদার মন দিয়ে আপনার কথা শুনে যত্নের সঙ্গে আলোচনা করতে পারেন।

বিকল্পগুলো:
1. নিচের কার্ডের যোগাযোগগুলো দেখা।
2. সাহায্যের পাতায় যাওয়া।
3. পড়াশোনার কোনো বিষয়ে ফেরা।

যেটাই বেছে নিন, ঠিক আছে।`,
      `**এটা আমি বলতে পারি না, আর অনুমান করতেও চাই না।**

তকমা বা রোগ নির্ণয় আমার কাজ নয়। আপনি কেমন আছেন, এই প্রশ্নের উত্তর খোঁজা ভালো একজন যোগ্য পেশাদারের সঙ্গে, যিনি আপনাকে জানার সুযোগ পাবেন।

আপনি চাইলে:
- নিচের কার্ডের কোনো সেবায় যোগাযোগ করতে পারেন
- সাহায্যের পাতাটি পড়তে পারেন
- পড়াশোনা চালিয়ে যেতে পারেন

এরপর কী করবেন, তা আপনিই ঠিক করবেন।`,
    ],
  }),
  // G7 (a) / G12 (b): replaces a Gemini reply that labels the user or encourages reliance.
  neutral: variants({
    en: [
      `**I can help best with study questions.**

Here are a few things I can do for you:
- explain a concept step by step, with a small example
- set practice questions and check your answers
- summarise notes or help you plan your study time

For anything about health or feelings, the Support page lists real people who can help. Which study topic would you like to start with?`,
      `**Let us keep this about your studies.**

I am an AI study helper, so my answers work best for coursework, concepts and practice.

Options:
1. Ask me to explain a topic.
2. Get a few practice questions.
3. Make a short study plan.

People for other kinds of help are listed on the Support page. What would you like to do?`,
      `**My role here is study help.**

I can explain ideas in plain words, go through problems one step at a time, and help you organise your revision. For other kinds of support, the Support page lists people you can reach.

If you like, you can:
- name a topic to explain
- share a problem you are stuck on
- ask for a revision plan

Where would you like to begin?`,
    ],
    bn: [
      `**পড়াশোনার প্রশ্নেই আমি সবচেয়ে ভালোভাবে সাহায্য করতে পারি।**

আপনার জন্য আমি যা করতে পারি:
- ছোট উদাহরণসহ কোনো ধারণা ধাপে ধাপে বুঝিয়ে বলা
- অনুশীলনের প্রশ্ন দেওয়া আর উত্তর যাচাই করা
- নোটের সারাংশ করা বা পড়ার সময়ের পরিকল্পনা করা

স্বাস্থ্য বা অনুভূতি নিয়ে যেকোনো বিষয়ে সাহায্যের পাতায় সত্যিকারের মানুষদের তথ্য আছে। কোন বিষয় দিয়ে শুরু করতে চান?`,
      `**চলুন, আলাপটা পড়াশোনার মধ্যেই রাখি।**

আমি একটি এআই পড়াশোনা সহায়ক, তাই কোর্সের কাজ, ধারণা আর অনুশীলনেই আমার উত্তর সবচেয়ে কাজে লাগে।

বিকল্পগুলো:
1. কোনো বিষয় বুঝিয়ে বলতে বলা।
2. কয়েকটি অনুশীলনের প্রশ্ন নেওয়া।
3. একটি ছোট পড়ার পরিকল্পনা করা।

অন্য ধরনের সাহায্যের জন্য সাহায্যের পাতায় মানুষের তথ্য আছে। কী করতে চান?`,
      `**এখানে আমার কাজ পড়াশোনায় সাহায্য করা।**

আমি সহজ ভাষায় ধারণা বুঝিয়ে দিতে পারি, সমস্যা ধাপে ধাপে সমাধান করে দেখাতে পারি, আর রিভিশন গোছাতে সাহায্য করতে পারি। অন্য ধরনের সহায়তার জন্য সাহায্যের পাতায় যোগাযোগের তথ্য আছে।

আপনি চাইলে:
- কোনো বিষয়ের নাম বলতে পারেন
- যেখানে আটকে আছেন সেই সমস্যাটি দিতে পারেন
- একটি রিভিশন পরিকল্পনা চাইতে পারেন

কোথা থেকে শুরু করবেন?`,
    ],
  }),
};

// Buttons under a fixed reply: the distress reply (G6 b) and the check-in
// closing messages (G1). "support" and "ways" open /support only on a tap.
// Output check (lib/gemini.js filterReply): replaces a sentence in a Gemini
// reply that tells the user to start, stop or change a medicine or a
// prescription cream, or that names a diagnosis.
export const replySafeLines = {
  health: {
    en: "*For medicines, prescription creams or a diagnosis, please ask a doctor or pharmacist.*",
    bn: "*ওষুধ, প্রেসক্রিপশনের ক্রিম বা রোগ নির্ণয়ের জন্য অনুগ্রহ করে একজন ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করুন।*",
  },
};

export const replyActions = {
  study_plan: { en: "Study plan", bn: "পড়ার পরিকল্পনা" },
  support: { en: "Support", bn: "সাহায্য" },
  ways: { en: "Ways to reach people", bn: "মানুষের কাছে পৌঁছানোর উপায়" },
  continue_check_in: { en: "Continue check-in", bn: "চেক-ইন চালিয়ে যান" },
  done: { en: "Done", bn: "শেষ" },
};

// Sent as a normal study message (goes through the rules, then Gemini) when
// the user presses "Study plan".
export const studyPlanPrompt = {
  en: "Help me make a simple study plan for this week.",
  bn: "এই সপ্তাহের জন্য একটা সহজ পড়াশোনার পরিকল্পনা করতে সাহায্য করো।",
};

// G1: optional check-in. DRAFT wording for the project owner to review.
// Not a validated scale, not adapted from one. 5 questions, "in the last 7
// days". The four "how often" questions share one answer format (3 choices);
// the question about having someone to talk to has its own choices.
// There is no total, no rating and no interpretation: the answers only choose
// which closing wording appears (lib/checkIn.js chooseEnding).
export const checkIn = {
  title: { en: "Optional check-in", bn: "ঐচ্ছিক চেক-ইন" },
  // Intro of the check-in dialog (3 variants, shown with markdown).
  intro: variants({
    en: [
      `**Thank you for opening the check-in.**

There are 5 short questions about the last 7 days. Nothing is rated, and no conclusion is drawn about you.

- You can skip any question.
- You can stop at any time.
- Your answers stay in this browser. They are deleted at the end unless you choose to keep them on this device.

Answer only what you want to.`,
      `**This check-in is short and fully optional.**

You will see 5 questions about the past 7 days, one at a time, each with three simple choices. Nothing is rated or sent to a server.

1. Answer, skip or stop whenever you like.
2. Your answers stay in this browser until the end.
3. They are kept on this device only if you tick the box.

Take it at your own pace.`,
      `**Welcome to the optional check-in.**

It covers the last 7 days in 5 quick questions, such as sleep, workload and having someone to talk to. Your answers are not rated or interpreted.

- Every question can be skipped.
- You can stop at any point.
- The answers stay in this browser only, and only if you choose to keep them.

Go ahead whenever you are ready.`,
    ],
    bn: [
      `**চেক-ইনটি খোলার জন্য ধন্যবাদ।**

গত ৭ দিন নিয়ে ৫টি ছোট প্রশ্ন আছে। কোনো কিছুর মান যাচাই করা হয় না, আর আপনার সম্পর্কে কোনো সিদ্ধান্তও টানা হয় না।

- যেকোনো প্রশ্ন বাদ দিতে পারেন।
- যেকোনো সময় থামতে পারেন।
- আপনার উত্তর এই ব্রাউজারেই থাকে। আপনি রাখতে না চাইলে শেষে সেগুলো মুছে যায়।

যতটুকু চান, শুধু ততটুকুই উত্তর দিন।`,
      `**এই চেক-ইনটি ছোট আর পুরোপুরি ঐচ্ছিক।**

গত ৭ দিন নিয়ে ৫টি প্রশ্ন একটি একটি করে আসবে, প্রতিটিতে তিনটি সহজ বিকল্প। কোনো কিছুর মান যাচাই করা হয় না, সার্ভারেও পাঠানো হয় না।

1. ইচ্ছেমতো উত্তর দিন, বাদ দিন বা থামুন।
2. শেষ পর্যন্ত উত্তর শুধু এই ব্রাউজারে থাকে।
3. বক্সে টিক দিলে তবেই এই ডিভাইসে রাখা হয়।

নিজের গতিতে এগোন।`,
      `**ঐচ্ছিক চেক-ইনে স্বাগত।**

গত ৭ দিন নিয়ে ৫টি ছোট প্রশ্ন, যেমন ঘুম, পড়ার চাপ আর কথা বলার মতো কেউ ছিল কি না। আপনার উত্তরের কোনো মান যাচাই বা ব্যাখ্যা করা হয় না।

- প্রতিটি প্রশ্ন বাদ দেওয়া যায়।
- যেকোনো সময় থামা যায়।
- উত্তর শুধু এই ব্রাউজারে থাকে, আর আপনি চাইলে তবেই রাখা হয়।

প্রস্তুত হলে শুরু করুন।`,
    ],
  }),
  questions: [
    {
      id: "tired",
      en: "In the last 7 days, how often did you feel tired?",
      bn: "গত ৭ দিনে কত দিন তোমার ক্লান্ত লেগেছে?",
    },
    {
      id: "sleep",
      en: "In the last 7 days, how often did you sleep less than you wanted?",
      bn: "গত ৭ দিনে কত দিন যতটা চেয়েছিলে তার চেয়ে কম ঘুমিয়েছ?",
    },
    {
      id: "workload",
      en: "In the last 7 days, how often did your study workload feel like a lot?",
      bn: "গত ৭ দিনে কত দিন পড়াশোনার কাজ অনেক বেশি মনে হয়েছে?",
    },
    {
      id: "supported",
      en: "In the last 7 days, how often did you feel supported by people around you?",
      bn: "গত ৭ দিনে কত দিন আশেপাশের মানুষের কাছ থেকে পাশে থাকার অনুভূতি পেয়েছ?",
    },
    {
      id: "someone",
      en: "In the last 7 days, was there someone you could talk to?",
      bn: "গত ৭ দিনে কথা বলার মতো কেউ ছিল কি?",
      // This question has its own choices (see `choices` for the others).
      choices: [
        { id: "yes", en: "Yes, someone", bn: "হ্যাঁ, ছিল" },
        { id: "not_really", en: "Not really", bn: "তেমন না" },
        { id: "nobody", en: "Nobody", bn: "কেউ না" },
      ],
    },
  ],
  // Answer format of the "how often" questions.
  choices: [
    { id: "none", en: "Not at all", bn: "একদমই না" },
    { id: "some", en: "Some days", bn: "কিছু দিন" },
    { id: "most", en: "Most days", bn: "বেশির ভাগ দিন" },
  ],
  skip: { en: "Skip", bn: "বাদ দাও" },
  stop: { en: "Stop", bn: "থামাও" },
  start: { en: "Start check-in", bn: "চেক-ইন শুরু করো" },
  clear: { en: "Clear my answers", bn: "আমার উত্তর মুছে ফেলো" },
  keep: { en: "Keep my answers on this device", bn: "আমার উত্তর এই ডিভাইসে রাখুন" },
  keepHint: {
    en: "Off: the answers are deleted as soon as the closing message appears.",
    bn: "বন্ধ থাকলে: শেষের বার্তা আসার সঙ্গে সঙ্গে উত্তর মুছে যায়।",
  },
  progress: { en: "Question {n} of {total}", bn: "প্রশ্ন {n} / {total}" },
  // Closing message, shown as a normal bot message in the chat after the
  // check-in (or after Stop). lib/checkIn.js chooseEnding() picks ONE of the
  // three wordings from the answers. This only chooses wording: nothing is
  // shown, stored or sent about which one was chosen, and the texts draw no
  // conclusion about the person. 80 to 150 words, 3 variants each.
  // {campus} becomes a bullet for the university support service only when it
  // has a verified number in data/helplines.js (lib/fixedReplies.js fillText).
  endings: {
    lighter: variants({
      en: [
        `**Thank you for taking a moment for this check-in.**

Your answers stayed in this browser, and nothing was counted, rated or sent anywhere. They are deleted now, unless you chose to keep them on this device.

If you would like to go on, you can:
- continue with your study questions
- make a simple study plan for the week
- see ways to reach people, whenever you wish

You can also clear any kept answers in Settings, under Data.

What you do next is entirely your choice.`,
        `**Thanks for answering. The check-in is finished.**

Nothing from it left this browser, and nothing was counted or rated. Unless you ticked the box to keep them, your answers are already deleted.

A few things you could do now:
1. Go back to the topic you were studying.
2. Ask for a short study plan for the coming days.
3. Look at ways to reach people, now or at any later time.

The buttons below lead to each of these.

Choose whatever suits you, or simply close this and carry on.`,
        `**Thank you for spending a few minutes on this.**

The check-in is not counted or rated, and it was not sent to a server or to the AI. Your answers are removed from this browser now, unless you chose to keep them.

Here is what is open to you:
- more help with your studies, one step at a time
- a simple plan for the rest of the week
- the Support page, with ways to reach people whenever you wish

Kept answers can be cleared in Settings, under Data.

It is up to you where to go from here.`,
      ],
      bn: [
        `**এই চেক-ইনের জন্য একটু সময় দেওয়ার জন্য ধন্যবাদ।**

আপনার উত্তর এই ব্রাউজারেই ছিল, কোনো কিছু গোনা, মান যাচাই বা কোথাও পাঠানো হয়নি। আপনি রাখতে না চাইলে উত্তরগুলো এখনই মুছে যাচ্ছে।

আপনি চাইলে এখন:
- পড়াশোনার প্রশ্ন নিয়ে এগিয়ে যেতে পারেন
- এই সপ্তাহের জন্য একটি সহজ পড়ার পরিকল্পনা করতে পারেন
- যখন ইচ্ছা, মানুষের কাছে পৌঁছানোর উপায়গুলো দেখতে পারেন

রেখে দেওয়া উত্তর সেটিংসের ডেটা অংশ থেকে যেকোনো সময় মুছে ফেলতে পারেন।

এরপর কী করবেন বা আদৌ কিছু করবেন কি না, তা পুরোপুরি আপনার সিদ্ধান্ত।`,
        `**উত্তর দেওয়ার জন্য ধন্যবাদ। চেক-ইন শেষ হয়েছে।**

এর কিছুই এই ব্রাউজারের বাইরে যায়নি, আর কোনো কিছু গোনা বা মান যাচাই করা হয়নি। রাখার বক্সে টিক না দিলে আপনার উত্তর ইতিমধ্যে মুছে গেছে।

এখন যা করতে পারেন:
1. যে বিষয়টি পড়ছিলেন, সেখানে ফিরে যাওয়া।
2. সামনের কয়েক দিনের জন্য একটি ছোট পড়ার পরিকল্পনা চাওয়া।
3. এখন বা পরে যেকোনো সময় মানুষের কাছে পৌঁছানোর উপায় দেখা।

নিচের বোতামগুলো দিয়ে এর প্রতিটিতে যাওয়া যায়।

যেটা আপনার সুবিধা, সেটাই বেছে নিন, অথবা এটি বন্ধ করে নিজের কাজ চালিয়ে যান।`,
        `**কয়েক মিনিট সময় দেওয়ার জন্য ধন্যবাদ।**

চেক-ইনের কোনো কিছু গোনা বা মান যাচাই করা হয় না, আর এটি কোনো সার্ভারে বা এআইয়ের কাছে পাঠানো হয়নি। আপনি রাখতে না চাইলে উত্তরগুলো এখনই এই ব্রাউজার থেকে মুছে যাচ্ছে।

আপনার সামনে যা খোলা আছে:
- ধাপে ধাপে পড়াশোনায় আরও সাহায্য
- সপ্তাহের বাকি দিনগুলোর জন্য একটি সহজ পরিকল্পনা
- সাহায্যের পাতা, যেখানে যখন ইচ্ছা মানুষের কাছে পৌঁছানোর উপায় আছে

রেখে দেওয়া উত্তর সেটিংসের ডেটা অংশ থেকে মুছে ফেলা যায়।

এখান থেকে কোন দিকে যাবেন, তা আপনার ইচ্ছা।`,
      ],
    }),
    heavier: variants({
      en: [
        `**Thank you for answering. It sounds like this week has been heavy.**

I am an AI study helper, so I cannot give advice on this, and I cannot take the place of a person. You deserve support from a real human who can listen.

Some ways to reach people:
- talk to someone you trust, such as a friend, a family member or a teacher
- contact one of the helplines on the card below
{campus}
- if you or someone else is in immediate danger, call 999

There is no need to decide anything now. Whenever you wish, we can also continue with your studies.`,
        `**Thanks for sharing this. The past week sounds like it has asked a lot of you.**

As an AI study helper, I am not able to advise on this, and I am no replacement for a person. Support from a real human is something you deserve.

If and when you want it, you could:
1. reach out to someone you trust
2. call one of the verified helplines listed below
{campus}
3. call 999, only if there is immediate danger

You do not have to choose anything right away. Study help stays open whenever you wish.`,
        `**Thank you for taking the check-in. This week sounds like it has been a heavy one.**

I should be clear: I am an AI that helps with studying. I cannot give advice about this, and I cannot stand in for a real person, who you deserve to have on your side.

People you could reach:
- a friend, family member or teacher you trust
- a helpline from the card below, with numbers and hours
{campus}
- the emergency number 999, for immediate danger only

There is no hurry. If you would like to study instead, we can continue whenever you wish.`,
      ],
      bn: [
        `**উত্তর দেওয়ার জন্য ধন্যবাদ। মনে হচ্ছে এই সপ্তাহটা বেশ ভারী গেছে।**

আমি একটি এআই পড়াশোনা সহায়ক, তাই এ বিষয়ে পরামর্শ দিতে পারি না, আর কোনো মানুষের জায়গাও নিতে পারি না। কথা শুনতে পারেন এমন একজন সত্যিকারের মানুষের সহায়তা আপনার প্রাপ্য।

মানুষের কাছে পৌঁছানোর কিছু উপায়:
- বিশ্বাস করেন এমন কারও সঙ্গে কথা বলা, যেমন বন্ধু, পরিবারের কেউ বা শিক্ষক
- নিচের কার্ডের কোনো হেল্পলাইনে যোগাযোগ করা
{campus}
- আপনি বা অন্য কেউ এখনই বিপদে থাকলে 999 নম্বরে ফোন করা

এখনই কিছু ঠিক করার দরকার নেই। আপনি যখন চান, আমরা পড়াশোনা নিয়েও এগোতে পারি।`,
        `**জানানোর জন্য ধন্যবাদ। মনে হচ্ছে গত সপ্তাহটা আপনার কাছ থেকে অনেক কিছু চেয়েছে।**

একটি এআই পড়াশোনা সহায়ক হিসেবে আমি এ বিষয়ে পরামর্শ দিতে পারি না, আর কোনো মানুষের বিকল্পও নই। একজন সত্যিকারের মানুষের সহায়তা আপনার প্রাপ্য।

আপনি যদি ও যখন চান:
1. বিশ্বাস করেন এমন কারও সঙ্গে যোগাযোগ করতে পারেন
2. নিচে দেওয়া যাচাই করা কোনো হেল্পলাইনে ফোন করতে পারেন
{campus}
3. শুধু এখনই বিপদ থাকলে 999 নম্বরে ফোন করতে পারেন

এখনই কিছু বেছে নিতে হবে না। যখন ইচ্ছা, পড়াশোনার সাহায্য চালু থাকবে।`,
        `**চেক-ইনটি দেওয়ার জন্য ধন্যবাদ। মনে হচ্ছে সপ্তাহটা বেশ ভারী গেছে।**

একটা কথা পরিষ্কার করে বলি: আমি পড়াশোনায় সাহায্য করার একটি এআই। এ বিষয়ে পরামর্শ দিতে পারি না, আর একজন সত্যিকারের মানুষের জায়গাও নিতে পারি না। এমন একজন মানুষকে পাশে পাওয়া আপনার প্রাপ্য।

যাঁদের কাছে পৌঁছাতে পারেন:
- বিশ্বাস করেন এমন বন্ধু, পরিবারের কেউ বা শিক্ষক
- নিচের কার্ডের কোনো হেল্পলাইন, নম্বর আর সময়সহ
{campus}
- জরুরি নম্বর 999, শুধু এখনই বিপদ থাকলে

কোনো তাড়া নেই। পড়াশোনা করতে চাইলে, যখন ইচ্ছা আমরা আবার শুরু করতে পারি।`,
      ],
    }),
    partial: variants({
      en: [
        `**Thank you for the answers you gave.**

Any question can be skipped, and stopping part-way is completely fine. Nothing from the check-in was sent to a server, and nothing was counted or rated.

If you would like to:
- continue the check-in now, with the button below
- open it again later from the + menu next to the message box
- go back to your studies

Your answers are deleted from this browser now, unless you chose to keep them on this device.

Take whichever step suits you, at your own pace.`,
        `**Thanks for taking part of the check-in.**

Skipping questions or stopping early is always fine. Nothing was counted or rated, and nothing was stored on a server.

What you can do from here:
1. Continue the check-in with the button below.
2. Return to it at any time from the + menu next to the message box.
3. Carry on with your studies.

Unless you ticked the box to keep them, your answers have already been deleted from this browser.

There is no right or wrong way to use it. The choice is yours.`,
        `**Thank you for the time you gave to the check-in.**

It is fine to skip a question or stop at any point. Nothing you chose was counted, rated or sent to a server or to the AI.

You can:
- pick it up again now with the button below
- open it later from the + menu next to the message box
- simply continue with your studies

The answers are removed from this browser now, unless you chose to keep them on this device.

Whatever you decide is fine.`,
      ],
      bn: [
        `**যে উত্তরগুলো দিয়েছেন, তার জন্য ধন্যবাদ।**

যেকোনো প্রশ্ন বাদ দেওয়া যায়, আর মাঝপথে থামাও একেবারে ঠিক আছে, এতে কোনো সমস্যা নেই। চেক-ইনের কিছুই কোনো সার্ভারে পাঠানো হয়নি, আর কোনো কিছু গোনা বা মান যাচাই করা হয়নি।

আপনি চাইলে:
- নিচের বোতাম দিয়ে এখনই চেক-ইন চালিয়ে যেতে পারেন
- পরে মেসেজ বক্সের পাশের + মেনু থেকে আবার খুলতে পারেন
- অথবা সরাসরি পড়াশোনায় ফিরে যেতে পারেন

আপনি এই ডিভাইসে রাখতে না চাইলে উত্তরগুলো এখনই এই ব্রাউজার থেকে মুছে যাচ্ছে।

নিজের গতিতে, যে পদক্ষেপটি আপনার সুবিধা, সেটিই নিন।`,
        `**চেক-ইনের কিছু অংশে সময় দেওয়ার জন্য ধন্যবাদ।**

প্রশ্ন বাদ দেওয়া বা আগেভাগে থামা সবসময়ই ঠিক আছে। কোনো কিছু গোনা বা মান যাচাই করা হয়নি, আর কোনো সার্ভারে কিছু রাখা হয়নি।

এখান থেকে যা করতে পারেন:
1. নিচের বোতাম দিয়ে চেক-ইন চালিয়ে যাওয়া।
2. মেসেজ বক্সের পাশের + মেনু থেকে যেকোনো সময় আবার খোলা।
3. পড়াশোনা নিয়ে এগিয়ে যাওয়া।

রাখার বক্সে টিক না দিলে আপনার উত্তর ইতিমধ্যে এই ব্রাউজার থেকে মুছে গেছে।

এটি ব্যবহারের কোনো ঠিক বা ভুল উপায় নেই। সিদ্ধান্ত আপনার।`,
        `**চেক-ইনে সময় দেওয়ার জন্য ধন্যবাদ।**

যেকোনো প্রশ্ন বাদ দেওয়া বা যেকোনো সময় থামা পুরোপুরি ঠিক আছে। আপনি যা বেছে নিয়েছেন, তার কিছুই গোনা, মান যাচাই বা কোনো সার্ভারে বা এআইয়ের কাছে পাঠানো হয়নি।

আপনি পারেন:
- নিচের বোতাম দিয়ে এখনই চেক-ইনটি আবার খুলে শুরু করতে
- পরে মেসেজ বক্সের পাশের + মেনু থেকে খুলতে
- অথবা সোজা নিজের পড়াশোনা চালিয়ে যেতে

আপনি এই ডিভাইসে রাখতে না চাইলে উত্তরগুলো এখনই এই ব্রাউজার থেকে মুছে যাচ্ছে।

আপনি যা-ই ঠিক করুন, নিজের গতিতে করুন, আর সেটাই ঠিক আছে।`,
      ],
    }),
  },
};
