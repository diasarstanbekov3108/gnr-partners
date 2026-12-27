import { AdminLocaleProvider } from "./locale";
import "./admin.css";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminLocaleProvider>{children}</AdminLocaleProvider>;
}
