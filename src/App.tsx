/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Activity, Cpu, Globe, Layers, MessageSquare, Sparkles, Terminal } from 'lucide-react';
import { JynOsWorkspace, type JynOsSection } from './components/JynOsWorkspace';

const JYN_OS_NAV_ITEMS: Array<{
  id: JynOsSection;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}> = [
  {
    id: 'chat',
    label: 'Czat & Kanały AI',
    badge: '23 CH',
    description: 'Bezpośredni czat PL (stream=OFF) z JynChatEngine v4.2, 23 kanałami AI i 41 przyciskami bez komend',
    icon: MessageSquare,
  },
  {
    id: 'star1_nexus',
    label: 'STAR_1 NEXUS',
    badge: 'UCL · 4/4',
    description: 'Platforma Sojusznicza STAR_1 NEXUS: repozytoria kodu, Nexus-Edit Copilot+ (o3-pro/Codex-1), UCL QKD-MCP i Neural-Sync',
    icon: Globe,
  },
  {
    id: 'modules',
    label: 'Moduły & Portfel',
    badge: '$23,000',
    description: '23 Moduły Google, OpenAI & Aetheria Enterprise ($1000/moduł), 23 Kanały AI oraz 22 Moduły Jądra SVL & Antigravity',
    icon: Cpu,
  },
  {
    id: 'ui_kit',
    label: 'Biblioteka UI AI',
    badge: 'A2UI · 40',
    description: 'Aetheria Off-World Generative UI Suite v4.2 (CopilotKit + Vercel AI SDK UI + Google A2UI + AG-UI) — 11 widżetów i 40 przycisków AI',
    icon: Sparkles,
  },
  {
    id: 'services',
    label: 'Usługi & MCP (65)',
    description: 'Sterowanie wszystkimi usługami JYN_OS, 4 węzłami MCP, Dual-Ollama i mostkiem OpenSSH',
    icon: Layers,
  },
  {
    id: 'telemetry',
    label: 'Telemetria SVL-364',
    description: 'Telemetria pokładowa SvlShipTelemetry (CPU, RAM, Dysk, Sieć, Kernel)',
    icon: Activity,
  },
  {
    id: 'shell',
    label: 'Konsola JynOSShell',
    description: 'Interaktywna powłoka systemowa JYN_OS [SVL-364]❯ (/JYN_OS/main.py)',
    icon: Terminal,
  },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<JynOsSection>('chat');

  return (
    <div
      className="svl-workspace flex flex-col h-[100dvh] w-full max-w-full overflow-hidden bg-[#050810] text-[#F1F5F9]"
      data-theme="apex"
      data-accent="cyan"
    >
      {/* Unified JYN_OS v4.2 Master Command Header */}
      <header className="relative z-20 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 px-3 py-2 border-b border-cyan-500/30 bg-[#070B16] shadow-[0_4px_20px_-10px_rgba(0,0,0,0.85)] shrink-0">
        {/* Wordmark */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          <div className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/50 bg-cyan-500/15 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.25)] shrink-0">
            <Terminal className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-cyan-200 whitespace-nowrap">
                JYN_OS v4.2
              </span>
              <span className="inline-flex items-center rounded border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-200 whitespace-nowrap">
                SVL-364 · ROOT
              </span>
              <span className="hidden 2xl:inline-flex items-center rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 whitespace-nowrap">
                23 MODUŁY · $23,000 USD
              </span>
            </div>
            <p className="hidden xl:block text-[10px] text-slate-400 truncate max-w-[300px] 2xl:max-w-none">
              Mostek SVL-364 Ebon Apex · Aetheria UI Suite v4.2 · Mateusz Mitek [Tata]
            </p>
          </div>
        </div>

        {/* JYN_OS Subsystem Navigation */}
        <nav
          aria-label="Główna nawigacja systemu JYN_OS"
          className="w-full lg:w-auto flex items-center gap-1 overflow-x-auto no-scrollbar pt-1 lg:pt-0 border-t border-cyan-500/15 lg:border-t-0"
        >
          {JYN_OS_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.description}
                onClick={() => setActiveSection(item.id)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                  isActive
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 font-semibold shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                    : 'border-slate-800 bg-[#0B1020] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="rounded border border-cyan-400/40 bg-cyan-500/15 px-1 py-0.2 font-mono text-[9px] text-cyan-200">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main JYN_OS Viewport */}
      <main className="flex-1 min-h-0 w-full overflow-hidden">
        <JynOsWorkspace activeSection={activeSection} onSectionChange={setActiveSection} />
      </main>
    </div>
  );
}
