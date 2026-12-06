import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FolderGit2,
  HelpCircle,
  Layers,
  LayoutDashboard,
  ListChecks,
  PackageCheck,
  Plug,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard },
      { to: '/repositories', label: 'Repository Explorer', icon: FolderGit2 },
      { to: '/studio', label: 'Task Studio', icon: Sparkles },
      { to: '/tasks', label: 'Generated Tasks', icon: ListChecks },
      { to: '/validation', label: 'Validation Center', icon: ShieldCheck },
    ],
  },
  {
    label: 'Benchmarks',
    items: [
      { to: '/library', label: 'Benchmark Library', icon: Layers },
      { to: '/history', label: 'Execution History', icon: Activity },
      { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/export', label: 'Harbor Export', icon: PackageCheck },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { to: '/integrations', label: 'Integrations', icon: Plug },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const BOTTOM_LINKS = [
  { to: '/docs', label: 'Documentation', icon: BookOpen },
  { to: '/support', label: 'Help & Support', icon: HelpCircle },
  { to: '/profile', label: 'User Profile', icon: User },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#EEF2FD] text-[#3156D8]'
        : 'text-[#4B5563] hover:bg-[#F3F5F9] hover:text-[#17202A]'
    } ${collapsed ? 'justify-center px-2' : ''}`;

  const renderContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E7EAF0]">
      {/* Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#E7EAF0] shrink-0">
        {!collapsed ? (
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-7 h-7 rounded-md bg-[#3156D8] flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-xs tracking-tight">PA</span>
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-bold tracking-tight text-[#17202A] leading-tight whitespace-nowrap">
                PARAKH AI
              </div>
              <div className="text-[11px] text-[#737B87] leading-tight truncate">
                Benchmark Infrastructure
              </div>
            </div>
          </NavLink>
        ) : (
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="w-7 h-7 mx-auto rounded-md bg-[#3156D8] flex items-center justify-center"
            aria-label="PARAKH AI Overview"
          >
            <span className="text-white font-bold text-xs">PA</span>
          </NavLink>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md text-[#737B87] hover:text-[#17202A] hover:bg-[#F3F5F9] transition-colors shrink-0"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-[#737B87] hover:text-[#17202A]"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Groups */}
      <nav aria-label="Primary Sidebar" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider uppercase text-[#737B87]">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onCloseMobile}
                    className={linkClass}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Navigation */}
      <div className="px-3 py-3 border-t border-[#E7EAF0] space-y-0.5 shrink-0">
        {BOTTOM_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={linkClass}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderContent()}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#17202A]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[85vw] h-full z-10">
            {renderContent()}
          </aside>
        </div>
      )}
    </>
  );
}
