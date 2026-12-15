import type { Metadata } from "next";
import { SignupPanel } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return <SignupPanel />;
}
