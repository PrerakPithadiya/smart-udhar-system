import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { User } from "../types";
import { api, ApiError } from "../lib/apiClient";

interface AuthContextType {
  user: User | null;
  users: User[];
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<boolean>;
  signup: (userData: Partial<User>) => Promise<any>;
  logout: () => void;
  refreshSession: () => Promise<boolean>;
  hasUsers: boolean;
  addSubUser: (data: { name: string; email: string; password: string }) => Promise<boolean>;
  deleteSubUser: (id: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

function mapApiUserToUser(apiUser: any): User {
  return {
    id: apiUser.id,
    name: apiUser.name,
    email: apiUser.email,
    avatar: apiUser.avatar || "/api/placeholder/40/40",
    role: (apiUser.role as User["role"]) || "admin",
    businessName: apiUser.business_name ?? undefined,
    organizationId: apiUser.organization_id ?? "",
    mobile: apiUser.mobile ?? undefined,
    joinDate: apiUser.join_date ? new Date(apiUser.join_date).toISOString() : undefined,
    createdByUserId: apiUser.created_by_user_id ?? null,
    createdByUserName: apiUser.created_by_user_name ?? null,
    createdSource: apiUser.created_source ?? null,
    credentialsProvided: apiUser.credentials_provided ?? true,
  };
}

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasUsers, setHasUsers] = useState(false);

  const loadSession = useCallback(async (): Promise<User | null> => {
    let token: string | null = null;
    try {
      token = localStorage.getItem("lumina_access_token");
    } catch (_) {
      setUser(null);
      setIsLoading(false);
      return null;
    }
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }
    try {
      const apiUser = await api.auth.me();
      const u = mapApiUserToUser(apiUser);
      setUser(u);
      return u;
    } catch (_) {
      try {
        localStorage.removeItem("lumina_access_token");
        localStorage.removeItem("lumina_refresh_token");
      } catch (_) {}
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const loadOrgUsers = useCallback(async () => {
    if (!user) {
      setUsers([]);
      return;
    }
    try {
      const list = await api.users.list();
      setUsers(
        (list || []).map((u: any) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          avatar: u.avatar || "",
          role: (u.role as User["role"]) || "user",
          businessName: u.business_name ?? undefined,
          organizationId: u.organization_id ?? "",
          mobile: u.mobile ?? undefined,
          joinDate: u.join_date ? new Date(u.join_date).toISOString() : undefined,
          createdByUserId: u.created_by_user_id ?? null,
          createdByUserName: u.created_by_user_name ?? null,
          createdSource: u.created_source ?? null,
          credentialsProvided: u.credentials_provided ?? false,
        }))
      );
    } catch (_) {
      setUsers([]);
    }
  }, [user]);

  useEffect(() => {
    loadOrgUsers();
  }, [loadOrgUsers]);

  const addSubUser = useCallback(
    async (data: { name: string; email: string; password: string }): Promise<boolean> => {
      try {
        await api.users.createMember(data);
        await loadOrgUsers();
        return true;
      } catch (_) {
        return false;
      }
    },
    [loadOrgUsers]
  );

  const deleteSubUser = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await api.users.delete(id);
        await loadOrgUsers();
        return true;
      } catch (_) {
        return false;
      }
    },
    [loadOrgUsers]
  );

  const login = async (identifier: string, password: string): Promise<boolean> => {
    try {
      const email = identifier.trim().toLowerCase();
      const data = await api.auth.login({ email, password });
      if (data?.accessToken) {
        localStorage.setItem("lumina_access_token", data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem("lumina_refresh_token", data.refreshToken);
        }
        if (data.user) {
          setUser(mapApiUserToUser(data.user));
        } else {
          await loadSession();
        }
        return true;
      }
    } catch (e) {
      if (e instanceof ApiError) {
        console.error("Login failed:", e.status, e.message);
      }
    }
    return false;
  };

  const signup = async (userData: Partial<User>): Promise<any> => {
    const email = String(userData.email || "").trim().toLowerCase();
    const password = String(userData.password || "");
    if (!email || !password) {
      return {
        success: false,
        error: "other",
        message: "Email and password are required.",
      };
    }
    try {
      const data = await api.auth.register({
        name: String(userData.name || email.split("@")[0]),
        email,
        password,
        businessName: userData.businessName,
        mobile: userData.mobile,
      });
      if (data?.accessToken) {
        localStorage.setItem("lumina_access_token", data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem("lumina_refresh_token", data.refreshToken);
        }
        if (data.user) {
          setUser(mapApiUserToUser(data.user));
        }
        return { success: true };
      }
    } catch (e) {
      if (e instanceof ApiError) {
        const message = e.message || "Registration failed.";
        const isEmailExists = e.status === 409;
        return {
          success: false,
          error: isEmailExists ? "email_exists" : "other",
          message,
        };
      }
    }
    return { success: false, error: "other", message: "Registration failed." };
  };

  const logout = () => {
    api.auth.logout().catch(() => {});
    setUser(null);
    localStorage.removeItem("lumina_access_token");
    localStorage.removeItem("lumina_refresh_token");
    localStorage.removeItem("lumina_session");
  };

  const refreshSession = async (): Promise<boolean> => {
    const u = await loadSession();
    return !!u;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        isLoading,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
        refreshSession,
        hasUsers,
        addSubUser,
        deleteSubUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
