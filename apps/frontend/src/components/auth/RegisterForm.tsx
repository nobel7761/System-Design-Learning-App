"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import {
  RHFZodForm,
  FormInput,
  FormTextarea,
  FormSubmitButton,
} from "@/components/shared/form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shared/shadcn";
import { useAuth } from "@/contexts/AuthContext";
import client from "@/lib/api/client";
import type { LoginResponse } from "@/lib/api/types";

const registerSchema = z.object({
  name: z.string().min(2, "নাম দিন"),
  email: z.string().email("সঠিক email দিন"),
  password: z.string().min(6, "Password কমপক্ষে ৬ অক্ষরের"),
  yearsOfExperience: z.coerce.number().min(0, "0 বা তার বেশি হতে হবে"),
  background: z
    .string()
    .min(3, "তোমার background সম্পর্কে কিছু লেখো (কমপক্ষে ৩ অক্ষর)"),
});

export function RegisterForm() {
  const router = useRouter();
  const { setToken, setUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-indigo-50 via-white to-amber-50 px-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center space-y-2">
          <div className="text-4xl">🎓</div>
          <CardTitle className="text-2xl">Achievement Academy</CardTitle>
          <p className="text-sm text-slate-500">
            নতুন account বানাও — course access admin approve করলে শুরু করতে
            পারবে
          </p>
        </CardHeader>
        <CardContent>
          <RHFZodForm
            schema={registerSchema}
            defaultValues={{
              name: "",
              email: "",
              password: "",
              yearsOfExperience: 0,
              background: "",
            }}
            onSubmit={async (values) => {
              setServerError(null);
              try {
                const res = await client.post<LoginResponse>(
                  "/auth/register",
                  values,
                );
                setToken(res.data.accessToken);
                setUser(res.data.user);
                router.push("/");
              } catch (err: unknown) {
                const axiosErr = err as {
                  response?: { data?: { message?: string | string[] } };
                };
                const msg = axiosErr.response?.data?.message;
                setServerError(
                  (Array.isArray(msg) ? msg[0] : msg) ??
                    "Registration failed — আবার চেষ্টা করো",
                );
              }
            }}
            className="space-y-4"
          >
            {() => (
              <>
                <FormInput
                  name="name"
                  label="নাম"
                  placeholder="তোমার নাম"
                  required
                />
                <FormInput
                  name="email"
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
                <FormInput
                  name="password"
                  label="Password"
                  type="password"
                  showPasswordToggle
                  autoComplete="new-password"
                  required
                />
                <FormInput
                  name="yearsOfExperience"
                  label="কত বছরের experience?"
                  type="number"
                  placeholder="যেমন: ৩"
                  min="0"
                  required
                />
                <FormTextarea
                  name="background"
                  label="তোমার background"
                  placeholder="যেমন: ৩ বছরের MERN developer / fresher, CS student"
                  rows={3}
                  required
                />
                {serverError && (
                  <p className="text-sm text-red-600">{serverError}</p>
                )}
                <FormSubmitButton
                  idleLabel="Account বানাই 🚀"
                  loadingLabel="বানাচ্ছি..."
                  className="w-full"
                />
                <p className="text-center text-sm text-slate-500">
                  আগে থেকেই account আছে?{" "}
                  <Link
                    href="/login"
                    className="text-indigo-600 hover:underline"
                  >
                    Login করো
                  </Link>
                </p>
              </>
            )}
          </RHFZodForm>
        </CardContent>
      </Card>
    </div>
  );
}
