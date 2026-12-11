import { AppHeader } from "@/components/Chrome";
import { Foot } from "@/components/Foot";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <AppHeader />
      <div className="app-body">{children}</div>
      <Foot />
    </div>
  );
}
