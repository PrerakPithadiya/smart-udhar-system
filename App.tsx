import React, { useState, useEffect, useMemo } from "react";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { DataProvider, useData } from "./context/DataContext";
import { Icon } from "./components/ui/Icon";
import { Sidebar } from "./components/Layout/Sidebar";
import { Header } from "./components/Layout/Header";
import { KPICard } from "./components/Widgets/KPICard";
import { WidgetWrapper } from "./components/Widgets/WidgetWrapper";
import { AnalyticsChart } from "./components/Widgets/AnalyticsChart";
import { DataTable } from "./components/Widgets/DataTable";
import { GeminiAssistant } from "./components/Widgets/GeminiAssistant";
import { CustomerManagement } from "./components/Pages/CustomerManagement";
import { ItemManagement } from "./components/Pages/ItemManagement";
import { UdhaarManagement } from "./components/Pages/UdhaarManagement";
import { NewUdhaarEntry } from "./components/Pages/NewUdhaarEntry";
import { PaymentManagement } from "./components/Pages/PaymentManagement";
import { ItemWiseBillSearch } from "./components/Pages/ItemWiseBillSearch";
import { ProfilePage } from "./components/Pages/ProfilePage";
import { SettingsPage } from "./components/Pages/SettingsPage";
import { LoginPage } from "./components/Auth/LoginPage";
import { SignupPage } from "./components/Auth/SignupPage";
import { MOCK_CHART_DATA, MOCK_PIE_DATA, MOCK_TRANSACTIONS } from "./constants";

const DashboardContent: React.FC<{ onNavigate: (view: string) => void }> = ({
  onNavigate,
}) => {
  const { transactions } = useData();

  const metrics = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const paid = transactions
      .filter((t) => t.status === "Paid")
      .reduce((sum, t) => sum + t.amount, 0);

    const unpaid = transactions
      .filter((t) => t.status === "Unpaid")
      .reduce((sum, t) => sum + t.amount, 0);

    const overdue = transactions
      .filter((t) => {
        const due = new Date(t.dueDate);
        return t.status === "Unpaid" && due < today;
      })
      .reduce((sum, t) => sum + t.amount, 0);

    return [
      {
        id: "paid",
        label: "Total Paid",
        value: `₹ ${paid.toLocaleString("en-IN")}`,
        trend: 12.5,
        trendDirection: "up" as const,
        icon: "check-circle",
        color: "emerald",
      },
      {
        id: "unpaid",
        label: "Total Unpaid",
        value: `₹ ${unpaid.toLocaleString("en-IN")}`,
        trend: 5.2,
        trendDirection: "down" as const,
        icon: "alert-circle",
        color: "rose",
      },
      {
        id: "overdue",
        label: "Total Overdue",
        value: `₹ ${overdue.toLocaleString("en-IN")}`,
        trend: 2.1,
        trendDirection: "neutral" as const,
        icon: "clock",
        color: "amber",
      },
    ];
  }, [transactions]);

  return (
    <main className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto animate-fade-in">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-wider">
            Dashboard Overview
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Real-time financial status and quick management actions.
          </p>
        </div>
      </div>

      {/* KPI Grid + Quick Actions (Unified height grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-6">
        {metrics.map((metric) => (
          <div key={metric.id} className="h-full">
            <KPICard metric={metric as any} />
          </div>
        ))}

        {/* Quick Actions Card (4th Card) - Styled as per reference image */}
        <div className="bg-[#1e293b] dark:bg-slate-800/40 rounded-xl shadow-sm border border-slate-700/50 p-6 flex flex-col hover:shadow-lg transition-all duration-300 h-full">
          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3 flex-1">
            <button
              onClick={() => onNavigate("new-udhaar")}
              className="flex flex-col items-center justify-center p-2 rounded-xl bg-primary-900/10 dark:bg-primary-900/20 border border-primary-500/30 hover:bg-primary-600 transition-all group"
            >
              <Icon
                name="plus"
                size={18}
                className="text-primary-400 group-hover:text-white mb-2"
              />
              <span className="text-[9px] font-black uppercase text-primary-400 group-hover:text-white tracking-tighter">
                New Udhaar
              </span>
            </button>

            <button
              onClick={() => onNavigate("items")}
              className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-700/30 dark:bg-slate-700/20 border border-slate-600/50 hover:bg-slate-600 transition-all group"
            >
              <Icon
                name="package"
                size={18}
                className="text-slate-300 group-hover:text-white mb-2"
              />
              <span className="text-[9px] font-black uppercase text-slate-300 group-hover:text-white tracking-tighter">
                Add Item
              </span>
            </button>

            <button
              onClick={() => onNavigate("customers")}
              className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-700/30 dark:bg-slate-700/20 border border-slate-600/50 hover:bg-slate-600 transition-all group"
            >
              <Icon
                name="user-plus"
                size={18}
                className="text-slate-300 group-hover:text-white mb-2"
              />
              <span className="text-[9px] font-black uppercase text-slate-300 group-hover:text-white tracking-tighter">
                Add Client
              </span>
            </button>

            <button
              onClick={() => onNavigate("payments")}
              className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-700/30 dark:bg-slate-700/20 border border-slate-600/50 hover:bg-slate-600 transition-all group"
            >
              <Icon
                name="indian-rupee"
                size={18}
                className="text-slate-300 group-hover:text-white mb-2"
              />
              <span className="text-[9px] font-black uppercase text-slate-300 group-hover:text-white tracking-tighter">
                Payments
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <WidgetWrapper
          title="Revenue Analytics"
          className="lg:col-span-2 min-h-[400px]"
        >
          <AnalyticsChart type="area" data={MOCK_CHART_DATA} />
        </WidgetWrapper>

        <WidgetWrapper title="Product Category Mix" className="min-h-[400px]">
          <AnalyticsChart type="pie" data={MOCK_PIE_DATA} />
        </WidgetWrapper>
      </div>

      {/* Secondary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <WidgetWrapper
          title="AI Business Assistant"
          className="lg:col-span-1 border-primary-200 dark:border-primary-900/50 shadow-md ring-1 ring-primary-100 dark:ring-primary-900/30"
          headerAction={
            <div className="bg-gradient-to-r from-primary-500 to-purple-500 text-transparent bg-clip-text text-[10px] font-black uppercase tracking-wider px-2 py-1 bg-primary-50 dark:bg-slate-800 rounded-full border border-primary-200 dark:border-slate-600">
              Flash 3.0
            </div>
          }
        >
          <GeminiAssistant />
        </WidgetWrapper>

        <WidgetWrapper
          title="Recent Activity"
          className="lg:col-span-2 overflow-hidden"
        >
          <DataTable data={MOCK_TRANSACTIONS} />
        </WidgetWrapper>
      </div>
    </main>
  );
};

const MainLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [currentView, setCurrentView] = useState("dashboard");
  const [pendingSearch, setPendingSearch] = useState("");

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
      else setSidebarOpen(true);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    setPendingSearch("");
  };

  const handleDeepLink = (view: string, search: string) => {
    setPendingSearch(search);
    setCurrentView(view);
  };

  const renderContent = () => {
    switch (currentView) {
      case "dashboard":
        return <DashboardContent onNavigate={handleNavigate} />;
      case "customers":
        return <CustomerManagement onDeepLink={handleDeepLink} />;
      case "items":
        return <ItemManagement />;
      case "udhaar":
        return (
          <UdhaarManagement
            onNavigate={handleNavigate}
            initialSearch={pendingSearch}
          />
        );
      case "new-udhaar":
        return <NewUdhaarEntry onNavigate={handleNavigate} />;
      case "item-search":
        return <ItemWiseBillSearch onNavigate={handleNavigate} />;
      case "payments":
        return <PaymentManagement initialSearch={pendingSearch} />;
      case "profile":
        return <ProfilePage />;
      case "settings":
        return <SettingsPage />;
      default:
        return (
          <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-slate-400">
            <Icon
              name="construction"
              size={64}
              className="mb-4 text-slate-300 dark:text-slate-600"
            />
            <h2 className="text-2xl font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest">
              Under Construction
            </h2>
            <p className="mt-2">
              The {currentView} module is being initialized.
            </p>
            <button
              onClick={() => handleNavigate("dashboard")}
              className="mt-6 px-8 py-2 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors uppercase text-xs tracking-widest"
            >
              Return Home
            </button>
          </div>
        );
    }
  };

  const { loading: dataLoading, error: dataError } = useData();

  if (dataError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
        <div className="flex flex-col items-center max-w-md text-center p-8">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
            <Icon name="wifi-off" size={32} className="text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
            Unable to connect to database
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            {dataError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 transition-colors duration-200 font-sans">
      <Sidebar
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        isMobile={isMobile}
        currentView={currentView}
        onNavigate={handleNavigate}
      />

      <div
        className={`flex flex-col min-h-screen transition-all duration-300 ${
          sidebarOpen && !isMobile ? "pl-64" : "pl-20"
        }`}
      >
        <Header
          toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onNavigate={handleNavigate}
        />
        {dataLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin mb-3" />
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-widest">
                Loading your data…
              </p>
            </div>
          </div>
        ) : (
          renderContent()
        )}
      </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [showSignup, setShowSignup] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin mb-4" />
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.2em]">
            Initializing…
          </p>
        </div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!isAuthenticated || !user) {
    if (showSignup) {
      return (
        <SignupPage
          onSwitchToLogin={() => setShowSignup(false)}
          isFirstUser={false}
        />
      );
    }
    return <LoginPage onNavigateToSignup={() => setShowSignup(true)} />;
  }

  return <MainLayout />;
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <DataProvider>
            <AppContent />
          </DataProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
