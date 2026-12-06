"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
} from "lucide-react";
import {
  changePasswordAction,
  type ChangePasswordState,
} from "./actions";
import { logoutAction } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

const initialState: ChangePasswordState = {};

export default function ChangePasswordPage() {
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [state, formAction, isPending] = useActionState(
    changePasswordAction,
    initialState
  );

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
            Security Setup Required
          </p>
        </div>

        <Card className="border-stone-200/90 shadow-md">
          <CardContent className="p-5 sm:p-7">
            <div className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3">
              <KeyRound className="h-5 w-5 text-[#790D26]" />
              <h2 className="text-base font-bold text-stone-900">
                Change Initial Password
              </h2>
            </div>

            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-[#FFF9F1] p-3 text-xs text-stone-700 sm:text-sm">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <span>
                You signed in with a temporary password. Set a strong new
                password before accessing Warsi Traders ERP modules.
              </span>
            </div>

            {state.error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-[#DC2626]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{state.error}</span>
              </div>
            )}

            <form action={formAction} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="newPassword"
                  className="block text-sm font-semibold text-stone-700"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <Input
                    id="newPassword"
                    name="newPassword"
                    type={showNew ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder="Min 8 chars, A-Z, a-z, 0-9, symbol"
                    className="pl-10 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
                    aria-label={showNew ? "Hide password" : "Show password"}
                  >
                    {showNew ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-semibold text-stone-700"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    className="pl-10 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <ul className="space-y-1 rounded-xl bg-stone-50 p-3 text-xs text-stone-600">
                <li>• At least 8 characters</li>
                <li>• At least 1 uppercase, 1 lowercase, 1 number, and 1 symbol</li>
                <li>• Must be different from the initial temporary password</li>
              </ul>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isPending}
              >
                {isPending ? "Updating Password..." : "Save New Password & Continue"}
              </Button>
            </form>

            <form action={logoutAction} className="mt-3 text-center">
              <button
                type="submit"
                className="min-h-[44px] px-3 text-sm font-semibold text-stone-600 hover:underline"
              >
                Sign out and return to login
              </button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
