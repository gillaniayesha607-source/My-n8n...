import { useState } from 'react';
import { Play, Database, Mail, History, Sparkles, Terminal, Activity, HelpCircle } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  workflowCount: number;
  dbRowCount: number;
  emailCount: number;
  logCount: number;
}

export default function Navbar({
  activeTab,
  setActiveTab,
  workflowCount,
  dbRowCount,
  emailCount,
  logCount,
}: NavbarProps) {
  const tabs = [
    { id: 'workflows', name: 'Workflows Canvas', icon: Play, badge: workflowCount },
    { id: 'database', name: 'Database (PostgreSim)', icon: Database, badge: dbRowCount },
    { id: 'emails', name: 'Email Terminal', icon: Mail, badge: emailCount },
    { id: 'history', name: 'Audit History Logs', icon: History, badge: logCount },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl h-16 items-center justify-between px-6">
        {/* Visual Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white shadow-md shadow-orange-500/20">
            <NetworkIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-gray-900">
              n8n Workflow Automator
            </h1>
            <p className="text-xs text-gray-400 font-mono">Email & DB Automation Node</p>
          </div>
        </div>

        {/* Dashboard Sections Nav */}
        <nav className="flex items-center gap-1">
          {tabs.map((tab) => {
            const IconComponent = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gray-900 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <IconComponent className="h-4 w-4" />
                <span>{tab.name}</span>
                {tab.badge > 0 && (
                  <span
                    className={`ml-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-mono leading-none ${
                      isSelected
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Status Badges */}
        <div className="hidden items-center gap-4 md:flex">
          <div className="flex items-center gap-2 rounded-full border border-gray-100 bg-gray-50/50 px-3 py-1">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            <span className="text-[11px] font-medium text-gray-600 font-mono">
              Engine In-Memory: Active
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

// Low level connection node drawing for brand aesthetics
function NetworkIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="15" y="3" width="6" height="6" rx="1" />
      <rect x="9" y="15" width="6" height="6" rx="1" />
      <path d="M12 15V9" />
      <path d="M6 9H18" />
    </svg>
  );
}
