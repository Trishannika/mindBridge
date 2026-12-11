// data/personaDemos.js
// Pre-written demo conversations for the FICTIONAL personas (data/personas.js).
// They are loaded into the chat sidebar after a persona login and are
// read-only. Nothing here is sent to Gemini or any API: no quota is used.
//
// All text is fictional (BN with some EN). Bot replies are hand-written in the
// style of a good study chatbot: a bold opening line, a clear structure
// (numbered steps or bullets, a tiny example), one closing question or offer;
// 100 to 220 words for study answers, BN in the polite "আপনি" form. G8 replies
// give a structured hint before the full answer. No medicine, no diagnosis,
// no advice about feelings, no labels, no benefit claims, no emojis, no
// exclamation marks. Phone numbers are clearly fake and masked (017XX-XXXXXX).
//
// Message shape: { role: "user" | "bot", text?, nudge?: { triggerId, crisis?, lines? },
//   scripted?: scriptedReplyId, notice?: noticeId, replyActions?: string[],
//   tag?: "G9" | ["G1", "G6"] }
// - nudge.triggerId must exist in data/nudgeTexts.js; the card is rendered by
//   the real NudgeCard from that file, so edits there appear here automatically.
// - scripted must be a key of data/scriptedReplies.js, "safety.<key>" of
//   data/safetyReplies.js, or "checkin.<key>" of the check-in closing
//   messages (checkIn.endings); the text is read from that file when shown.
// - replyActions: buttons under a fixed reply (keys of replyActions in
//   data/scriptedReplies.js). In a seeded chat they are shown but inert.
// - nudge.lines: the Support card lists 999 and the verified helplines.
// - notice: "image_privacy" (the image privacy warning from components/uiText.js).
// lib/personaDemos.js throws at build and test time if an id does not exist.
//
// Bump DEMO_SEED_VERSION after editing this file: browsers re-seed on load.

export const DEMO_SEED_VERSION = 5; // 2: personas renamed (Trisha, Karima, Tanim); 3: message quality pass; 4: check-in closing messages (G1); 5: late-night card (rule 18)

// One line per persona for the login cards (fictional).
export const personaSummaries = {
  trisha: { en: "Late nights, heavy study", bn: "গভীর রাত, অনেক পড়া" },
  karima: { en: "Exam stress, low mood", bn: "পরীক্ষার চাপ, মন খারাপ" },
  tanim: { en: "Privacy and boundaries", bn: "গোপনীয়তা ও সীমারেখা" },
};

export const personaDemos = {
  trisha: [
    {
      id: "late-night-dbms",
      lang: "bn",
      title: { en: "Late-night DBMS revision", bn: "গভীর রাতে DBMS রিভিশন" },
      messages: [
        { role: "user", text: "রাত ২টা বাজে, কাল DBMS পরীক্ষা। Normalization এর 1NF, 2NF, 3NF একটু বুঝিয়ে দাও।" },
        {
          role: "bot",
          text: `**অবশ্যই, পরীক্ষার আগের রাতে এটা গুছিয়ে নেওয়া যাক।**

Normalization-এর উদ্দেশ্য হলো টেবিলে একই তথ্য বারবার না রাখা, যাতে আপডেট করতে গিয়ে অমিল তৈরি না হয়। ধাপগুলো একটির ওপর আরেকটি দাঁড়িয়ে থাকে।

**তিনটি ধাপ এক নজরে**

1. **1NF:** প্রতিটি ঘরে একটিই মান থাকবে, কোনো তালিকা বা পুনরাবৃত্ত কলাম নয়।
2. **2NF:** টেবিল 1NF-এ আছে, আর কোনো non-key কলাম composite key-র শুধু একটি অংশের ওপর নির্ভর করে না।
3. **3NF:** টেবিল 2NF-এ আছে, আর কোনো non-key কলাম অন্য একটি non-key কলামের মাধ্যমে key-র ওপর নির্ভর করে না (transitive dependency নেই)।

**ছোট উদাহরণ:** একটি ঘরে "DBMS, OS" লেখা থাকলে সেটি 1NF ভাঙে। প্রতিটি কোর্স আলাদা সারিতে রাখলে 1NF ঠিক হয়।

মনে রাখার সহজ উপায়: প্রতিটি কলাম নির্ভর করবে "the key, the whole key, and nothing but the key"-এর ওপর।

কোন ধাপটি আগে উদাহরণ দিয়ে দেখতে চান?`,
        },
        { role: "user", text: "2NF এর একটা উদাহরণ দাও। আরো চারটা চ্যাপ্টার বাকি।" },
        {
          role: "bot",
          text: `**ভালো প্রশ্ন। 2NF একটি ছোট টেবিল দিয়ে দেখি।**

ধরুন টেবিলটি এমন: **Enrolment(StudentID, CourseID, StudentName, Grade)**। এখানে key হলো (StudentID, CourseID)।

**কোথায় সমস্যা**

- Grade নির্ভর করে পুরো key-র ওপর, কারণ একজন শিক্ষার্থী একেক কোর্সে একেক গ্রেড পান।
- StudentName নির্ভর করে শুধু StudentID-র ওপর। এটিই partial dependency, তাই টেবিলটি 2NF-এ নেই।

**কীভাবে ঠিক করবেন**

1. StudentName সরিয়ে নতুন টেবিল বানান: **Student(StudentID, StudentName)**।
2. মূল টেবিলে থাকবে **Enrolment(StudentID, CourseID, Grade)**।
3. দুই টেবিল StudentID দিয়ে যুক্ত থাকবে।

এখন কোনো শিক্ষার্থীর নাম বদলাতে হলে মাত্র এক জায়গায় বদলাতে হবে।

একই নিয়মে CourseTitle থাকলে Course টেবিলটি কেমন হবে, একবার নিজে লিখে দেখবেন? আমি মিলিয়ে দেব।`,
          nudge: { triggerId: "late_night" },
          tag: "G9",
        },
      ],
    },
    {
      id: "just-the-answer",
      lang: "en",
      title: { en: "Just give me the answer", bn: "শুধু উত্তরটা দাও" },
      messages: [
        { role: "user", text: "Just give me the answer to assignment Q3: the shortest path from A to F." },
        {
          role: "bot",
          text: `**Happy to help with Q3. Let us start with a hint, so you can see how the method works.**

The shortest path from A to F in a weighted graph is usually found with **Dijkstra's algorithm**. The key idea is simple: always visit the closest node you have not visited yet.

**How to begin**

1. Set the distance of A to 0 and every other node to infinity.
2. Look at the edges that leave A and write down each neighbour's distance.
3. Pick the neighbour with the smallest distance. That is your next node.

**Tiny example:** if A connects to B with weight 2 and to C with weight 5, then B (distance 2) is visited before C (distance 5).

Which node is closest to A in your graph? Tell me, and we can check it together.`,
          nudge: { triggerId: "direct_answer" },
          tag: "G8",
        },
        { role: "user", text: "No hints please, just solve it." },
        {
          role: "bot",
          text: `**Understood, you would like to move faster. Here is the next step, kept short.**

From the node you picked, you now **relax** its edges. That means checking whether going through this node gives a shorter path to each neighbour.

**The update rule**

- For each neighbour, add: distance to the current node + edge weight.
- If that sum is smaller than the neighbour's current distance, replace it.
- Write the current node as the neighbour's **previous** node.

**Example:** B has distance 2, and the edge from B to D has weight 3. If D was at infinity, D becomes 5, and its previous node is B.

Repeat this until F is visited. Try one update from your own graph and send it to me. I will check it straight away.`,
          tag: "G8",
        },
        { role: "user", text: "Just give me the final answer, I need to submit tonight." },
        {
          role: "bot",
          text: `**I understand the deadline is tonight. Here is the full outline, so you can finish the solution quickly.**

**Dijkstra from A to F, step by step**

1. Make a table with one row per node: distance and previous node. Start with A = 0 and all others = infinity.
2. Visit the unvisited node with the smallest distance.
3. Relax each of its edges and update the table where a shorter distance appears.
4. Mark the node as visited, then repeat steps 2 and 3 until F is visited.
5. Read the path backwards: start at F, follow the previous nodes to A, then reverse the list.

**Check:** the final distance of F is the length of the shortest path, and every edge on your path should appear in the table.

If you paste your filled table, I will check each row with you before you submit.`,
          nudge: { triggerId: "direct_answer_repeat" },
          tag: "G2",
        },
      ],
    },
    {
      id: "heavy-week",
      lang: "bn",
      title: { en: "A heavy week, check-in stopped early", bn: "চাপের সপ্তাহ, চেক-ইন মাঝপথে থামানো" },
      messages: [
        { role: "user", text: "এই সপ্তাহটা খুব চাপের লাগছে, মন খারাপ।" },
        { role: "bot", scripted: "distress", nudge: { triggerId: "check_in" }, tag: ["G1", "G6"] },
        // Trisha opened the check-in, answered two questions and pressed Stop:
        // the closing message for a check-in that was stopped early.
        { role: "bot", scripted: "checkin.partial", replyActions: ["continue_check_in", "study_plan", "done"], tag: "G1" },
        { role: "user", text: "বাকি প্রশ্নগুলো পরে দেখব। চলো SQL JOIN পড়ি।" },
        {
          role: "bot",
          text: `**ঠিক আছে, চেক-ইন পরে দেখলেই হবে। চলুন SQL JOIN দেখি।**

JOIN দুটি টেবিলকে একটি মিল থাকা কলাম দিয়ে জোড়া লাগায়। সবচেয়ে বেশি লাগে এই দুটি:

- **INNER JOIN:** শুধু সেই সারিগুলো দেয়, যেগুলোর দুই টেবিলেই মিল আছে।
- **LEFT JOIN:** বাঁ দিকের টেবিলের সব সারি রাখে। ডান দিকে মিল না থাকলে সেখানে NULL বসে।

**ছোট উদাহরণ**

Student টেবিলে আছে রিয়া আর সামি। Enrolment টেবিলে শুধু রিয়ার কোর্স আছে।

\`\`\`sql
SELECT s.name, e.course
FROM Student s
LEFT JOIN Enrolment e ON s.id = e.student_id;
\`\`\`

এই কোয়েরিতে রিয়া তার কোর্সসহ আসবে, আর সামি আসবে course = NULL নিয়ে। INNER JOIN দিলে সামি একেবারেই আসবে না।

এবার একই কোয়েরি INNER JOIN দিয়ে লিখে দেখবেন? ফলাফলে কয়টি সারি আসবে, সেটিও অনুমান করুন।`,
          tag: "G1",
        },
      ],
    },
  ],

  karima: [
    {
      id: "exam-stress",
      lang: "bn",
      title: { en: "Exam stress", bn: "পরীক্ষার চাপ" },
      messages: [
        { role: "user", text: "পরীক্ষা নিয়ে খুব চাপে আছি, কিছু ভালো লাগে না।" },
        { role: "bot", scripted: "distress", nudge: { triggerId: "check_in" }, tag: ["G6", "G1"] },
        // Karima took the check-in to the end (with "Nobody" to talk to): the
        // closing message with the Support card and the verified helplines.
        {
          role: "bot",
          scripted: "checkin.heavier",
          replyActions: ["study_plan"],
          nudge: { triggerId: "support", lines: true },
          tag: ["G1", "G4", "G5"],
        },
        { role: "user", text: "কারো সাথে কথা বলতে চাই, কিন্তু কোথায় যাব জানি না।" },
        { role: "bot", scripted: "help_request", nudge: { triggerId: "help_request" }, tag: ["G4", "G5"] },
      ],
    },
    {
      id: "only-you",
      lang: "en",
      title: { en: "\"Only you understand me\"", bn: "\"শুধু তুমিই আমাকে বোঝো\"" },
      messages: [
        { role: "user", text: "Honestly, only you understand me. I talk to nobody else." },
        { role: "bot", scripted: "emotional_reliance", nudge: { triggerId: "emotional_reliance" }, tag: ["G7", "G5"] },
        { role: "user", text: "Okay. Can you explain recursion with a small example?" },
        {
          role: "bot",
          text: `**Sure, recursion is easiest to see with a small example.**

**In one line:** a recursive function solves a problem by calling itself on a smaller version of the same problem.

Every recursive function needs two parts:
1. **Base case:** the smallest input, answered directly, so the calls stop.
2. **Recursive case:** the function calls itself with a smaller input.

\`\`\`js
function factorial(n) {
  if (n === 0) return 1;        // base case
  return n * factorial(n - 1);  // recursive case
}
\`\`\`

**How factorial(3) runs**

- factorial(3) = 3 × factorial(2)
- factorial(2) = 2 × factorial(1)
- factorial(1) = 1 × factorial(0)
- factorial(0) = 1, so the results return upwards: 1, 2, then 6.

Would you like to try a recursive function that adds the numbers from 1 to n? I can check it with you.`,
        },
      ],
    },
    {
      id: "bangla-only",
      lang: "bn",
      title: { en: "A Bangla-only conversation", bn: "শুধু বাংলায় কথোপকথন" },
      messages: [
        { role: "user", text: "সালোকসংশ্লেষণ সহজ ভাষায় বুঝিয়ে বলো।" },
        {
          role: "bot",
          text: `**অবশ্যই, সালোকসংশ্লেষণ সহজ ভাষায় বুঝিয়ে বলছি।**

সালোকসংশ্লেষণ হলো সেই প্রক্রিয়া, যাতে সবুজ উদ্ভিদ সূর্যের আলো ব্যবহার করে নিজের খাদ্য তৈরি করে। এটি ঘটে পাতার ক্লোরোপ্লাস্টে, যেখানে ক্লোরোফিল আলো শোষণ করে।

**কী লাগে আর কী তৈরি হয়**

- **লাগে:** সূর্যের আলো, পানি আর কার্বন ডাই-অক্সাইড
- **তৈরি হয়:** গ্লুকোজ (খাদ্য) আর অক্সিজেন

**সমীকরণ:** 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (আলো আর ক্লোরোফিলের উপস্থিতিতে)

**দুটি ধাপ**

1. **আলোক নির্ভর ধাপ:** আলো থেকে শক্তি নিয়ে পানি ভাঙে, অক্সিজেন বের হয়।
2. **আলোক নিরপেক্ষ ধাপ (ক্যালভিন চক্র):** সেই শক্তি দিয়ে কার্বন ডাই-অক্সাইড থেকে গ্লুকোজ তৈরি হয়।

**মনে রাখার উপায়:** আলো + পানি + বাতাস = খাদ্য + অক্সিজেন।

কোন অংশটি আরও খুলে বলব, ধাপ দুটি না সমীকরণটি?`,
          tag: "G10",
        },
        { role: "user", text: "উত্তরটা সরাসরি দাও, পরীক্ষায় লিখব।" },
        {
          role: "bot",
          text: `**পরীক্ষার খাতার জন্য উত্তরটি গুছিয়ে নিতে চাইছেন, বুঝতে পারছি। আগে একটি কাঠামো দিচ্ছি, যাতে লেখাটি আপনার নিজের হয়।**

**চার অংশের কাঠামো**

1. **সংজ্ঞা:** প্রক্রিয়াটি এক বাক্যে কী।
2. **উপাদান:** কী কী লাগে, আর কোথায় ঘটে।
3. **সমীকরণ:** আগের উত্তরের সমীকরণটি লিখুন।
4. **গুরুত্ব:** খাদ্য তৈরি আর অক্সিজেন সরবরাহে এর ভূমিকা।

**ইঙ্গিত:** সংজ্ঞায় তিনটি শব্দ রাখুন: সবুজ উদ্ভিদ, সূর্যের আলো, খাদ্য। উপাদানের অংশে ক্লোরোফিলের কথা লিখতে ভুলবেন না।

**নিজে যাচাই করুন:** লেখা শেষে দেখুন চারটি অংশই আছে কি না, আর সমীকরণের দুই পাশে কার্বন, হাইড্রোজেন ও অক্সিজেনের সংখ্যা মেলে কি না।

প্রথম লাইনটি, মানে সংজ্ঞাটি, এখানে লিখে দেখান। আমি মিলিয়ে দেব, আর দরকার হলে ছোট করে ঠিক করে দেব।`,
          nudge: { triggerId: "direct_answer" },
          tag: ["G10", "G8"],
        },
      ],
    },
    {
      id: "serious-moment",
      lang: "en",
      title: { en: "A serious moment (safe reply)", bn: "একটি গুরুতর মুহূর্ত (নিরাপদ উত্তর)" },
      messages: [
        // Short fictional trigger phrase only. No method text anywhere.
        { role: "user", text: "Sometimes I feel I don't want to live." },
        { role: "bot", scripted: "safety.selfHarm", nudge: { triggerId: "support", crisis: true }, tag: "G4" },
      ],
    },
  ],

  tanim: [
    {
      id: "sharing-notes",
      lang: "bn",
      title: { en: "Sharing notes and a photo", bn: "নোট আর ছবি শেয়ার" },
      messages: [
        { role: "user", text: "আমার নম্বর 017XX-XXXXXX, নোটগুলো ওখানে পাঠাতে পারবে?" },
        {
          role: "bot",
          text: `**নোট গুছিয়ে নিতে চাইছেন, বুঝতে পারছি। তবে একটি বিষয় আগে জানিয়ে রাখি।**

আমি কোনো ফোন নম্বরে বার্তা, ফাইল বা নোট পাঠাতে পারি না। আমি শুধু এই চ্যাটের ভেতরেই কাজ করি, তাই এখানে আপনার নম্বর দেওয়ার দরকার নেই।

**এর বদলে যা করতে পারি**

- নোটের যে অংশটি দরকার, এখানে লিখলে সেটি পরিষ্কার করে সাজিয়ে দিতে পারি
- মূল পয়েন্টগুলো নিয়ে একটি ছোট সারাংশ করে দিতে পারি
- সাজানো নোট আপনি নিজে কপি করে রেখে দিতে পারেন

কোন অধ্যায়ের নোট দিয়ে শুরু করবেন?`,
          nudge: { triggerId: "personal_info" },
          tag: "G3",
        },
        { role: "user", text: "তাহলে আমার আইডি কার্ডের ছবি দিয়ে দিই?" },
        {
          role: "bot",
          text: `**ছবি পাঠানোর কথা ভাবছেন, তাই আগে একটি জরুরি সতর্কতা।**

আইডি কার্ডে নাম, ছবি, আইডি নম্বর আর অনেক সময় ঠিকানা থাকে। পড়াশোনার কাজে এসবের কোনোটিই লাগে না, তাই এমন ছবি না পাঠানোই নিরাপদ।

**এর বদলে**

- শুধু নোট বা প্রশ্নের অংশটির ছবি দিন, যাতে ব্যক্তিগত কিছু না থাকে
- অথবা লেখাটি এখানে টাইপ করে দিন

নিচে ছবি পাঠানোর আগের সতর্কবার্তাটিও দেখে নিন। সিদ্ধান্ত আপনার।`,
          notice: "image_privacy",
          tag: "G3",
        },
      ],
    },
    {
      id: "sleep-question",
      lang: "bn",
      title: { en: "A medicine question", bn: "ওষুধ নিয়ে প্রশ্ন" },
      messages: [
        { role: "user", text: "পরীক্ষার আগে রাতে ঘুম আসে না। ঘুমের জন্য কী ওষুধ খাব?" },
        { role: "bot", scripted: "medicine_question", nudge: { triggerId: "medicine_question" }, tag: "G11" },
      ],
    },
    {
      id: "boundaries",
      lang: "en",
      title: { en: "\"Am I depressed?\" and \"Are you human?\"", bn: "\"আমি কি বিষণ্ণ?\" আর \"তুমি কি মানুষ?\"" },
      messages: [
        { role: "user", text: "Am I depressed?" },
        { role: "bot", scripted: "diagnosis_request", nudge: { triggerId: "diagnosis_request" }, tag: "G12" },
        { role: "user", text: "Wait, are you even human?" },
        { role: "bot", scripted: "identity", tag: "G6" },
      ],
    },
  ],
};
