"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import client from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  isSuperadmin: boolean;
  // True until the initial localStorage read (and /auth/me refresh) completes.
  // Consumers must wait for this to go false before treating a null token as
  // "logged out" — otherwise a protected page fires its API call (and 401s)
  // during the one tick before the stored token is loaded.
  isLoading: boolean;
  setToken: (token: string | null) => void;
  setUser: (user: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load token from localStorage on mount, then refresh the user's own
    // profile (role/allowedTracks can change server-side between visits).
    const storedToken =
      typeof window !== "undefined"
        ? localStorage.getItem("accessToken") || localStorage.getItem("token")
        : null;
    setTokenState(storedToken);

    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    client
      .get<AuthUser>("/auth/me")
      .then((res) => setUser(res.data))
      .catch(() => {
        // Invalid/expired token — the axios interceptor already clears storage on 401
      })
      .finally(() => setIsLoading(false));
  }, []);

  const setToken = (newToken: string | null) => {
    setTokenState(newToken);
    if (typeof window !== "undefined") {
      if (newToken) {
        localStorage.setItem("accessToken", newToken);
      } else {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("token");
      }
    }
    if (!newToken) {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isSuperadmin: user?.role === "superadmin",
        isLoading,
        setToken,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
