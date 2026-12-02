import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, ChevronRight, FileClock, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-symbol">
            <ArrowLeftRight size={22} />
          </span>
          <span>
            Central<span className="brand-subtitle">DE CONVÊNIOS</span>
          </span>
        </Link>
        <div className="workspace">
          <span className="workspace-avatar">CC</span>
          <div>
            Área de portabilidade<small>Ambiente de demonstração</small>
          </div>
          <ChevronRight size={15} />
        </div>
        <p className="nav-label">PRINCIPAL</p>
        <nav aria-label="Navegação principal">
          <Link
            to="/"
            activeOptions={{ exact: true }}
            activeProps={{ className: "nav-item active" }}
            className="nav-item"
          >
            <ArrowLeftRight size={19} />
            Portabilidade
          </Link>
          <Link to="/operacoes" activeProps={{ className: "nav-item active" }} className="nav-item">
            <FileClock size={19} />
            Operações
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <ShieldCheck size={19} />
          <div>
            Ambiente local<small>Sem conexão com a Central</small>
          </div>
        </div>
        <div className="profile">
          <span className="workspace-avatar">OP</span>
          <div>
            Operador<small>Sessão demonstrativa</small>
          </div>
          <span className="online-dot" />
        </div>
      </aside>
      <div className="main-layout">
        <header className="topbar">
          <div className="breadcrumb">
            Central de Convênios
            <ChevronRight size={14} />
            <span>Área do operador</span>
          </div>
          <div className="topbar-tools">
            <span className="demo-pill">
              <span className="online-dot" />
              Modo demonstração
            </span>
            <span className="operator-avatar">OP</span>
          </div>
        </header>
        <main className="page-content">{children}</main>
        <footer className="page-footer">
          <span>Central de Convênios</span>
          <span>Dados simulados · Nenhum envio externo</span>
        </footer>
      </div>
    </div>
  );
}
