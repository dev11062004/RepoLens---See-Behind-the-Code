"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, loginWithCredentials, setTokenFromCallback } =
    useAuth();

  const verificationFailed = searchParams.get("verification") === "failed";
  const emailVerified = searchParams.get("email_verified") === "true";
  const callbackAccessToken = searchParams.get("access_token");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    verificationFailed ? "Email verification link is invalid or expired." : null,
  );
  const [notice, setNotice] = useState<string | null>(
    emailVerified && callbackAccessToken
      ? "Email verified! Signing you in..."
      : null,
  );

  const rawNext = searchParams.get("next") || "/workspace";
  const nextUrl =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/workspace";

  useEffect(() => {
    if (!emailVerified || !callbackAccessToken) return;

    let active = true;
    setTokenFromCallback(callbackAccessToken).then((verifiedUser) => {
      if (!active) return;
      if (verifiedUser) {
        router.replace(nextUrl);
      } else {
        setNotice(null);
        setError("Could not validate verification session. Please log in.");
      }
    });

    return () => {
      active = false;
    };
  }, [callbackAccessToken, emailVerified, nextUrl, router, setTokenFromCallback]);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(nextUrl);
    }
  }, [isLoading, nextUrl, router, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await loginWithCredentials(email.trim(), password);
      router.push(nextUrl);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to sign in. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 pt-28 pb-12">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-1.5">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Sign in to RepoLens
          </CardTitle>
          <CardDescription>
            Access your saved repository analyses, RAG Q&amp;A, and onboarding
            guides.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {notice && (
              <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-medium text-foreground"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="text-xs font-medium text-foreground"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 size-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-10"
              disabled={submitting || isLoading}
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </Button>
          </CardContent>
        </form>

        <CardFooter className="justify-center text-xs text-muted-foreground">
          <span>
            Don&apos;t have an account?{" "}
            <Link
              href={
                nextUrl !== "/workspace"
                  ? `/signup?next=${encodeURIComponent(nextUrl)}`
                  : "/signup"
              }
              className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
            >
              Create one
            </Link>
          </span>
        </CardFooter>
      </Card>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 pt-28">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
