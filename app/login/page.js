// app/login/page.js
// Log in, or try a fictional demo persona (components/AuthPage.js).

import AuthPage from "../../components/AuthPage.js";

export const metadata = { title: "Log in | MindBridge Companion" };

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
