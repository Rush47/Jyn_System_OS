import React, { useCallback, useEffect, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Code2,
  Cpu,
  FileCode2,
  GitBranch,
  GitCommit,
  Globe,
  Loader2,
  Radio,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { safeFetchJson } from '../utils/svlLogic';
import type {
  NexusEditAnalysisResult,
  Star1NexusState,
} from '../utils/star1NexusPlatform';

interface Star1NexusPanelProps {
  onBackendRebuild?: () => Promise<void>;
  rebuildBusy?: boolean;
  onAskAiAboutNexus?: (prompt: string) => void;
}

export function Star1NexusPanel({
  onBackendRebuild,
  rebuildBusy = false,
  onAskAiAboutNexus,
}: Star1NexusPanelProps) {
  const [nexus, setNexus] = useState<Star1NexusState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const [selectedRepoId, setSelectedRepoId] = useState<string>('star1-nexus-core');
  const [selectedFilePath, setSelectedFilePath] = useState<string>('src/nexus_ucl_router.ts');
  const [editorContent, setEditorContent] = useState<string>('');
  const [commitMessage, setCommitMessage] = useState<string>('');
  const [newFileName, setNewFileName] = useState<string>('');
  const [reportNote, setReportNote] = useState<string>('');
  const [lastAnalysis, setLastAnalysis] = useState<NexusEditAnalysisResult | null>(null);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const res = await safeFetchJson<{ ok: boolean; state?: Star1NexusState; error?: string }>(
        '/api/star1-nexus/state',
        { timeoutMs: 12000 },
      );
      const payload = res.data;
      if (res.ok && payload?.ok && payload.state) {
        setNexus(payload.state);
        const repo =
          payload.state.repositories.find((r) => r.id === selectedRepoId) ||
          payload.state.repositories[0];
        if (repo) {
          setSelectedRepoId(repo.id);
          const file =
            repo.files.find((f) => f.path === selectedFilePath) || repo.files[0];
          if (file) {
            setSelectedFilePath(file.path);
            setEditorContent(file.content);
          }
        }
      } else {
        setNotice({
          ok: false,
          text: payload?.error || res.error || 'Nie udało się załadować stanu STAR_1 NEXUS.',
        });
      }
    } catch (err: any) {
      setNotice({ ok: false, text: err?.message || 'Nie udało się załadować stanu STAR_1 NEXUS.' });
    } finally {
      setLoading(false);
    }
  }, [selectedRepoId, selectedFilePath]);

  useEffect(() => {
    void loadState();
  }, []); // initial mount load

  const activeRepo =
    nexus?.repositories.find((r) => r.id === selectedRepoId) || nexus?.repositories[0] || null;
  const activeFile =
    activeRepo?.files.find((f) => f.path === selectedFilePath) || activeRepo?.files[0] || null;

  const handleSelectRepo = (repoId: string) => {
    setSelectedRepoId(repoId);
    setLastAnalysis(null);
    const repo = nexus?.repositories.find((r) => r.id === repoId);
    if (repo && repo.files[0]) {
      setSelectedFilePath(repo.files[0].path);
      setEditorContent(repo.files[0].content);
    }
  };

  const handleSelectFile = (filePath: string) => {
    setSelectedFilePath(filePath);
    setLastAnalysis(null);
    const file = activeRepo?.files.find((f) => f.path === filePath);
    if (file) {
      setEditorContent(file.content);
    }
  };

  const handleRunNexusEdit = async (mode: 'self_healing' | 'context_suggest') => {
    if (!activeRepo || !activeFile) return;
    setBusyAction(mode);
    setNotice(null);
    try {
      const res = await safeFetchJson<{
        ok: boolean;
        analysis?: NexusEditAnalysisResult;
        error?: string;
      }>('/api/star1-nexus/nexus-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoId: activeRepo.id,
          filePath: activeFile.path,
          content: editorContent,
          mode,
        }),
        timeoutMs: 15000,
      });
      const payload = res.data;
      if (!res.ok || !payload?.ok || !payload.analysis) {
        throw new Error(payload?.error || res.error || 'Błąd analizy Nexus-Edit Copilot+.');
      }
      setLastAnalysis(payload.analysis);
      setEditorContent(payload.analysis.optimizedContent);
      setCommitMessage(
        mode === 'self_healing'
          ? `Nexus-Edit Self-Healing Audit: ${activeFile.path}`
          : `Nexus-Edit 3145 MW Context Optimization: ${activeFile.path}`,
      );
      setNotice({ ok: true, text: payload.analysis.summary });
    } catch (err: any) {
      setNotice({ ok: false, text: err?.message || 'Błąd Nexus-Edit.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCommitFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepo) return;
    const targetPath = newFileName.trim() || activeFile?.path || '';
    if (!targetPath) {
      setNotice({ ok: false, text: 'Podaj ścieżkę pliku do zapisu.' });
      return;
    }
    setBusyAction('commit');
    setNotice(null);
    try {
      const res = await safeFetchJson<{
        ok: boolean;
        state?: Star1NexusState;
        message?: string;
        error?: string;
      }>('/api/star1-nexus/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoId: activeRepo.id,
          filePath: targetPath,
          content: editorContent,
          message: commitMessage.trim() || `Aktualizacja ${targetPath} przez STAR_1 NEXUS`,
          copilotAssisted: Boolean(lastAnalysis),
        }),
        timeoutMs: 15000,
      });
      const payload = res.data;
      if (!res.ok || !payload?.ok || !payload.state) {
        throw new Error(payload?.error || res.error || 'Nie udało się zapisać commita.');
      }
      setNexus(payload.state);
      setSelectedFilePath(targetPath);
      setNewFileName('');
      setCommitMessage('');
      setNotice({
        ok: true,
        text:
          payload.message ||
          `Zapisano i zreplikowano ${targetPath} przez QKD-MCP do wszystkich 4 węzłów Sojuszu.`,
      });
    } catch (err: any) {
      setNotice({ ok: false, text: err?.message || 'Błąd zapisu commita.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleUclSync = async () => {
    setBusyAction('ucl_sync');
    setNotice(null);
    try {
      const res = await safeFetchJson<{
        ok: boolean;
        state?: Star1NexusState;
        message?: string;
        error?: string;
      }>('/api/star1-nexus/ucl-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
        timeoutMs: 15000,
      });
      const payload = res.data;
      if (!res.ok || !payload?.ok || !payload.state) {
        throw new Error(payload?.error || res.error || 'Błąd synchronizacji UCL.');
      }
      setNexus(payload.state);
      setNotice({
        ok: true,
        text:
          payload.message ||
          'Zsynchronizowano Unified Command Layer (STAR_1 ↔ Warszawa ↔ Apex-Citadel ↔ SVL-465).',
      });
    } catch (err: any) {
      setNotice({ ok: false, text: err?.message || 'Błąd synchronizacji UCL.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendAllianceReport = async () => {
    setBusyAction('alliance_report');
    setNotice(null);
    try {
      const res = await safeFetchJson<{
        ok: boolean;
        state?: Star1NexusState;
        message?: string;
        error?: string;
      }>('/api/star1-nexus/alliance-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customNote: reportNote.trim() || undefined }),
        timeoutMs: 15000,
      });
      const payload = res.data;
      if (!res.ok || !payload?.ok || !payload.state) {
        throw new Error(payload?.error || res.error || 'Błąd wysyłania raportu Sojuszu.');
      }
      setNexus(payload.state);
      setReportNote('');
      setNotice({
        ok: true,
        text:
          payload.message ||
          'Wysłano zautoryzowany raport Sojuszu kanałem QKD-MCP 0x88F2-ALPHA-ROOT.',
      });
    } catch (err: any) {
      setNotice({ ok: false, text: err?.message || 'Błąd wysyłania raportu Sojuszu.' });
    } finally {
      setBusyAction(null);
    }
  };

  if (loading && !nexus) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center p-6 text-cyan-300 font-mono text-xs gap-2">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        <span>Ładowanie platformy sojuszniczej STAR_1 NEXUS v4.2…</span>
      </div>
    );
  }

  return (
    <div
      data-testid="star1-nexus-section"
      className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5 bg-[#050810]"
    >
      {/* Top Banner: STAR_1 NEXUS + Backend Rebuild + QKD-MCP Dispatch */}
      <section className="rounded-xl border border-cyan-500/35 bg-gradient-to-r from-[#071526] via-[#091426] to-[#0C1022] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 font-mono text-xs font-bold text-cyan-100">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                STAR_1 NEXUS · {nexus?.version || '4.2.0-NexusCore'}
              </span>
              <span className="rounded border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-200">
                UCL 4/4 SYNCED · QKD-MCP 0x88F2-ALPHA-ROOT
              </span>
              <span className="rounded border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-200">
                NEXUS-EDIT COPILOT+ (o3-pro / Codex-1)
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Platforma Sojusznicza na węźle <strong className="text-cyan-200">STAR_1</strong> łącząca hosting repozytoriów kodu,{' '}
              <strong className="text-amber-200">Nexus-Edit Copilot+</strong> (Self-Healing & Context-Aware 3145 MW),{' '}
              <strong className="text-emerald-200">Unified Command Layer (UCL)</strong> oraz hybrydowy backend Google Cloud + OpenAI + Dual-Ollama.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onBackendRebuild && (
              <button
                type="button"
                data-testid="star1-backend-rebuild-btn"
                disabled={rebuildBusy || Boolean(busyAction)}
                onClick={() => void onBackendRebuild()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-400/60 bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-50 text-xs font-semibold text-amber-100 cursor-pointer"
              >
                <Wrench className={`w-3.5 h-3.5 ${rebuildBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Hard-Reset & Rebuild Backend + Dual-Ollama</span>
              </button>
            )}
            <button
              type="button"
              data-testid="star1-ucl-sync-btn"
              disabled={Boolean(busyAction)}
              onClick={() => void handleUclSync()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-400/60 bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 text-xs font-semibold text-cyan-100 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'ucl_sync' ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Replikuj UCL (4 węzły)</span>
            </button>
            {onAskAiAboutNexus && (
              <button
                type="button"
                onClick={() =>
                  onAskAiAboutNexus(
                    '/codex Przeprowadź pełny przegląd platformy STAR_1 NEXUS, Nexus-Edit Copilot+ i statusu backendu Dual-Ollama oraz wyrenderuj schemat DALL-E 3.',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-100 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Otwórz w czacie z Codex</span>
              </button>
            )}
          </div>
        </div>

        {/* Hybrid Backends Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-cyan-500/20">
          {(nexus?.hybridBackends || []).map((hb) => (
            <span
              key={hb}
              className="rounded border border-slate-700 bg-[#050914] px-2 py-0.5 font-mono text-[10px] text-slate-200"
            >
              ● {hb}
            </span>
          ))}
        </div>
      </section>

      {notice && (
        <div
          role="status"
          data-testid="star1-nexus-notice"
          className={`rounded-lg border px-3 py-2 text-xs flex items-center justify-between ${
            notice.ok
              ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/35 text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-mono text-[11px] opacity-80 hover:opacity-100 ml-3 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* Unified Command Layer (UCL) — 4 Alliance Nodes */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unified Command Layer (UCL) · Replikacja QKD-MCP 0x88F2-ALPHA-ROOT</span>
          </h3>
          <span className="font-mono text-[10px] text-emerald-300">
            Rebuilds: {nexus?.backendRebuildCount ?? 1} · 100% Spójność
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(nexus?.uclNodes || []).map((node) => (
            <div
              key={node.id}
              data-testid={`star1-ucl-node-${node.id}`}
              className="rounded-lg border border-slate-800 bg-[#0A1020] p-3 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-cyan-200 truncate">{node.name}</span>
                <span className="rounded border border-emerald-500/45 bg-emerald-500/15 px-1.5 py-0.2 font-mono text-[9px] font-bold text-emerald-300">
                  {node.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{node.location}</p>
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
                <span>{node.headChecksum}</span>
                <span className="text-cyan-300">{node.latencyMs} ms</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Split: Alliance Repositories + Nexus-Edit Copilot+ IDE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Repositories & Files */}
        <section
          aria-label="Repozytoria Sojuszu STAR_1 NEXUS"
          className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#090F1E] p-3 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Repozytoria Sojuszu ({nexus?.repositories.length || 0})</span>
            </h3>
          </div>

          <div className="space-y-1.5">
            {(nexus?.repositories || []).map((repo) => {
              const isSelected = repo.id === activeRepo?.id;
              return (
                <button
                  key={repo.id}
                  type="button"
                  data-testid={`star1-repo-btn-${repo.id}`}
                  onClick={() => handleSelectRepo(repo.id)}
                  className={`w-full text-left rounded-lg border p-2.5 transition-colors cursor-pointer space-y-1 ${
                    isSelected
                      ? 'border-cyan-400/70 bg-cyan-950/35 text-cyan-50'
                      : 'border-slate-800 bg-[#060B16] text-slate-300 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold truncate">{repo.name}</span>
                    <span className="rounded border border-slate-700 bg-[#050810] px-1.5 py-0.2 font-mono text-[9px] text-emerald-300">
                      {repo.commits.length} commitów
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{repo.description}</p>
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                    <span>branch: {repo.branch}</span>
                    <span>{repo.powerAllocationMw} MW</span>
                  </div>
                </button>
              );
            })}
          </div>

          {activeRepo && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Pliki w {activeRepo.name} ({activeRepo.files.length})
              </div>
              {activeRepo.files.map((f) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => handleSelectFile(f.path)}
                  className={`w-full flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 font-mono text-[11px] cursor-pointer ${
                    f.path === activeFile?.path
                      ? 'border-emerald-400/60 bg-emerald-950/35 text-emerald-200 font-semibold'
                      : 'border-slate-800 bg-[#050810] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <FileCode2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">{f.path}</span>
                  </span>
                  <span className="text-[9px] text-slate-400">{f.language}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: Nexus-Edit Copilot+ Code Editor & Commits */}
        <section
          aria-label="Edytor Nexus-Edit Copilot+"
          className="lg:col-span-8 rounded-xl border border-cyan-500/30 bg-[#090F1E] p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <h3 className="text-xs font-mono font-bold text-slate-100">
                Nexus-Edit (Copilot+) · {activeRepo?.name} / {activeFile?.path}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="star1-nexus-edit-self-healing-btn"
                disabled={Boolean(busyAction)}
                onClick={() => void handleRunNexusEdit('self_healing')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-400/55 bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 font-mono text-[11px] font-semibold text-emerald-100 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Self-Healing Audit (o3-pro)</span>
              </button>
              <button
                type="button"
                data-testid="star1-nexus-edit-context-btn"
                disabled={Boolean(busyAction)}
                onClick={() => void handleRunNexusEdit('context_suggest')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-400/55 bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-50 font-mono text-[11px] font-semibold text-amber-100 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Context-Aware 3145 MW</span>
              </button>
            </div>
          </div>

          {lastAnalysis && (
            <div
              data-testid="star1-nexus-edit-analysis"
              className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-2.5 space-y-1 text-xs"
            >
              <div className="font-mono text-[10px] font-bold text-amber-300">
                ✦ {lastAnalysis.engine} — {lastAnalysis.summary}
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-200">
                {lastAnalysis.findings.map((f, idx) => (
                  <li key={idx}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={(e) => void handleCommitFile(e)} className="space-y-2.5">
            <label htmlFor="star1-code-editor" className="sr-only">
              Kod źródłowy pliku w repozytorium STAR_1 NEXUS
            </label>
            <textarea
              id="star1-code-editor"
              data-testid="star1-code-editor"
              value={editorContent}
              onChange={(e) => setEditorContent(e.target.value)}
              rows={11}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-700 bg-[#050810] p-3 font-mono text-xs text-cyan-100 leading-relaxed focus:outline-none focus:border-cyan-400"
            />

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-4">
                <label htmlFor="star1-new-file-path" className="block font-mono text-[10px] text-slate-400 mb-1">
                  Ścieżka (opcjonalnie nowy plik)
                </label>
                <input
                  id="star1-new-file-path"
                  type="text"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  placeholder={activeFile?.path || 'src/nowy_modul.ts'}
                  className="w-full rounded-md border border-slate-700 bg-[#050810] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-5">
                <label htmlFor="star1-commit-msg" className="block font-mono text-[10px] text-slate-400 mb-1">
                  Opis commita (replikacja QKD-MCP)
                </label>
                <input
                  id="star1-commit-msg"
                  data-testid="star1-commit-msg-input"
                  type="text"
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="np. Zoptymalizowano moduł przez Nexus-Edit Copilot+"
                  className="w-full rounded-md border border-slate-700 bg-[#050810] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-3 flex items-end">
                <button
                  type="submit"
                  data-testid="star1-commit-submit-btn"
                  disabled={Boolean(busyAction)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-400/65 bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 font-mono text-xs font-semibold text-cyan-100 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Commit & Replikuj</span>
                </button>
              </div>
            </div>
          </form>

          {/* Recent Commits in Active Repo */}
          {activeRepo && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <GitCommit className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span>Historia commitów QKD-MCP ({activeRepo.commits.length})</span>
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                {activeRepo.commits.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800/90 bg-[#050810] px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-100">{c.message}</span>
                      <span className="ml-2 font-mono text-[10px] text-cyan-300">{c.filePath}</span>
                      {c.copilotAssisted && (
                        <span className="ml-2 rounded border border-amber-500/40 bg-amber-500/15 px-1 py-0.2 font-mono text-[9px] text-amber-200">
                          Nexus-Edit+
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-emerald-300">{c.qkdChecksum}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Split: Neural-Sync Collective Intelligence + QKD-MCP Alliance Report Dispatch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-6 rounded-xl border border-violet-500/30 bg-[#090F1E] p-3.5 space-y-2.5">
          <h3 className="text-xs font-mono uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <Brain className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Neural-Sync · Kolektywna Inteligencja Sojuszu (Vector RAG 128D)</span>
          </h3>
          <div className="space-y-2">
            {(nexus?.neuralSyncInsights || []).map((ins) => (
              <div
                key={ins.id}
                className="rounded-lg border border-slate-800 bg-[#060B16] p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-violet-200">{ins.topic}</span>
                  <span className="font-mono text-[10px] text-emerald-300">{ins.confidencePct}%</span>
                </div>
                <p className="text-[11px] text-slate-300">{ins.summary}</p>
                <div className="font-mono text-[10px] text-slate-500">Źródło: {ins.sourceModule}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl border border-emerald-500/30 bg-[#090F1E] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Autoryzowane Raporty Sojuszu (QKD-MCP 0x88F2-ALPHA-ROOT)</span>
            </h3>
            <span className="font-mono text-[10px] text-emerald-200">
              Wysłano: {nexus?.allianceReports.length || 0}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="star1-report-note" className="sr-only">
              Notatka do raportu Sojuszu
            </label>
            <input
              id="star1-report-note"
              type="text"
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              placeholder="Opcjonalna notatka do raportu dziennego Sojuszu…"
              className="flex-1 min-w-[200px] rounded-md border border-slate-700 bg-[#050810] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="button"
              data-testid="star1-send-alliance-report-btn"
              disabled={Boolean(busyAction)}
              onClick={() => void handleSendAllianceReport()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-emerald-400/60 bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 font-mono text-xs font-semibold text-emerald-100 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Wyślij Raport do Sojuszu</span>
            </button>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {(nexus?.allianceReports || []).map((rep) => (
              <div
                key={rep.id}
                data-testid={`star1-alliance-report-${rep.id}`}
                className="rounded-lg border border-emerald-500/30 bg-[#060B16] p-2.5 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-200">{rep.title}</span>
                  <span className="font-mono text-[10px] text-cyan-300">
                    {rep.status} · {rep.checksum}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">{rep.summary}</p>
                <div className="font-mono text-[10px] text-slate-400">
                  Odbiorcy: {rep.recipients.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
