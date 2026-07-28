"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import {
  RHFZodForm,
  FormInput,
  FormSubmitButton,
} from "@/components/shared/form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shared/shadcn";
import client from "@/lib/api/client";

const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password কমপক্ষে ৬ অক্ষরের"),
});

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [serverError, setServerError] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-amber-50 px-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center space-y-2">
          <div className="text-4xl">🔒</div>
          <CardTitle className="text-2xl">নতুন পাসওয়ার্ড সেট করুন</CardTitle>
        </CardHeader>
        <CardContent>
          {!token ? (
            <p className="text-sm text-center text-red-600">
              Reset link অবৈধ। আবার &ldquo;পাসওয়ার্ড ভুলে গেছেন&rdquo; থেকে
              চেষ্টা করুন।
            </p>
          ) : (
            <RHFZodForm
              schema={resetPasswordSchema}
              defaultValues={{ password: "" }}
              onSubmit={async (values) => {
                setServerError(null);
                try {
                  await client.post("/auth/reset-password", {
                    token,
                    password: values.password,
                  });
                  router.push("/login");
                } catch (err: unknown) {
                  const axiosErr = err as {
                    response?: { data?: { message?: string | string[] } };
                  };
                  const msg = axiosErr.response?.data?.message;
                  setServerError(
                    (Array.isArray(msg) ? msg[0] : msg) ??
                      "পাসওয়ার্ড পরিবর্তন করা যায়নি, আবার চেষ্টা করুন",
                  );
                }
              }}
              className="space-y-4"
            >
              {() => (
                <>
                  <FormInput
                    name="password"
                    label="নতুন Password"
                    type="password"
                    showPasswordToggle
                    autoComplete="new-password"
                    required
                  />
                  {serverError && (
                    <p className="text-sm text-red-600">{serverError}</p>
                  )}
                  <FormSubmitButton
                    idleLabel="পাসওয়ার্ড সেট করো"
                    loadingLabel="সেট করছি..."
                    className="w-full"
                  />
                </>
              )}
            </RHFZodForm>
          )}
          <p className="text-sm text-center text-slate-500 mt-4">
            <Link href="/login" className="text-indigo-600 hover:underline">
              লগইন পেজে ফিরে যান
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
