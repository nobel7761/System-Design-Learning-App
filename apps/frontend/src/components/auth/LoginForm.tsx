"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { useAuth } from "@/contexts/AuthContext";
import client from "@/lib/api/client";
import type { LoginResponse } from "@/lib/api/types";

const loginSchema = z.object({
  email: z.string().email("সঠিক email দিন"),
  password: z.string().min(6, "Password কমপক্ষে ৬ অক্ষরের"),
});

export function LoginForm() {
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
            আজকের ৩০ মিনিট — login করে শুরু করো!
          </p>
        </CardHeader>
        <CardContent>
          <RHFZodForm
            schema={loginSchema}
            defaultValues={{ email: "", password: "" }}
            onSubmit={async (values) => {
              setServerError(null);
              try {
                const res = await client.post<LoginResponse>(
                  "/auth/login",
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
                    "Login failed — email/password ঠিক আছে কিনা দেখো",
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
                <FormInput
                  name="password"
                  label="Password"
                  type="password"
                  showPasswordToggle
                  autoComplete="current-password"
                  required
                />
                <p className="text-sm text-right">
                  <Link
                    href="/forgot-password"
                    className="text-indigo-600 hover:underline"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </Link>
                </p>
                {serverError && (
                  <p className="text-sm text-red-600">{serverError}</p>
                )}
                <FormSubmitButton
                  idleLabel="শুরু করি 🚀"
                  loadingLabel="ঢুকছি..."
                  className="w-full"
                />
                <p className="text-center text-sm text-slate-500">
                  নতুন এখানে?{" "}
                  <Link
                    href="/register"
                    className="text-indigo-600 hover:underline"
                  >
                    Account বানাও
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
