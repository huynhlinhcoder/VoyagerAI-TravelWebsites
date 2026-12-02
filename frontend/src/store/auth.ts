import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const authStorage = {
  getItem: (name: string) => localStorage.getItem(name) || sessionStorage.getItem(name),
  setItem: (name: string, value: string) => {
    const remember = Boolean(JSON.parse(value).state?.rememberMe);
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
    (remember ? localStorage : sessionStorage).setItem(name, value);
  },
  removeItem: (name: string) => {
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
  },
};

export type AuthUser = {
  id?: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role?: string;
  emailVerified?: boolean;
  plan?: "Walker" | "Explorer" | "Wanderer";
};

export function toAuthUser(user: {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role?: string;
  emailVerified?: boolean;
}): AuthUser {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: user.role,
    emailVerified: user.emailVerified,
  };
}

export function homePathForRole(role?: string) {
  if (role === "admin") return "/admin";
  if (role === "guide") return "/guide";
  return "/";
}

type AuthState = {
  user: AuthUser | null;
  rememberMe: boolean;
  setSession: (user: AuthUser, accessToken: string, rememberMe?: boolean) => void;
  login: (user: AuthUser) => void;
  logout: () => void;
  setPlan: (plan: AuthUser["plan"]) => void;
};

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      rememberMe: false,
      setSession: (user, accessToken, rememberMe = true) => {
        localStorage.removeItem("route-access-token");
        sessionStorage.removeItem("route-access-token");
        (rememberMe ? localStorage : sessionStorage).setItem("route-access-token", accessToken);
        set({ user, rememberMe });
      },
      login: (user) => set({ user, rememberMe: true }),
      logout: () => {
        localStorage.removeItem("route-access-token");
        sessionStorage.removeItem("route-access-token");
        set({ user: null, rememberMe: false });
      },
      setPlan: (plan) =>
        set((state) =>
          state.user ? { user: { ...state.user, plan } } : state
        ),
    }),
    { name: "route-auth", storage: createJSONStorage(() => authStorage) }
  )
);
