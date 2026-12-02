import { Navigate, Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import { useAuth } from "../../../store/auth";

export default function MasterLayout() {
  const user = useAuth((state) => state.user);
  // Admin accounts are intentionally kept inside the administration workspace.
  if (user?.role === "admin") return <Navigate to="/admin" replace />;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F1E8] text-[#171717]">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
