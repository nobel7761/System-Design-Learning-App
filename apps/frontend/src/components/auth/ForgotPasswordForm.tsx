"use client";

import Link from "next/link";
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

const forgotPasswordSchema = z.object({
  email: z.string().email("সঠিক email দিন"),
});

export function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-amber-50 px-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center space-y-2">
          <div className="text-4xl">🔑</div>
          <CardTitle className="text-2xl">পাসওয়ার্ড ভুলে গেছেন?</CardTitle>
          <p className="text-sm text-slate-500">
            Email দিন — reset link পাঠানো হবে
          </p>
        </CardHeader>
        <CardContent>
          {sentMessage ? (
            <p className="text-sm text-center text-slate-600">{sentMessage}</p>
          ) : (
            <RHFZodForm
              schema={forgotPasswordSchema}
              defaultValues={{ email: "" }}
              onSubmit={async (values) => {
                setServerError(null);
                try {
                  const res = await client.post<{ message: string }>(
                    "/auth/forgot-password",
                    values,
                  );
                  setSentMessage(res.data.message);
                } catch (err: unknown) {
                  const axiosErr = err as {
                    response?: { data?: { message?: string | string[] } };
                  };
                  const msg = axiosErr.response?.data?.message;
                  setServerError(
                    (Array.isArray(msg) ? msg[0] : msg) ??
                      "কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন",
                  );
                }
              }}
              className="space-y-4"
            >
              {() => (
                <>
                  <FormInput
                    name="email"
                    label="Email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                  {serverError && (
                    <p className="text-sm text-red-600">{serverError}</p>
                  )}
                  <FormSubmitButton
                    idleLabel="Reset link পাঠাও"
                    loadingLabel="পাঠাচ্ছি..."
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
