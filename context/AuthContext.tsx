import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types";
import { supabase } from "../lib/supabase";

export type SignupResult =
  | { success: true; message?: string }
  | { success: false; error: "email_exists" | "other"; message?: string };

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  users: User[];
  login: (identifier: string, password: string) => Promise<boolean>;
  signup: (userData: Partial<User>) => Promise<SignupResult>;
  addSubUser: (userData: Partial<User>) => Promise<boolean>;
  logout: () => Promise<void>;
  isLoading: boolean;
  hasUsers: boolean; // To check if any user exists (First time flow)
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasUsers, setHasUsers] = useState(false);

  const mapDbUserToUser = (u: any): User => ({
    id: u.id,
    name: u.name,
    email: u.email,
    avatar: u.avatar,
    role: u.role,
    businessName: u.business_name,
    organizationId: u.organization_id,
    mobile: u.mobile,
    joinDate: u.join_date,
    createdByUserId: u.created_by_user_id,
    createdSource: u.created_source,
    credentialsProvided: u.credentials_provided,
  });

  const loadUsersList = async () => {
    try {
      const { data, error } = await supabase.from("users").select("*");
      if (!error && data) {
        setUsers((data || []).map(mapDbUserToUser));
        setHasUsers((data || []).length > 0);
        return;
      }
      throw error ?? new Error("Failed to load users");
    } catch (err) {
      console.warn("Failed to load users from Supabase:", err);
      setUsers([]);
      setHasUsers(true); // Assume users may exist for security
    }
  };

  const loadProfileForAuthUser = async (
    authUserId: string,
  ): Promise<boolean> => {
    const { data: profile, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", authUserId)
      .maybeSingle();

    if (!error && profile) {
      setUser(mapDbUserToUser(profile));
      localStorage.setItem("lumina_session", authUserId);
      return true;
    }

    // If profile row doesn't exist yet, still keep the auth session but user becomes null.
    setUser(null);
    return false;
  };

  // Initialize from Supabase Auth session
  useEffect(() => {
    // TEMPORARY: Simulate an authenticated user for demo purposes
    // This bypasses the login requirement and directly loads a mock user
    const mockUser: User = {
      id: 'demo-user-id',
      name: 'Demo User',
      email: 'demo@example.com',
      avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Demo+User',
      role: 'admin',
      businessName: 'Demo Business',
      organizationId: 'demo-org-id',
      mobile: '+1234567890',
      joinDate: new Date().toISOString(),
      createdByUserId: null,
      createdSource: 'demo',
      credentialsProvided: true,
    };
    
    setUser(mockUser);
    setIsLoading(false);
    
    // Load users list
    loadUsersList().catch(e => {
      console.warn("Failed to load users list:", e);
      setHasUsers(true);
      setUsers([]);
    });
    
    // Set a mock session in localStorage
    localStorage.setItem("lumina_session", "demo-user-id");
    
    // Set timeout to ensure loading is eventually set to false
    const timeoutId = setTimeout(() => {
      if (isLoading) {
        setIsLoading(false);
      }
    }, 2000); // 2 seconds
    
    return () => {
      clearTimeout(timeoutId);
    };
  }, []);



  // TEMPORARY: Mock login function for demo mode
  const login = async (
    identifier: string,
    password: string,
  ): Promise<boolean> => {
    // In demo mode, login always succeeds
    console.log(`Demo login attempted with: ${identifier}`);
    return true;
  };

  const signup = async (userData: Partial<User>): Promise<SignupResult> => {
    const email = String(userData.email || "")
      .trim()
      .toLowerCase();
    const password = String(userData.password || "");
    if (!email || !password)
      return {
        success: false,
        error: "other",
        message: "Email and password are required.",
      };

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: userData.name || "User",
          business_name: userData.businessName || null,
          mobile: userData.mobile || null,
        },
      },
    });

    if (authError) {
      const msg = (authError.message || "").toLowerCase();
      const code = (authError.code || "").toLowerCase();
      if (
        code === "user_already_registered" ||
        msg.includes("user already registered") ||
        msg.includes("email already registered")
      ) {
        return { success: false, error: "email_exists" };
      }
      return {
        success: false,
        error: "other",
        message: authError.message || "Sign up failed. Please try again.",
      };
    }

    const authUserId = authData.user?.id;
    if (!authUserId)
      return {
        success: false,
        error: "other",
        message: "Account could not be created. Please try again.",
      };

    // Do not block on empty identities: in some Supabase configs (e.g. Confirm email) new signups can have empty identities.
    // We rely on profile upsert: only treat 23505 (unique violation on email) as duplicate email.

    const profilePayload = {
      id: authUserId,
      name: userData.name || "User",
      email,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userData.name || "User")}`,
      role: "admin",
      business_name: userData.businessName || null,
      organization_id: authUserId,
      mobile: userData.mobile || null,
      join_date: new Date().toISOString(),
      created_by_user_id: null,
      created_source: "self",
      credentials_provided: true,
    };

    const profileForRpc = {
      name: profilePayload.name,
      email: profilePayload.email,
      avatar: profilePayload.avatar,
      role: profilePayload.role,
      business_name: profilePayload.business_name,
      mobile: profilePayload.mobile,
      join_date: profilePayload.join_date,
      created_by_user_id: profilePayload.created_by_user_id,
      created_source: profilePayload.created_source,
      credentials_provided: profilePayload.credentials_provided,
    };

    // Wait for session (Supabase may set it asynchronously after signUp)
    let session = authData.session;
    if (!session) {
      const { data: sessionData } = await supabase.auth.getSession();
      session = sessionData.session;
    }
    for (let i = 0; i < 3 && !session; i++) {
      await new Promise((r) => setTimeout(r, 400));
      const { data: sessionData } = await supabase.auth.getSession();
      session = sessionData.session;
    }

    const tryUpsertProfile = async (): Promise<boolean> => {
      const { error: rpcError } = await supabase.rpc("upsert_user_profile", {
        p_profile: profileForRpc,
      });
      if (!rpcError) return true;
      if (rpcError.code === "23505") return false; // duplicate email, caller will handle
      const isUnauth =
        rpcError.message?.toLowerCase().includes("not authenticated") ||
        rpcError.code === "PGRST301";
      if (isUnauth) return false;
      const { error: directError } = await supabase
        .from("users")
        .upsert(profilePayload, { onConflict: "id" });
      return !directError;
    };

    let profileSaved = false;
    profileSaved = await tryUpsertProfile();
    if (!profileSaved && session) {
      await new Promise((r) => setTimeout(r, 300));
      profileSaved = await tryUpsertProfile();
    }
    if (!profileSaved) {
      const { error: rpcErr } = await supabase.rpc("upsert_user_profile", {
        p_profile: profileForRpc,
      });
      if (rpcErr?.code === "23505")
        return { success: false, error: "email_exists" };
      const direct = await supabase
        .from("users")
        .upsert(profilePayload, { onConflict: "id" });
      if (direct.error?.code === "23505")
        return { success: false, error: "email_exists" };
      if (direct.error) {
        const isPolicyError =
          direct.error.code === "42501" ||
          direct.error.message?.toLowerCase().includes("policy");
        if (isPolicyError) {
          return {
            success: true,
            message:
              "Your account was created. Please check your email to confirm your account, then sign in.",
          };
        }
        return {
          success: false,
          error: "other",
          message:
            direct.error.message ||
            "Could not save your profile. Please try again.",
        };
      }
    }

    await loadUsersList();
    let loaded = await loadProfileForAuthUser(authUserId);
    if (!loaded) {
      await new Promise((r) => setTimeout(r, 400));
      await loadProfileForAuthUser(authUserId);
    }
    // Ensure the auth session is reflected immediately after signup
    for (let i = 0; i < 3; i++) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user?.id === authUserId) {
        await loadProfileForAuthUser(authUserId);
        break;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    return { success: true };
  };

  const addSubUser = async (userData: Partial<User>): Promise<boolean> => {
    // Not implemented with Supabase Auth in this simplified migration.
    // In production, sub-users should be created via an admin-only server-side workflow.
    return false;
  };

  // TEMPORARY: Mock logout function for demo mode
  const logout = async () => {
    // In demo mode, logout is a no-op
    console.log('Demo logout attempted');
  };

  // TEMPORARY: Always return isAuthenticated as true for demo mode
  const isAuthenticated = !!user || true;

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        users,
        login,
        signup,
        addSubUser,
        logout,
        isLoading,
        hasUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
