// app/register/page.js
// Create an account (email + password only), or try a fictional demo persona (components/AuthPage.js).

import AuthPage from "../../components/AuthPage.js";

export const metadata = { title: "Create an account | MindBridge Companion" };

export default function RegisterPage() {
  return <AuthPage mode="register" />;
}
