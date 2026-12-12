import { Routes, Route, Navigate } from "react-router-dom";
import HomePortal from "./components/portal/HomePortal";
import LoginForm from "./components/auth/LoginForm";
import CadastroForm from "./components/cadastro/CadastroForm";
import ToolAccessPage from "./pages/ToolAccessPage";
import DashboardPage from "./pages/DashboardPage";

import EmailActionPage from "./pages/EmailActionPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePortal />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/cadastro" element={<CadastroForm />} />
      <Route path="/auth/action" element={<EmailActionPage />} />
      <Route path="/sso" element={<ToolAccessPage />} />
      <Route path="/painel" element={<DashboardPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
