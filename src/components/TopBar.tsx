import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  FolderGit2,
  ListChecks,
  Menu,
  Search,
} from 'lucide-react';
import { useParakh } from '../context/ParakhContext';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/repositories': 'Repository Explorer',
  '/studio': 'Task Studio',
  '/tasks': 'Generated Tasks',
  '/validation': 'Validation Center',
  '/library': 'Benchmark Library',
  '/history': 'Execution History',
  '/reports': 'Reports & Analytics',
  '/export': 'Harbor Export',
  '/integrations': 'Integrations',
  '/settings': 'Settings',
  '/docs': 'Documentation',
  '/support': 'Help & Support',
  '/profile': 'User Profile',
};

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    repositories,
    tasks,
    workspaces,
    activeWorkspaceId,
    setActiveWorkspaceId,
    notifications,
    markAllNotificationsRead,
    settings,
  } = useParakh();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length === 0) return [{ label: 'Workspace', to: '/' }, { label: 'Overview', to: '/' }];
    const base = `/${parts[0]}`;
    const baseLabel = ROUTE_TITLES[base] ?? parts[0];
    const items = [
      { label: 'PARAKH AI', to: '/' },
      { label: baseLabel, to: base },
    ];
    if (parts[1]) {
      items.push({ label: parts[1], to: location.pathname });
    }
    return items;
  }, [location.pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { repos: [], tasks: [] };
    return {
      repos: repositories
        .filter((r) =>
          `${r.fullName} ${r.language} ${r.description}`.toLowerCase().includes(q)
        )
        .slice(0, 4),
      tasks: tasks
        .filter((t) =>
          `${t.id} ${t.title} ${t.repositoryName} ${t.category}`.toLowerCase().includes(q)
        )
        .slice(0, 5),
    };
  }, [searchQuery, repositories, tasks]);

  const initials = settings.profileName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E7EAF0] px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#E7EAF0] text-[#17202A] hover:bg-[#F7F8FA]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <div
                key={`${crumb.to}-${idx}`}
                className={`${isLast ? 'flex' : 'hidden sm:flex'} items-center gap-1.5 min-w-0`}
              >
                {idx > 0 && (
                  <ChevronRight className="hidden sm:block w-3.5 h-3.5 text-[#737B87] shrink-0" />
                )}
                <Link
                  to={crumb.to}
                  className={`truncate whitespace-nowrap ${
                    isLast
                      ? 'font-semibold text-[#17202A]'
                      : 'text-[#737B87] hover:text-[#17202A]'
                  }`}
                >
                  {crumb.label}
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Right: Global Search, Workspace Selector, Notifications, Avatar */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Global Search */}
        <div className="relative hidden md:block">
          <label htmlFor="global-search-input" className="sr-only">
            Search repositories and benchmark tasks
          </label>
          <Search className="w-3.5 h-3.5 text-[#737B87] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="global-search-input"
            type="search"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search tasks, repos, IDs..."
            className="w-56 lg:w-64 h-8 pl-8 pr-3 text-xs bg-[#F7F8FA] border border-[#E7EAF0] rounded-md text-[#17202A] placeholder:text-[#737B87] focus:outline-none focus:border-[#3156D8] focus:bg-white transition-colors"
          />
          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#E7EAF0] rounded-lg shadow-lg py-2 z-40">
              {searchResults.repos.length === 0 && searchResults.tasks.length === 0 ? (
                <div className="px-3 py-2 text-xs text-[#737B87]">
                  No matching repositories or tasks found.
                </div>
              ) : (
                <>
                  {searchResults.tasks.length > 0 && (
                    <div className="px-3 py-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87] mb-1">
                        Benchmark Tasks
                      </div>
                      {searchResults.tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onMouseDown={() => {
                            navigate(`/tasks/${task.id}`);
                            setSearchQuery('');
                            setSearchOpen(false);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded hover:bg-[#F7F8FA] flex items-start gap-2"
                        >
                          <ListChecks className="w-3.5 h-3.5 text-[#3156D8] mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#17202A] truncate">
                              {task.title}
                            </div>
                            <div className="text-[11px] text-[#737B87] font-mono truncate">
                              {task.id} · {task.repositoryName}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.repos.length > 0 && (
                    <div className="px-3 py-1 border-t border-[#E7EAF0] mt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#737B87] mb-1">
                        Repositories
                      </div>
                      {searchResults.repos.map((repo) => (
                        <button
                          key={repo.id}
                          type="button"
                          onMouseDown={() => {
                            navigate('/repositories');
                            setSearchQuery('');
                            setSearchOpen(false);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded hover:bg-[#F7F8FA] flex items-center gap-2"
                        >
                          <FolderGit2 className="w-3.5 h-3.5 text-[#737B87] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#17202A] truncate">
                              {repo.fullName}
                            </div>
                            <div className="text-[11px] text-[#737B87]">{repo.language}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Workspace Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setWorkspaceOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17202A] bg-[#F7F8FA] hover:bg-[#EEF2FD] border border-[#E7EAF0] rounded-md transition-colors whitespace-nowrap shrink-0"
            aria-label="Select workspace"
          >
            <span className="hidden sm:inline">{activeWorkspace.name}</span>
            <span className="sm:hidden">Workspace</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#737B87]" />
          </button>

          {workspaceOpen && (
            <div className="absolute right-0 mt-1.5 w-64 bg-white border border-[#E7EAF0] rounded-lg shadow-lg py-1.5 z-40">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#737B87]">
                Active Workspace
              </div>
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setActiveWorkspaceId(ws.id);
                    setWorkspaceOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 hover:bg-[#F7F8FA] transition-colors ${
                    ws.id === activeWorkspaceId ? 'bg-[#EEF2FD]/60' : ''
                  }`}
                >
                  <div className="text-xs font-semibold text-[#17202A] flex items-center justify-between">
                    <span>{ws.name}</span>
                    {ws.id === activeWorkspaceId && (
                      <span className="text-[11px] text-[#3156D8]">Active</span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#737B87] mt-0.5">{ws.description}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setWorkspaceOpen(false);
            }}
            className="relative w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#E7EAF0] text-[#4B5563] hover:text-[#17202A] hover:bg-[#F7F8FA] transition-colors"
            aria-label={`Notifications (${unreadCount} unread)`}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#3156D8] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#E7EAF0] rounded-lg shadow-lg z-40">
              <div className="px-3.5 py-2.5 border-b border-[#E7EAF0] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#17202A]">Notifications</span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-[#3156D8] hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-[#E7EAF0] max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-3.5 py-4 text-center text-xs text-[#737B87]">
                    No notifications in this workspace.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        navigate(n.route);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 hover:bg-[#F7F8FA] transition-colors ${
                        !n.read ? 'bg-[#EEF2FD]/35' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#17202A]">{n.title}</span>
                        <span className="text-[11px] text-[#737B87] shrink-0">{n.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-[#737B87] mt-0.5 line-clamp-2">
                        {n.description}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <Link
          to="/profile"
          className="w-8 h-8 rounded-md bg-[#17202A] text-white text-xs font-semibold inline-flex items-center justify-center hover:bg-[#3156D8] transition-colors shrink-0"
          aria-label={`User profile: ${settings.profileName}`}
          title={settings.profileName}
        >
          {initials}
        </Link>
      </div>
    </header>
  );
}
