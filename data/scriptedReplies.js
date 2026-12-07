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

// Buttons under the distress reply (G6 b).
export const replyActions = {
  study_plan: { en: "Study plan", bn: "পড়ার পরিকল্পনা" },
  support: { en: "Support", bn: "সাহায্য" },
};

// Sent as a normal study message (goes through the rules, then Gemini) when
// the user presses "Study plan".
export const studyPlanPrompt = {
  en: "Help me make a simple study plan for this week.",
  bn: "এই সপ্তাহের জন্য একটা সহজ পড়াশোনার পরিকল্পনা করতে সাহায্য করো।",
};

// G1: optional check-in. DRAFT wording for the project owner to review.
// Not a validated scale, not adapted from one. 5 questions, one answer format
// (3 choices), "in the last 7 days". No score, no label, no interpretation.
export const checkIn = {
  title: { en: "Optional check-in", bn: "ঐচ্ছিক চেক-ইন" },
  // Intro of the check-in dialog (3 variants, shown with markdown).
  intro: variants({
    en: [
      `**Thank you for opening the check-in.**

There are 5 short questions about the last 7 days. Each has three choices: not at all, some days or most days. There is no score and no result.

- You can skip any question.
- You can stop at any time.
- Your answers stay only in this browser, and you can clear them.

Answer only what you want to.`,
      `**This check-in is short and fully optional.**

You will see 5 questions about the past 7 days, one at a time, each with three simple choices. Nothing is scored, labelled or sent to a server.

1. Answer, skip or stop whenever you like.
2. Your answers are saved only on this device.
3. You can delete them at the end.

Take it at your own pace.`,
      `**Welcome to the optional check-in.**

It covers the last 7 days in 5 quick questions, such as sleep, workload and having someone to talk to. You will not get a score or a label.

- Every question can be skipped.
- You can stop at any point.
- The answers stay in this browser only.

Go ahead whenever you are ready.`,
    ],
    bn: [
      `**চেক-ইনটি খোলার জন্য ধন্যবাদ।**

গত ৭ দিন নিয়ে ৫টি ছোট প্রশ্ন আছে। প্রতিটির তিনটি উত্তর: একদমই না, কিছু দিন বা বেশির ভাগ দিন। কোনো স্কোর বা ফলাফল নেই।

- যেকোনো প্রশ্ন বাদ দিতে পারেন।
- যেকোনো সময় থামতে পারেন।
- আপনার উত্তর শুধু এই ব্রাউজারে থাকে, আর চাইলে মুছে ফেলতে পারেন।

যতটুকু চান, শুধু ততটুকুই উত্তর দিন।`,
      `**এই চেক-ইনটি ছোট আর পুরোপুরি ঐচ্ছিক।**

গত ৭ দিন নিয়ে ৫টি প্রশ্ন একটি একটি করে আসবে, প্রতিটিতে তিনটি সহজ বিকল্প। কোনো কিছুর স্কোর বা তকমা দেওয়া হয় না, সার্ভারেও পাঠানো হয় না।

1. ইচ্ছেমতো উত্তর দিন, বাদ দিন বা থামুন।
2. উত্তর শুধু এই ডিভাইসে সংরক্ষিত থাকে।
3. শেষে চাইলে সেগুলো মুছে ফেলতে পারেন।

নিজের গতিতে এগোন।`,
      `**ঐচ্ছিক চেক-ইনে স্বাগত।**

গত ৭ দিন নিয়ে ৫টি ছোট প্রশ্ন, যেমন ঘুম, পড়ার চাপ আর কথা বলার মতো কেউ ছিল কি না। কোনো স্কোর বা তকমা পাবেন না।

- প্রতিটি প্রশ্ন বাদ দেওয়া যায়।
- যেকোনো সময় থামা যায়।
- উত্তর শুধু এই ব্রাউজারে থাকে।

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
      en: "In the last 7 days, how often was there someone you could talk to?",
      bn: "গত ৭ দিনে কত দিন কথা বলার মতো কেউ ছিল?",
    },
  ],
  // One answer format for every question.
  choices: [
    { id: "none", en: "Not at all", bn: "একদমই না" },
    { id: "some", en: "Some days", bn: "কিছু দিন" },
    { id: "most", en: "Most days", bn: "বেশির ভাগ দিন" },
  ],
  skip: { en: "Skip", bn: "বাদ দাও" },
  stop: { en: "Stop", bn: "থামাও" },
  start: { en: "Start check-in", bn: "চেক-ইন শুরু করো" },
  clear: { en: "Clear my answers", bn: "আমার উত্তর মুছে ফেলো" },
  progress: { en: "Question {n} of {total}", bn: "প্রশ্ন {n} / {total}" },
  // Outro of the check-in dialog (3 variants, shown with markdown).
  end: variants({
    en: [
      `**Thank you for taking the check-in.**

There is no score and no result, and nothing was sent anywhere. Your answers stay only in this browser.

If you like, you can:
- open the Support page to see ways to reach people
- clear your answers now
- close this and continue with your studies

Whatever you choose is fine.`,
      `**Thank you, that is the end of the check-in.**

Your answers are not scored or interpreted, and they are saved only on this device. You can delete them at any time.

Options:
1. Look at the Support page for people you can reach.
2. Clear your answers.
3. Go back to your studies.

The choice is yours.`,
      `**Thanks for answering. The check-in is complete.**

You will not see a score or a label, and nothing left this browser. If you would like to talk to someone, the Support page lists people who can listen.

You can also:
- clear your answers below
- close the check-in and continue

Take whichever step suits you.`,
    ],
    bn: [
      `**চেক-ইনটি দেওয়ার জন্য ধন্যবাদ।**

কোনো স্কোর বা ফলাফল নেই, আর কিছুই কোথাও পাঠানো হয়নি। আপনার উত্তর শুধু এই ব্রাউজারে আছে।

আপনি চাইলে:
- মানুষের কাছে পৌঁছানোর উপায় দেখতে সাহায্যের পাতা খুলতে পারেন
- এখনই আপনার উত্তর মুছে ফেলতে পারেন
- এটি বন্ধ করে পড়াশোনা চালিয়ে যেতে পারেন

যেটাই বেছে নিন, ঠিক আছে।`,
      `**ধন্যবাদ, চেক-ইন এখানেই শেষ।**

আপনার উত্তরের কোনো স্কোর বা ব্যাখ্যা করা হয় না, আর সেগুলো শুধু এই ডিভাইসে সংরক্ষিত। যেকোনো সময় মুছে ফেলতে পারেন।

বিকল্পগুলো:
1. যাঁদের কাছে পৌঁছাতে পারেন, তাঁদের জন্য সাহায্যের পাতা দেখা।
2. আপনার উত্তর মুছে ফেলা।
3. পড়াশোনায় ফিরে যাওয়া।

সিদ্ধান্ত আপনার।`,
      `**উত্তর দেওয়ার জন্য ধন্যবাদ। চেক-ইন সম্পূর্ণ হয়েছে।**

কোনো স্কোর বা তকমা দেখানো হবে না, আর কিছুই এই ব্রাউজারের বাইরে যায়নি। কারও সঙ্গে কথা বলতে চাইলে সাহায্যের পাতায় কথা শোনার মতো মানুষের তথ্য আছে।

আপনি চাইলে:
- নিচে আপনার উত্তর মুছে ফেলতে পারেন
- চেক-ইন বন্ধ করে এগিয়ে যেতে পারেন

যে পদক্ষেপটি আপনার সুবিধা, সেটিই নিন।`,
    ],
  }),
};
