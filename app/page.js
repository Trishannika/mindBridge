// app/page.js
// Chat page. The chat itself is a client component (components/ChatView.js).

import ChatView from "../components/ChatView.js";

export default function Home() {
  return <ChatView />;
}
