import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInView } from "~/components/SignInView";
import { auth } from "~/server/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Study Room with Discord or Google.",
};

function safeCallbackUrl(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[] }>;
}) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  const session = await auth();
  if (session?.user) {
    redirect(callbackUrl);
  }
  const errorValue = Array.isArray(params.error) ? params.error[0] : params.error;
  return <SignInView callbackUrl={callbackUrl} authError={errorValue ?? null} />;
}
