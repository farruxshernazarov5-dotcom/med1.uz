import { availableRoles } from "@/lib/accountRoles";
import { publicOrigin } from "@/lib/nativeApp";
import { useState, useEffect, useRef, createContext, useContext, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import { captureReferralFromUrl, getStoredReferralCode, getStoredReferralMeta, clearReferralCode } from "@/lib/referralCapture";
import { getPendingRole, clearPendingRole, ROLE_REGISTER_PATH } from "@/lib/pendingRole";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userRole: string | null;
  userRoles: string[];
  selectRole: (role: string) => boolean;
  profile: { full_name: string; phone: string; avatar_url: string; cover_url?: string | null } | null;
  signUp: (email: string, password: string, fullName: string, role?: string, phone?: string) => Promise<{ error: any; alreadyRegistered?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signInWithPhone: (phone: string) => Promise<{ error: any }>;
  verifyPhoneOtp: (phone: string, token: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const activeRole = useRef<{ userId: string; role: string } | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ full_name: string; phone: string; avatar_url: string; cover_url?: string | null } | null>(null);

  const fetchUserData = async (userId: string) => {
    const [roleRes, profileRes] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("profiles").select("full_name, phone, avatar_url, cover_url").eq("user_id", userId).maybeSingle(),
    ]);
    const assigned = availableRoles(roleRes.data ?? []);
    setUserRoles(assigned);
    let role = activeRole.current?.userId === userId && assigned.includes(activeRole.current.role)
      ? activeRole.current.role : assigned[0] ?? null;

    // Google / Microsoft OAuth va telefon orqali yangi ro'yxatdan o'tganda referal kodni biriktirish.
    const pendingRef = captureReferralFromUrl() || getStoredReferralCode();
    if (pendingRef) {
      const refMeta = getStoredReferralMeta();
      try {
        const { data: claimRes } = await supabase.rpc("claim_my_referral", {
          _code: pendingRef,
          _source: refMeta?.source ?? "oauth_return",
        });
        const res = claimRes as { ok?: boolean; error?: string } | null;
        if (res?.ok || (res?.error && ["account_too_old", "self_referral", "code_not_found", "invalid_code"].includes(res.error))) {
          clearReferralCode();
        }
      } catch { /* retry on next session hydrate */ }
    }

    // Ro'yxatdan o'tishda tanlangan rolni biriktirish (ayniqsa Google orqali kirishda).
    const pending = getPendingRole();
    if (pending) {
      // Rol ilgari biriktirilganmi? Agar ha — bu qayta kirish, ro'yxatdan o'tishga yubormaymiz.
      const alreadyHadRole = assigned.some(r => r !== "patient");
      let justClaimed = false;
      if (pending !== "patient" && !alreadyHadRole) {
        const { data: claimed } = await supabase.rpc("claim_initial_role" as any, { _role: pending });
        if (typeof claimed === "string") {
          justClaimed = claimed !== role;
          role = claimed as typeof role;
        }
      }
      clearPendingRole();
      const target = ROLE_REGISTER_PATH[role ?? "patient"];
      if (justClaimed && role === pending && target && window.location.pathname !== target) {
        window.location.replace(target);
      }
    }

    setUserRole(role);
    setProfile(profileRes.data ?? null);
    void import("@/lib/userDevices").then((m) => m.registerThisDevice(userId)).catch(() => {});
    void import("@/lib/nativePush").then((m) => m.initNativePush()).catch(() => {});
  };

  const refreshProfile = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("full_name, phone, avatar_url, cover_url").eq("user_id", user.id).maybeSingle();
    setProfile(data ?? null);
  };

  useEffect(() => {
    const syncAuthState = async (sess: Session | null) => {
      setLoading(true);
      setSession(sess);
      setUser(sess?.user ?? null);

      if (sess?.user) {
        await fetchUserData(sess.user.id);
      } else {
        setUserRoles([]);
        activeRole.current = null;
        setUserRole(null);
        setProfile(null);
      }

      setLoading(false);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, sess) => {
      void syncAuthState(sess);
    });

    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      void syncAuthState(sess);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName: string, role = "patient", phone = "") => {
    const referralCode = getStoredReferralCode();
    const referralMeta = getStoredReferralMeta();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          phone,
          ...(referralCode
            ? {
                referral_code: referralCode,
                referral_source: referralMeta?.source ?? null,
                referral_captured_at: referralMeta?.capturedAt ?? null,
              }
            : {}),
        },
        emailRedirectTo: publicOrigin(),
      },
    });
    // With email confirmation on, an existing address returns a user with no identities and no email is sent.
    const alreadyRegistered = !error && !!data?.user && (data.user.identities?.length ?? 0) === 0;
    if (!error && !alreadyRegistered && referralCode) {
      // Keep code until trigger persists referral row; clear after a short delay.
      setTimeout(() => clearReferralCode(), 5000);
    }
    return { error, alreadyRegistered };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signInWithPhone = async (phone: string) => {
    const { error } = await supabase.auth.signInWithOtp({ phone });
    return { error };
  };

  const verifyPhoneOtp = async (phone: string, token: string) => {
    const { error } = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
    return { error };
  };

  const selectRole = (role: string) => {
    if (!user || !userRoles.includes(role)) return false;
    activeRole.current = { userId: user.id, role };
    setUserRole(role);
    return true;
  };

  const signOut = async () => {
    // Unregister this phone's push address first, so a signed-out device gets no private alerts.
    try { await (await import("@/lib/nativePush")).releaseNativePush(); } catch { /* ignore */ }
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setUserRoles([]);
    activeRole.current = null;
    setUserRole(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, userRole, userRoles, selectRole, profile, signUp, signIn, signInWithPhone, verifyPhoneOtp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
