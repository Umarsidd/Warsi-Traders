"use client";

import { useActionState, useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import {
  loginAction,
  forgotPasswordAction,
  type AuthActionState,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

const initialState: AuthActionState = {};
const REMEMBER_EMAIL_KEY = "warsi_traders_remember_email";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState("");

  const [loginState, loginFormAction, loginPending] = useActionState(
    loginAction,
    initialState
  );
  const [resetState, resetFormAction, resetPending] = useActionState(
    forgotPasswordAction,
    initialState
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) setEmail(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleLoginSubmit = () => {
    try {
      if (rememberMe && email.trim()) {
        window.localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      } else {
        window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const activeState = forgotMode ? resetState : loginState;

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-[#F7F5F2] px-4 py-8 pt-safe pb-safe sm:items-center sm:justify-center">
      <div className="mx-auto w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#790D26] text-2xl font-extrabold text-[#FFF9F1] shadow-md">
            WT
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#790D26]">
            Warsi Traders
          </h1>
          <p className="mt-1 text-xs font-medium uppercase tracking-wider text-stone-500">
            Chicken Trading ERP • Purchase • Sales • Accounts
          </p>
        </div>

        {/* Auth Card */}
        <Card className="border-stone-200/90 shadow-md">
          <CardContent className="p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-2 border-b border-stone-100 pb-3">
              <ShieldCheck className="h-5 w-5 text-[#790D26]" />
              <h2 className="text-base font-bold text-stone-900">
                {forgotMode ? "Reset Admin Password" : "Admin Sign In"}
              </h2>
            </div>

            {activeState.error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-[#DC2626]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{activeState.error}</span>
              </div>
            )}

            {activeState.success && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-[#15803D]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{activeState.success}</span>
              </div>
            )}

            {!forgotMode ? (
              <form
                key="login-form"
                action={loginFormAction}
                onSubmit={handleLoginSubmit}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-stone-700"
                  >
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@warsitraders.in"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-stone-700"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="pl-10 pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-stone-700">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 accent-[#790D26]"
                    />
                    <span>Remember me</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="min-h-[44px] px-2 text-sm font-semibold text-[#790D26] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={loginPending}
                >
                  {loginPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Login to Dashboard"
                  )}
                </Button>
              </form>
            ) : (
              <form
                key="reset-form"
                action={resetFormAction}
                className="space-y-4"
              >
                <p className="text-sm text-stone-600">
                  Enter your registered admin email to receive a password reset
                  link.
                </p>
                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-email"
                    className="block text-sm font-semibold text-stone-700"
                  >
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <Input
                      id="reset-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      placeholder="admin@warsitraders.in"
                      className="pl-10"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={resetPending}
                >
                  {resetPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending link...
                    </>
                  ) : (
                    "Send Reset Link"
                  )}
                </Button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setForgotMode(false)}
                    className="min-h-[44px] px-3 text-sm font-semibold text-stone-600 hover:underline"
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-stone-500">
          Authorized Admin Access Only • Warsi Traders ERP
        </p>
      </div>
    </div>
  );
}
