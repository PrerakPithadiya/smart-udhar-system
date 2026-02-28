import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { Icon } from "../ui/Icon";
import { useToast } from "../../context/ToastContext";
import { api } from "../../lib/apiClient";

interface LoginPageProps {
  onNavigateToSignup?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigateToSignup }) => {
  const { login } = useAuth();
  const { addToast } = useToast();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotPassword, setForgotPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!identifier || !password) {
      setError("Please enter both email/mobile and password");
      return;
    }

    setLoading(true);
    try {
      const success = await login(identifier, password);
      if (success) {
        addToast("Welcome back!", "success");
      } else {
        setError("Invalid email/mobile or password");
        addToast("Login failed. Please check your credentials.", "error");
      }
    } catch (err: any) {
      console.error("Login submission error:", err);
      const errorMessage =
        err?.message || "Something went wrong. Please try again.";
      setError(errorMessage);
      addToast(errorMessage, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider: string) => {
    addToast(`${provider} login is not configured in this demo.`, "info");
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError("");

    if (!forgotEmail.trim()) {
      setForgotError("Please enter your email");
      return;
    }

    if (!forgotPassword || !forgotConfirmPassword) {
      setForgotError("Please enter and confirm your new password");
      return;
    }

    if (forgotPassword !== forgotConfirmPassword) {
      setForgotError("Passwords do not match");
      return;
    }

    if (forgotPassword.length < 6) {
      setForgotError("Password must be at least 6 characters");
      return;
    }

    setForgotLoading(true);
    try {
      await api.auth.resetPassword({
        email: forgotEmail.trim(),
        newPassword: forgotPassword,
      });
      addToast("Password updated successfully. Please log in.", "success");
      setIsForgotModalOpen(false);
      setForgotEmail("");
      setForgotPassword("");
      setForgotConfirmPassword("");
    } catch (err: any) {
      const message = err?.message || "Failed to update password";
      setForgotError(message);
      addToast("Failed to reset password.", "error");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white dark:bg-slate-900">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:p-24 animate-fade-in">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo (Visible only on small screens) */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
              L
            </div>
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              Lumina
            </span>
          </div>

          {isForgotModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setIsForgotModalOpen(false)}
              />
              <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Reset password
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Enter your email and set a new password.
                </p>

                <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
                  {forgotError && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
                      <Icon name="alert-circle" size={16} />
                      {forgotError}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all dark:text-white"
                      placeholder="you@example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      New password
                    </label>
                    <input
                      type="password"
                      value={forgotPassword}
                      onChange={(e) => setForgotPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all dark:text-white"
                      placeholder="••••••••"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Confirm new password
                    </label>
                    <input
                      type="password"
                      value={forgotConfirmPassword}
                      onChange={(e) => setForgotConfirmPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all dark:text-white"
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsForgotModalOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm disabled:opacity-70"
                    >
                      {forgotLoading ? "Updating…" : "Update password"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Welcome Back
            </h1>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Sign in to continue to your dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 mt-8">
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm flex items-center gap-2 animate-slide-in">
                <Icon name="alert-circle" size={16} />
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email or Mobile
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon name="user" size={18} />
                </div>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all dark:text-white"
                  placeholder="Enter email or mobile number"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon name="lock" size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all dark:text-white"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none"
                >
                  <Icon name={showPassword ? "eye-off" : "eye"} size={18} />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-slate-300 rounded cursor-pointer"
                />
                <label
                  htmlFor="remember-me"
                  className="ml-2 block text-sm text-slate-600 dark:text-slate-400 cursor-pointer"
                >
                  Keep me signed in
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setForgotError("");
                  setForgotEmail("");
                  setForgotPassword("");
                  setForgotConfirmPassword("");
                  setIsForgotModalOpen(true);
                }}
                className="text-sm font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                <>
                  <Icon
                    name="loader-2"
                    className="animate-spin mr-2"
                    size={18}
                  />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white dark:bg-slate-900 text-slate-500">
                  Or continue with
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSocialLogin("Google")}
                className="flex items-center justify-center px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <span className="mr-2">G</span> Google
              </button>
              <button
                type="button"
                onClick={() => handleSocialLogin("Microsoft")}
                className="flex items-center justify-center px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg shadow-sm bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <span className="mr-2">M</span> Microsoft
              </button>
            </div>
          </form>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            {onNavigateToSignup ? (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={onNavigateToSignup}
                  className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
                >
                  Create one
                </button>
              </>
            ) : (
              "Contact your administrator to create an account."
            )}
          </p>
        </div>
      </div>

      {/* Right Side - Branding */}
      <div className="hidden lg:flex w-1/2 bg-slate-900 relative items-center justify-center overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <svg
            className="h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path d="M0 100 C 20 0 50 0 100 100 Z" fill="url(#grad1)" />
            <defs>
              <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop
                  offset="0%"
                  style={{ stopColor: "#3b82f6", stopOpacity: 1 }}
                />
                <stop
                  offset="100%"
                  style={{ stopColor: "#8b5cf6", stopOpacity: 1 }}
                />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="relative z-10 max-w-lg text-center p-12 text-white">
          <div className="w-20 h-20 bg-primary-600 rounded-2xl flex items-center justify-center text-white font-bold text-4xl mb-8 mx-auto shadow-xl">
            L
          </div>
          <h2 className="text-4xl font-bold mb-6">Lumina Analytics</h2>
          <p className="text-xl text-slate-300 mb-8 leading-relaxed">
            Manage your business finances, inventory, and customers all in one
            place with professional ease.
          </p>

          <div className="space-y-4 text-left bg-white/10 backdrop-blur-sm p-6 rounded-xl border border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-1 bg-green-500/20 rounded-full text-green-400">
                <Icon name="check" size={16} />
              </div>
              <span>Real-time financial tracking</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-1 bg-green-500/20 rounded-full text-green-400">
                <Icon name="check" size={16} />
              </div>
              <span>Inventory & Udhaar management</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-1 bg-green-500/20 rounded-full text-green-400">
                <Icon name="check" size={16} />
              </div>
              <span>AI-powered business insights</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};