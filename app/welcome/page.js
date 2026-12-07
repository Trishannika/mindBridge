// app/welcome/page.js
// Welcome / About page. Shown after every login (lib/welcome.js), and
// reachable any time from "About MindVero" in the sidebar.
// All texts: data/welcomeText.js.

import WelcomePage from "../../components/WelcomePage.js";

export const metadata = { title: "About MindVero" };

export default function Page() {
  return <WelcomePage />;
}
