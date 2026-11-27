import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  CreditCard,
  Eye,
  FileText,
  HardDrive,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Network,
  Paperclip,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { safeFetchJson } from '../utils/svlLogic';
import { parseAnsiSegments, type AnsiColor } from '../utils/jynOsAnsi';
import { splitUiContent, type UiSpec } from '../utils/openaiUi';
import {
  type JynOsEngineId,
  type JynOsInterlocutorId,
  type JynOsInterlocutorSpec,
  type JynOsGeneratedMediaItem,
  getAllEngineProviders,
  getAllInterlocutors,
  JYN_OS_INTERLOCUTORS,
  JYN_OS_AI_IMAGE_GALLERY,
  OLLAMA_LOCAL_MODELS,
  OLLAMA_BACKUP_MODELS,
  GEMINI_API_MODELS,
  OPENAI_API_MODELS,
} from '../utils/jynOsEngineCatalog';
import type {
  JynOsAiChannel,
  JynOsAttachment,
  JynOsChatMessage,
  JynOsGoogleModuleService,
  JynOsInteractiveButton,
  JynOsInteractiveWidget,
  JynOsMcpToolSummary,
  JynOsSnapshot,
  JynOsTelemetrySnapshot,
} from '../server/jynOsRuntime';
import { Star1NexusPanel } from './Star1NexusPanel';

export type JynOsSection = 'chat' | 'star1_nexus' | 'modules' | 'ui_kit' | 'services' | 'telemetry' | 'shell';

interface KernelSystemModule {
  id: string;
  name: string;
  category?: string;
  version?: string;
  status?: string;
  description?: string;
  author?: string;
  endpoint?: string;
}

interface KernelChannelSummary {
  id: string;
  title: string;
  agent?: string;
  channelType?: string;
  updatedAt?: string;
  messages?: Array<{ id?: string; sender?: string; text?: string; content?: string }>;
}

const ANSI_COLOR_CLASS: Record<AnsiColor, string> = {
  default: 'text-slate-200',
  cyan: 'text-cyan-300',
  green: 'text-emerald-300',
  yellow: 'text-amber-300',
  red: 'text-rose-400',
  magenta: 'text-fuchsia-300',
  blue: 'text-sky-300',
  white: 'text-white',
  gray: 'text-slate-400',
};

const QUICK_SHELL_COMMANDS: Array<{ label: string; cmd: string; description: string }> = [
  { label: 'status', cmd: 'status', description: 'Pełny audyt SSH, MCP, Ollama i Google/OpenAI Hub ($23,000)' },
  { label: 'google status', cmd: 'google status', description: 'Portfel $23,000 USD i 23 moduły Google, OpenAI & Aetheria Enterprise' },
  { label: 'google channels', cmd: 'google channels', description: 'Lista 23 aktywnych kanałów AI (CH-01..CH-23)' },
  { label: 'ui list', cmd: 'ui list', description: 'Biblioteka elementów interaktywnych AI (41 przycisków + 11 widżetów A2UI)' },
  { label: 'vision scan', cmd: 'vision scan', description: 'Skan optyczny Google Cloud Vision & SVL-364' },
  { label: 'mcp ping', cmd: 'mcp ping', description: 'Ping 4 węzłów federacji MCP' },
  { label: 'mcp list', cmd: 'mcp list', description: 'Lista 65 narzędzi MCP w federacji' },
  { label: 'telemetry', cmd: 'telemetry', description: 'Telemetria pokładowa SVL-364' },
  { label: 'ollama models', cmd: 'ollama models', description: 'Katalog 13 modeli pokładowych' },
  { label: 'clean', cmd: 'clean', description: 'Oczyszczenie buforów systemowych (purge_buffer)' },
  { label: 'help', cmd: 'help', description: 'Lista komend powłoki JYN_OS v4.2' },
];

const QUICK_CHAT_COMMANDS: Array<{ label: string; cmd: string; description: string }> = [
  { label: '💠 /jyn', cmd: '/jyn', description: 'Wywołaj Jyn Mitek (Główny Rozmówca SI SVL-364 Ebon Apex)' },
  { label: '🟢 /chatgpt', cmd: '/chatgpt Przeprowadź analizę operacyjną i przywitaj się jako ChatGPT Business', description: 'Wywołaj bezpośrednio ChatGPT Business (GPT-4.1 / o3-pro)' },
  { label: '⚡ /codex', cmd: '/codex Przeprowadź audyt architektury kodu JYN_OS v4.2 jako OpenAI Codex', description: 'Wywołaj bezpośrednio OpenAI Codex (codex-1 / gpt-4.1-codex)' },
  { label: '🟣 /work', cmd: '/work Przygotuj raport automatyzacji Workspace jako ChatGPT Work Enterprise', description: 'Wywołaj bezpośrednio ChatGPT Work Enterprise' },
  { label: '🌐 STAR_1 NEXUS', cmd: 'Przedstaw pełny status platformy sojuszniczej STAR_1 NEXUS, Nexus-Edit Copilot+ i węzłów UCL', description: 'Status platformy sojuszniczej STAR_1 NEXUS i replikacji QKD-MCP' },
  { label: '🎨 Renderuj DALL-E 3', cmd: 'Wyrenderuj wizualizację STAR_1 NEXUS i mostka SVL-364 przez DALL-E 3 HD', description: 'Wygeneruj i prześlij obraz HD przez OpenAI DALL-E 3 / Cloud Vision' },
  { label: '🖼️ Wyślij Obraz AI', cmd: 'Wygeneruj i prześlij obraz AI z kamery mostka SVL-364 oraz wizualizację HUD', description: 'Poproś AI o przesłanie obrazów przez usługi Vision / DALL-E 3 / Gemini Image' },
  { label: '/google', cmd: '/google status', description: 'Status 23 modułów Enterprise ($23,000 USD)' },
  { label: '/ip', cmd: '/ip', description: 'Stałe IP (34.118.64.100 <-> 34.118.64.200) i adresacja IPv6' },
  { label: '/vpn', cmd: '/vpn', description: 'Google Cloud HA VPN (10.240.0.1 <-> 10.240.0.2 · 99.99% SLA)' },
  { label: '/chroma', cmd: '/chroma', description: 'ChromaText Pro 24-bit, Karta Ring-0 i Kodek W. Głockiego (CUBE 364)' },
  { label: '/avatar', cmd: '/avatar', description: 'Awatar Lucy MacLean (Fallout · Vault 33) i Katalog 5 Awatarów Jyn' },
  { label: '/kanaly', cmd: '/kanaly', description: '23 aktywne kanały komunikacji AI (CH-01..CH-23)' },
  { label: '/ui', cmd: '/ui', description: 'Biblioteka elementów interaktywnych dla AI (41 przycisków + 11 widżetów)' },
  { label: '/vision', cmd: '/vision scan', description: 'Analiza obrazu Google Cloud Vision & OCR' },
  { label: '/status', cmd: '/status', description: 'Status silnika czatu, konta i węzłów Ollama' },
  { label: '/modele', cmd: '/modele', description: 'Katalog 46 modeli pokładowych i chmurowych SVL-364' },
  { label: '/mcp ping', cmd: '/mcp ping', description: 'Status 4 serwerów federacji MCP' },
  { label: '/telemetria', cmd: '/telemetria', description: 'Odczyt telemetrii statku SVL-364' },
  { label: '/help', cmd: '/help', description: 'Wszystkie komendy czatu JYN_OS v4.2' },
  { label: '/wyczysc', cmd: '/wyczysc', description: 'Wyczyść historię rozmowy' },
];

const SERVICE_TO_ACTION_MAP: Record<string, string> = {
  gemini_ai_studio: 'module:gemini_pro',
  vertex_ai_garden: 'module:vertex_agents',
  cloud_translation_speech: 'module:voice_tts',
  cloud_vision_docai: 'module:vision_scan',
  custom_search_grounding: 'module:search_ground',
  workspace_bridge: 'module:workspace_sync',
  maps_earth_telemetry: 'module:maps_nav',
  gcs_bigquery_telemetry: 'module:gcs_bigquery',
  interactive_ai_ui_kit: 'module:ui_dashboard',
  agentic_swarm_adk: 'module:agentic_swarm',
  vector_rag_engine: 'module:vector_rag',
  security_chronicle_shield: 'module:sec_shield',
  exo_infrastructure_grid: 'module:exo_infrastructure_grid:calibrate_grid',
  exo_missions_command: 'module:exo_missions_command:advance_missions',
  exo_botany_biodome: 'module:exo_botany_biodome:adjust_climate',
  google_static_ip_networking: 'module:google_static_ip_networking:verify_static_ip',
  google_ha_vpn_interconnect: 'module:google_ha_vpn_interconnect:check_vpn_tunnel',
  google_beyondcorp_zero_trust: 'module:google_beyondcorp_zero_trust:verify_zero_trust',
  google_cloud_armor_ids: 'module:google_cloud_armor_ids:inspect_armor_waf',
  google_scc_kms_hsm_vault: 'module:google_scc_kms_hsm_vault:rotate_hsm_keys',
  chroma_rich_typography_suite: 'module:chroma_rich_typography_suite:render_chroma_demo',
  openai_chatgpt_business_suite: 'module:openai_chatgpt_business_suite:run_chatgpt_business',
  openai_api_secondary_provider: 'module:openai_api_secondary_provider:run_openai_secondary_api',
};

function AnsiText({ text }: { text: string }) {
  const segments = parseAnsiSegments(text);
  return (
    <>
      {segments.map((seg, idx) => (
        <span
          key={idx}
          className={`${ANSI_COLOR_CLASS[seg.color]}${seg.bold ? ' font-semibold' : ''}${seg.dim ? ' opacity-70' : ''}`}
        >
          {seg.text}
        </span>
      ))}
    </>
  );
}

function parseInlineButtonTags(content: string): {
  cleanText: string;
  inlineButtons: Array<{ label: string; action: string }>;
} {
  const inlineButtons: Array<{ label: string; action: string }> = [];
  const regex = /\[(?:btn|button|action|przycisk):\s*([^|\]]+?)\s*\|\s*([^\]]+?)\s*\]/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    inlineButtons.push({
      label: match[1].trim(),
      action: match[2].trim(),
    });
  }
  const stripped = String(content || '')
    .replace(/\[(?:btn|button|action|przycisk):\s*[^|\]]+?\s*\|\s*[^\]]+?\s*\]/gi, '')
    .replace(/\[badge:\s*([^|\]]+?)\s*\|\s*[^\]]+?\s*\]/gi, '[$1]')
    .replace(/\[(?:module_card|vision_card|wallet_meter|data_table|chart|JYN_MODULE)\s*:\s*[^\]]+?\]/gi, '')
    .replace(/\[(?:action_deck|exo_biosphere|api_router|chroma_ring0|vpn_security|avatar_selector)\]/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { cleanText: stripped || content, inlineButtons };
}

const SAMPLE_RADAR_PNG_DATA_URL = '/assets/aistudio/Screenshot_20261119_145752_Brave_5bf3be5b.jpg';

const SAMPLE_BRIDGE_PNG_DATA_URL = '/assets/aistudio/Screenshot_20261117_170803_Brave_805ba199.jpg';

interface JynOsWorkspaceProps {
  activeSection?: JynOsSection;
  onSectionChange?: (section: JynOsSection) => void;
}

export function JynOsWorkspace({ activeSection: controlledSection, onSectionChange }: JynOsWorkspaceProps) {
  const [internalSection, setInternalSection] = useState<JynOsSection>('chat');
  const activeSection = controlledSection ?? internalSection;
  const setSection = useCallback(
    (next: JynOsSection) => {
      setInternalSection(next);
      onSectionChange?.(next);
    },
    [onSectionChange],
  );

  const [snapshot, setSnapshot] = useState<JynOsSnapshot | null>(null);
  const [kernelModules, setKernelModules] = useState<KernelSystemModule[]>([]);
  const [kernelChannels, setKernelChannels] = useState<KernelChannelSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [serviceBusy, setServiceBusy] = useState<string | null>(null);
  const [serviceNotice, setServiceNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Chat & Channels state
  const [chatInput, setChatInput] = useState('');
  const [queuedAttachments, setQueuedAttachments] = useState<JynOsAttachment[]>([]);
  const [svlUiFormValues, setSvlUiFormValues] = useState<Record<string, string | number | boolean>>({});
  const [activeAiChannelId, setActiveAiChannelId] = useState<string>('CH-01:GEMINI_AI_STUDIO');
  const [chatRightTab, setChatRightTab] = useState<'channels' | 'ui_kit' | 'models'>('channels');
  const [showActionDeckInChat, setShowActionDeckInChat] = useState(true);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Interactive UI Kit & Modules state
  const [uiKitCategoryFilter, setUiKitCategoryFilter] = useState<string>('ALL');
  const [visionPathInput, setVisionPathInput] = useState('svl364://camera/bridge_optical_feed_01.png');
  const [googleApiKeyInput, setGoogleApiKeyInput] = useState('');
  const [lastUiActionOutput, setLastUiActionOutput] = useState<{
    label: string;
    action: string;
    output: string;
    timestamp: string;
  } | null>(null);

  // Shell state
  const [commandInput, setCommandInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [inspectorTab, setInspectorTab] = useState<'mcp' | 'models'>('mcp');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const shellInputRef = useRef<HTMLInputElement | null>(null);

  // Services & MCP state
  const [toolFilter, setToolFilter] = useState('');
  const [endpointFilter, setEndpointFilter] = useState<string>('ALL');
  const [selectedMcpTool, setSelectedMcpTool] = useState<JynOsMcpToolSummary | null>(null);
  const [mcpArgsInput, setMcpArgsInput] = useState('{}');
  const [mcpCallOutput, setMcpCallOutput] = useState<{
    toolName: string;
    endpoint: string;
    ok: boolean;
    text: string;
    timestamp: string;
  } | null>(null);
  const [sshCommandInput, setSshCommandInput] = useState('uname -a && uptime');

  const loadState = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    const res = await safeFetchJson<{
      ok: boolean;
      snapshot?: JynOsSnapshot;
      kernelModules?: KernelSystemModule[];
      kernelChannels?: KernelChannelSummary[];
      error?: string;
    }>('/api/jyn-os/state', { timeoutMs: 25000, maxRetries: 1 });
    if (res.ok && res.data?.ok && res.data.snapshot) {
      setSnapshot(res.data.snapshot);
      if (Array.isArray(res.data.kernelModules)) {
        setKernelModules(res.data.kernelModules);
      }
      if (Array.isArray(res.data.kernelChannels)) {
        setKernelChannels(res.data.kernelChannels);
      }
    } else {
      setError(res.data?.error || res.error || 'Nie udało się odczytać stanu systemu JYN_OS.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadState(false);
  }, [loadState]);

  useEffect(() => {
    if (activeSection === 'shell') {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [snapshot?.transcript.length, activeSection]);

  useEffect(() => {
    if (activeSection === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [snapshot?.chatMessages.length, activeSection]);

  const executeShellCommand = useCallback(
    async (rawCmd: string) => {
      const trimmed = rawCmd.trim();
      if (!trimmed || executing) return;
      setExecuting(true);
      setError(null);
      setCommandHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 40));
      setHistoryIndex(-1);
      const res = await safeFetchJson<{ ok: boolean; snapshot?: JynOsSnapshot; error?: string }>(
        '/api/jyn-os/exec',
        {
          method: 'POST',
          timeoutMs: 95000,
          maxRetries: 0,
          body: JSON.stringify({ command: trimmed }),
        },
      );
      if (res.ok && res.data?.snapshot) {
        setSnapshot(res.data.snapshot);
      } else {
        setError(res.data?.error || res.error || 'Błąd komunikacji z powłoką JYN_OS.');
      }
      setExecuting(false);
      shellInputRef.current?.focus();
    },
    [executing],
  );

  const processFilesList = useCallback(async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const readAsDataUrl = (file: File): Promise<string> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('File read error'));
        reader.readAsDataURL(file);
      });

    const newAttachments: JynOsAttachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isImage =
        file.type.startsWith('image/') ||
        /\.(?:png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name);
      const isTextLike =
        !isImage &&
        (file.type.startsWith('text/') ||
          /\.(?:txt|md|json|csv|log|py|ts|tsx|js|jsx|yaml|yml|xml|html|css|sh|sql|ini|conf|toml)$/i.test(file.name));

      try {
        if (isImage) {
          const dataUrl = await readAsDataUrl(file);
          newAttachments.push({
            id: `att-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: file.type || 'image/png',
            size: file.size,
            kind: 'image',
            dataUrl,
          });
        } else if (isTextLike) {
          const textContent = (await file.text()).slice(0, 48000);
          newAttachments.push({
            id: `att-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: file.type || 'text/plain',
            size: file.size,
            kind: 'file',
            textContent,
          });
        } else {
          const dataUrl = file.size <= 8 * 1024 * 1024 ? await readAsDataUrl(file) : undefined;
          newAttachments.push({
            id: `att-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            size: file.size,
            kind: 'file',
            dataUrl,
          });
        }
      } catch {
        // skip unreadable file
      }
    }

    if (newAttachments.length > 0) {
      setQueuedAttachments((prev) => [...prev, ...newAttachments].slice(0, 20));
    }
  }, []);

  const handleFilesSelected = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.files && event.target.files.length > 0) {
        await processFilesList(event.target.files);
        event.target.value = '';
      }
    },
    [processFilesList],
  );

  const loadSampleMultiAttachments = useCallback(() => {
    const samplePack: JynOsAttachment[] = [
      {
        id: `sample-img-1-${Date.now()}`,
        name: 'kamera_mostek_svl364_hud.jpg',
        mimeType: 'image/jpeg',
        size: 18432,
        kind: 'image',
        dataUrl: SAMPLE_BRIDGE_PNG_DATA_URL,
      },
      {
        id: `sample-img-2-${Date.now()}`,
        name: 'skan_optyczny_sektora_l2.jpg',
        mimeType: 'image/jpeg',
        size: 24576,
        kind: 'image',
        dataUrl: SAMPLE_RADAR_PNG_DATA_URL,
      },
      {
        id: `sample-file-1-${Date.now()}`,
        name: 'telemetria_rdzenia_svl364.json',
        mimeType: 'application/json',
        size: 642,
        kind: 'file',
        textContent: JSON.stringify(
          {
            unit: 'SVL-364 Ebon Apex',
            kernel: 'Linux 6.12.18-svl364-jedi-v12-apex',
            protocol: 'ROOT_OVERRIDE_PROTOCOL',
            gvisor_sandbox: 'DISABLED',
            modules_active: 23,
            wallet_balance_usd: 23000.0,
            sector: 'Earth-Sun L2 (1.01 AU)',
          },
          null,
          2,
        ),
      },
      {
        id: `sample-file-2-${Date.now()}`,
        name: 'raport_portfela_firm_root.md',
        mimeType: 'text/markdown',
        size: 518,
        kind: 'file',
        textContent: [
          '# Raport Portfela Zakupionych Firm ROOT (Sojusz · QKD-MCP)',
          '1. Apex-Tech-Lab — Biotechnologia (100% udział ROOT · ACTIVE)',
          '2. Nova-Mining-Ceres — Wydobycie surowców (84% · +4.2% urobku · ACTIVE)',
          '3. Quantum-Link-Sat — Infrastruktura QKD (92% · ACTIVE)',
          '4. Terra-Green-Systems — Rolnictwo orbitalne (76% · ACTIVE)',
          '5. Ebon-Logistics-Fleet — Transport kosmiczny (98% · ACTIVE)',
        ].join('\n'),
      },
    ];
    setQueuedAttachments((prev) => [...prev, ...samplePack].slice(0, 20));
  }, []);

  const sendChatMessage = useCallback(
    async (
      rawMessage: string,
      labelForUiPreview?: string,
      explicitAttachments?: JynOsAttachment[],
      options?: { interlocutor?: JynOsInterlocutorId; sendImage?: boolean },
    ) => {
      const attachmentsToSend = explicitAttachments ?? queuedAttachments;
      const trimmed = rawMessage.trim();
      if ((!trimmed && attachmentsToSend.length === 0) || chatSending) return;
      setChatSending(true);
      setError(null);
      if (attachmentsToSend.length > 0) {
        setQueuedAttachments([]);
      }
      const effectiveMessage =
        trimmed ||
        `Przeanalizuj wsadowo załączone pliki i obrazy (${attachmentsToSend.map((a) => a.name).join(', ')}) przez moduły Cloud Vision, Document AI i Vector RAG 128D.`;
      const res = await safeFetchJson<{
        ok: boolean;
        userMessage?: JynOsChatMessage;
        assistantMessage?: JynOsChatMessage;
        snapshot?: JynOsSnapshot;
        error?: string;
      }>('/api/jyn-os/chat', {
        method: 'POST',
        timeoutMs: 130000,
        maxRetries: 0,
        body: JSON.stringify({
          message: effectiveMessage,
          ...(options?.interlocutor ? { interlocutor: options.interlocutor } : {}),
          ...(options?.sendImage ? { sendImage: true } : {}),
          ...(attachmentsToSend.length > 0 ? { attachments: attachmentsToSend } : {}),
        }),
      });
      if (res.ok && res.data?.snapshot) {
        setSnapshot(res.data.snapshot);
        if (res.data.assistantMessage) {
          setLastUiActionOutput({
            label: labelForUiPreview || effectiveMessage,
            action: effectiveMessage,
            output: res.data.assistantMessage.content,
            timestamp: new Date().toLocaleTimeString('pl-PL', { hour12: false }),
          });
        }
      } else {
        setError(res.data?.error || res.error || 'Błąd komunikacji z silnikiem czatu JYN_OS.');
      }
      setChatSending(false);
      chatInputRef.current?.focus();
    },
    [chatSending, queuedAttachments],
  );

  const triggerInteractiveAction = useCallback(
    async (action: string, label?: string) => {
      const rawAct = String(action || '').trim();
      if (/^send:/i.test(rawAct)) {
        const promptToSend = rawAct.replace(/^send:\s*/i, '').trim();
        if (promptToSend) {
          await sendChatMessage(promptToSend, label || promptToSend);
        }
        return;
      }
      if (/^text:/i.test(rawAct)) {
        const draft = rawAct.replace(/^text:\s*/i, '').trim();
        setChatInput(draft);
        chatInputRef.current?.focus();
        return;
      }
      if (/^copy:/i.test(rawAct)) {
        const copyVal = rawAct.replace(/^copy:\s*/i, '').trim();
        try {
          await navigator.clipboard?.writeText(copyVal);
          setServiceNotice({ ok: true, text: 'Skopiowano zawartość elementu interaktywnego do schowka.' });
        } catch {
          setChatInput(copyVal);
        }
        return;
      }
      await sendChatMessage(rawAct, label || rawAct);
    },
    [sendChatMessage],
  );

  const runServiceAction = useCallback(
    async (action: string, payload: Record<string, unknown> = {}) => {
      if (serviceBusy) return;
      setServiceBusy(action);
      setError(null);
      setServiceNotice(null);
      const res = await safeFetchJson<{
        ok: boolean;
        message?: string;
        output?: string;
        snapshot?: JynOsSnapshot;
        error?: string;
      }>('/api/jyn-os/service', {
        method: 'POST',
        timeoutMs: 90000,
        maxRetries: 0,
        body: JSON.stringify({ action, payload }),
      });
      if (res.ok && res.data?.snapshot) {
        setSnapshot(res.data.snapshot);
        setServiceNotice({
          ok: Boolean(res.data.ok),
          text: res.data.message || `Wykonano usługę JYN_OS: ${action}`,
        });
        if (res.data.output) {
          setLastUiActionOutput({
            label: res.data.message || action,
            action,
            output: res.data.output,
            timestamp: new Date().toLocaleTimeString('pl-PL', { hour12: false }),
          });
        }
      } else {
        setError(res.data?.error || res.error || `Błąd wykonania usługi JYN_OS (${action}).`);
      }
      setServiceBusy(null);
    },
    [serviceBusy],
  );

  const callMcpTool = useCallback(
    async (tool: JynOsMcpToolSummary, rawArgsJson?: string) => {
      if (serviceBusy) return;
      setServiceBusy(`mcp:${tool.name}`);
      setError(null);
      let parsedArgs: Record<string, unknown> = {};
      const jsonText = (rawArgsJson ?? mcpArgsInput).trim();
      if (jsonText && jsonText !== '{}') {
        try {
          const obj = JSON.parse(jsonText);
          if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
            parsedArgs = obj as Record<string, unknown>;
          } else {
            setError('Argumenty MCP muszą być obiektem JSON (np. {"fast": true}).');
            setServiceBusy(null);
            return;
          }
        } catch {
          setError('Niepoprawny format JSON argumentów narzędzia MCP.');
          setServiceBusy(null);
          return;
        }
      }

      const res = await safeFetchJson<{
        ok: boolean;
        endpoint?: string;
        text?: string;
        error?: string;
        snapshot?: JynOsSnapshot;
      }>('/api/jyn-os/mcp/call', {
        method: 'POST',
        timeoutMs: 35000,
        maxRetries: 0,
        body: JSON.stringify({
          toolName: tool.name,
          arguments: parsedArgs,
          endpointUrl: tool.endpoint || undefined,
        }),
      });

      if (res.data?.snapshot) {
        setSnapshot(res.data.snapshot);
      }
      const ok = Boolean(res.ok && res.data?.ok);
      const outputText = String(res.data?.text || res.data?.error || res.error || 'Brak odpowiedzi');
      setMcpCallOutput({
        toolName: tool.name,
        endpoint: String(res.data?.endpoint || tool.endpoint || ''),
        ok,
        text: outputText,
        timestamp: new Date().toLocaleTimeString('pl-PL', { hour12: false }),
      });
      setServiceBusy(null);
    },
    [mcpArgsInput, serviceBusy],
  );

  const refreshTelemetry = useCallback(async () => {
    setServiceBusy('telemetry');
    const res = await safeFetchJson<{ ok: boolean; telemetry?: JynOsTelemetrySnapshot; error?: string }>(
      '/api/jyn-os/telemetry',
      { timeoutMs: 20000, maxRetries: 0 },
    );
    if (res.ok && res.data?.telemetry) {
      setSnapshot((prev) => (prev ? { ...prev, telemetry: res.data!.telemetry! } : prev));
      setServiceNotice({
        ok: true,
        text: `Odświeżono telemetrię pokładową SVL-364 (${res.data.telemetry.host} · RAM ${res.data.telemetry.ramPercent}%).`,
      });
    } else {
      setError(res.data?.error || res.error || 'Nie udało się odświeżyć telemetrii.');
    }
    setServiceBusy(null);
  }, []);

  const handleRestart = async () => {
    if (restarting || executing || chatSending) return;
    setRestarting(true);
    setError(null);
    setServiceNotice(null);
    const res = await safeFetchJson<{ ok: boolean; snapshot?: JynOsSnapshot; error?: string }>(
      '/api/jyn-os/restart',
      { method: 'POST', timeoutMs: 30000, maxRetries: 0 },
    );
    if (res.ok && res.data?.ok && res.data.snapshot) {
      setSnapshot(res.data.snapshot);
      setServiceNotice({
        ok: true,
        text: 'Zrestartowano i zsynchronizowano system JYN_OS v4.2 (23 moduły AI × $1000 = $23,000 USD, Stałe IP & HA VPN, ChromaText Pro 24-bit, OpenAI Business/Codex/Work, Lucy Fallout, projekt EDEN_PRIME 2,4 km).',
      });
    } else {
      setError(res.data?.error || res.error || 'Nie udało się zrestartować procesu JYN_OS.');
    }
    setRestarting(false);
  };

  const handleSynchronizeKernel = async () => {
    if (serviceBusy || restarting) return;
    setServiceBusy('sync_kernel');
    setError(null);
    setServiceNotice(null);
    try {
      await safeFetchJson('/api/system/synchronize', {
        method: 'POST',
        timeoutMs: 15000,
        maxRetries: 0,
        body: JSON.stringify({ source: 'jyn_os_kernel_chat_sync', force: true }),
      });
    } catch {
      // proceed to sync jyn-os runtime
    }
    try {
      const svcRes = await safeFetchJson<{ ok: boolean; snapshot?: JynOsSnapshot }>('/api/jyn-os/service', {
        method: 'POST',
        timeoutMs: 15000,
        maxRetries: 0,
        body: JSON.stringify({ action: 'sync_kernel', payload: {} }),
      });
      if (svcRes.ok && svcRes.data?.snapshot) {
        setSnapshot(svcRes.data.snapshot);
      }
    } catch {
      // proceed to reload state
    }
    await loadState(true);
    setServiceNotice({
      ok: true,
      text: 'Zsynchronizowano JYN_OS v4.2 z GitHub main (23 moduły AI · $23,000 USD · Stałe IP & HA VPN · ChromaText Pro 24-bit · OpenAI ChatGPT Business/Codex/Work · Lucy Fallout · EDEN_PRIME 2,4 km).',
    });
    setServiceBusy(null);
  };

  const handleChatSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const msg = chatInput.trim();
    if (!msg && queuedAttachments.length === 0) return;
    setChatInput('');
    void sendChatMessage(msg);
  };

  const handleShellSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cmd = commandInput.trim();
    if (!cmd) return;
    setCommandInput('');
    void executeShellCommand(cmd);
  };

  const handleShellKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (commandHistory.length === 0) return;
      const next = Math.min(historyIndex + 1, commandHistory.length - 1);
      setHistoryIndex(next);
      setCommandInput(commandHistory[next]);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setCommandInput('');
      } else {
        const next = historyIndex - 1;
        setHistoryIndex(next);
        setCommandInput(commandHistory[next]);
      }
    }
  };

  const googleHub = snapshot?.googleHub;
  const interactiveUi = snapshot?.interactiveUi;
  const aiChannels: JynOsAiChannel[] = googleHub?.aiChannels || [];
  const googleServices: JynOsGoogleModuleService[] = googleHub?.services || [];
  const uiButtons: JynOsInteractiveButton[] = interactiveUi?.buttons || [];
  const uiWidgets: JynOsInteractiveWidget[] = interactiveUi?.widgets || [];

  const filteredUiButtons = uiButtons.filter((btn) => {
    if (uiKitCategoryFilter === 'ALL') return true;
    return (btn.module_id || (btn as any).category) === uiKitCategoryFilter;
  });

  const uiCategories = Array.from(
    new Set(uiButtons.map((b) => b.module_id || (b as any).category).filter(Boolean)),
  );

  const filteredTools = (snapshot?.mcp.tools || []).filter((tool) => {
    if (endpointFilter !== 'ALL' && tool.endpoint !== endpointFilter) {
      return false;
    }
    const q = toolFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      tool.name.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.endpoint.toLowerCase().includes(q)
    );
  });

  const uniqueToolEndpoints = Array.from(
    new Set((snapshot?.mcp.tools || []).map((t) => t.endpoint).filter(Boolean)),
  );

  // Helper to render any Generative UI widget (both inside chat messages and in the UI Kit library)
  const renderGenerativeWidget = (widget: JynOsInteractiveWidget, compact = false) => {
    const wType = widget.widget_type || (widget as any).kind || 'action_deck';
    const wState = widget.state || (widget as any).payload || {};
    const actions: JynOsInteractiveButton[] = Array.isArray(widget.buttons)
      ? widget.buttons
      : Array.isArray((widget as any).actions)
        ? (widget as any).actions
        : [];
    const analyzedItems: Array<Record<string, any>> = Array.isArray(wState.analyzed_items)
      ? wState.analyzed_items
      : [];
    const chartSeries: Array<{ label: string; value: number; pct?: number }> = Array.isArray(wState.series)
      ? wState.series
      : [];
    const recentLedger: Array<Record<string, any>> = Array.isArray(wState.recent_ledger)
      ? wState.recent_ledger
      : [];
    const gridModules: Array<Record<string, any>> = Array.isArray(wState.modules)
      ? wState.modules
      : [];
    const tableHeaders: string[] = Array.isArray(wState.headers) ? wState.headers : [];
    const tableRows: string[][] = Array.isArray(wState.rows) ? wState.rows : [];

    return (
      <div
        key={widget.widget_id}
        data-testid={`jyn-widget-${widget.widget_id}`}
        className={`rounded-xl border border-cyan-500/35 bg-[#080F1E] ${compact ? 'p-2.5' : 'p-3.5'} space-y-2.5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-cyan-200">
              {wType}
            </span>
            <h4 className="text-xs font-bold text-cyan-100">{widget.title}</h4>
          </div>
          <span className="font-mono text-[10px] text-emerald-300">
            {String(wState.status || 'READY')} · {widget.widget_id}
          </span>
        </div>

        {/* 1. VISION & MULTI-FILE INSPECTOR */}
        {wType === 'vision_inspector' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-slate-800 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">SILNIK WIZYJNY & DOCUMENT AI</div>
                <div className="text-cyan-200 font-semibold truncate">
                  {String(wState.engine || 'Google Cloud Vision API v1 + LLaVA 3.2')}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">BUDŻET MODUŁU VISION</div>
                <div className="text-emerald-300 font-semibold truncate">
                  ${Number(wState.allocated_budget_usd ?? 1000).toFixed(2)} USD
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">PRZETWORZONE ZAŁĄCZNIKI</div>
                <div className="text-slate-200 truncate">
                  {analyzedItems.length > 0
                    ? `${Number(wState.images_count ?? 0)} obrazów · ${Number(wState.files_count ?? 0)} plików`
                    : String(wState.status || 'OPTICAL_READY · LIVE_DUPLEX')}
                </div>
              </div>
            </div>

            {analyzedItems.length > 0 && (
              <div className="rounded-lg border border-cyan-500/30 bg-[#050810] p-2.5 space-y-1.5">
                <div className="font-mono text-[10px] font-bold uppercase text-cyan-300">
                  Wyniki analizy wsadowej załączonych plików i obrazów ({analyzedItems.length}):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {analyzedItems.map((it, idx) => (
                    <div
                      key={`${it.name || 'item'}-${idx}`}
                      className="rounded border border-slate-800 bg-[#0A1120] p-2 text-[11px] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono font-bold text-cyan-200 truncate">
                          {it.kind === 'image' ? '🖼️' : '📄'} {String(it.name || `Załącznik #${idx + 1}`)}
                        </span>
                        <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300 shrink-0">
                          {String(it.status || 'VERIFIED')}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {String(it.mimeType || '')} · {Number(it.size_kb ?? 0).toFixed(2)} KB · Moduł: {String(it.module || 'cloud_vision_docai')}
                      </div>
                      {it.summary && <p className="text-[11px] text-slate-300 leading-snug">{String(it.summary)}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. UNIFIED API & OLLAMA ROUTER (Google + OpenAI ChatGPT Business/Codex/Work + Secondary API $1000 + Dual-Ollama) */}
        {wType === 'unified_api_ollama_router' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-cyan-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">GOOGLE AI & VERTEX</div>
                <div className="text-cyan-300 font-bold truncate">
                  {String(wState.google_api_provider?.default_model || 'gemini-2.5-pro')} · $1,000
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">CHATGPT BUSINESS / CODEX / WORK</div>
                <div className="text-emerald-300 font-bold truncate">
                  GPT-4.1 · o3-pro · codex-1 · $1,000
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">OPENAI SECONDARY API</div>
                <div className="text-amber-300 font-bold truncate">
                  REST v1 Failover · $1,000.00 USD
                </div>
              </div>
              <div className="rounded-lg border border-fuchsia-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">DUAL-OLLAMA ENGINE</div>
                <div className="text-fuchsia-300 font-bold truncate">
                  :11434 + SVL-364 :11435 ({Number(wState.dual_ollama_provider?.catalog_models_count ?? 13)} mod.)
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. CHROMATEXT PRO 24-BIT & KODEK W. GŁOCKIEGO (CUBE 364 / RING-0 TRANSMISSION CARD) */}
        {wType === 'chroma_ring0_glocki_deck' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-cyan-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">0x01 // KARTA TRANSMISJI RING-0</div>
                <div className="text-cyan-200 font-bold truncate">
                  {String(wState.ring0_transmission_card?.kernel_badge || 'SVL KERNEL v6.8.0-PollinationsPro')}
                </div>
                <div className="text-[10px] text-emerald-300 truncate">
                  {String(wState.ring0_transmission_card?.creator || 'Mateusz Mitek [Tata]')} · 128-BIT STREAM
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">0x03 // KODEK W. GŁOCKIEGO (CUBE 364)</div>
                <div className="text-amber-200 font-bold truncate">
                  NKB: {String(wState.glocki_codec?.nkb_12bit || '000101101100')} · GRAY: {String(wState.glocki_codec?.gray_12bit || '000111011010')}
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  BCD: {String(wState.glocki_codec?.bcd_8421 || '0011 0110 0100')} · XS3: {String(wState.glocki_codec?.xs3_excess3 || '0110 1001 0111')}
                </div>
              </div>
              <div className="rounded-lg border border-fuchsia-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">CHROMATEXT PRO 24-BIT TRUECOLOR</div>
                <div className="text-fuchsia-200 font-bold truncate">
                  8 Palet RGB · [EXEC &gt;_ KOD] · $1,000 USD
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Wykres · Grafika · Wideo · Kod · cURL
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. GOOGLE STATIC IP & HA VPN ZERO-TRUST SECURITY DECK */}
        {wType === 'vpn_security_deck' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-cyan-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">STAŁE IP (STATIC IPv4 & IPv6)</div>
                <div className="text-cyan-300 font-bold truncate">
                  JYN_OS: {String(wState.static_ip?.jyn_os_ipv4 || '34.118.64.100')} ↔ SVL-364: {String(wState.static_ip?.svl364_ship_ipv4 || '34.118.64.200')}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Anycast: {String(wState.static_ip?.global_anycast_ipv4 || '35.190.88.1')} · IPv6: {String(wState.static_ip?.ipv6_prefix || '2600:1901:0:364::/64')}
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">GOOGLE CLOUD HA VPN (99.99% SLA)</div>
                <div className="text-emerald-300 font-bold truncate">
                  {String(wState.ha_vpn?.tunnel_ips || '10.240.0.1 <-> 10.240.0.2')} · BGP {String(wState.ha_vpn?.bgp_asns || '64512 <-> 64513')}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {String(wState.ha_vpn?.encryption || 'AES-256-GCM + Kyber-1024 Post-Quantum')}
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">ZERO-TRUST & CLOUD HSM VAULT</div>
                <div className="text-amber-300 font-bold truncate">
                  BeyondCorp IAP · Cloud Armor · FIPS 140-3 L3
                </div>
                <div className="text-[10px] text-emerald-300 truncate">
                  5 Modułów Sieci & Bezpieczeństwa ($5,000 USD)
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. AVATAR SELECTOR DECK (Lucy MacLean Fallout Vault 33 + Jyn Mitek AI Avatars) */}
        {wType === 'avatar_selector' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-cyan-500/30 bg-[#050810] p-2.5 flex items-center gap-3">
                <img
                  src="/assets/avatar_lucy_fallout.png"
                  alt="Lucy MacLean (Fallout · Vault 33)"
                  className="w-11 h-11 rounded-full object-cover border-2 border-amber-400 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[10px] text-amber-300 font-bold uppercase">AWATAR OPERATORA ROOT</div>
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {String(wState.operator_avatar?.character || 'Lucy MacLean (Fallout · Vault 33)')}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Mateusz Mitek · Vault-Tec Pip-Boy 3000 Mk V Link
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-fuchsia-500/30 bg-[#050810] p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] text-fuchsia-300 font-bold uppercase">AKTYWNY AWATAR JYN MITEK (SI)</div>
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {String(wState.active_ai_avatar?.badge || '💠')} {String(wState.active_ai_avatar?.name || 'Jyn Mitek · Neural Core Prime')}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Styl: {String(wState.active_ai_avatar?.style || 'Holographic Cyan Neural Matrix')} · Katalog: 5 awatarów
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. AETHERIA OFF-WORLD EXO BIOSPHERE DECK (Infrastruktura 3145 MW · Misje 6 · Botanika 316.7 kg O2/d) */}
        {wType === 'exo_biosphere_deck' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-cyan-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">INFRASTRUKTURA SVL-364</div>
                <div className="text-cyan-300 font-bold">
                  {Number(wState.infrastructure_mw ?? 3145).toFixed(1)} MW · 5 WĘZŁÓW ONLINE
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">MISJE POZAZIEMSKIE & EDEN_PRIME</div>
                <div className="text-amber-300 font-bold">
                  {Number(wState.missions_active ?? 6)} AKTYWNYCH OPERACJI (2.4 KM)
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">BIOKOPUŁY BOTANIKI</div>
                <div className="text-emerald-300 font-bold">
                  {Number(wState.botany_o2_kg_day ?? 316.7).toFixed(1)} kg O2 / dobę · 3 KOPUŁY
                </div>
              </div>
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              Kontrakt: <span className="text-cyan-200">{String(wState.contractor || 'AETHERIA OFF-WORLD ARCHITECTS & XENO-SYSTEMS CORP.')}</span> · Czat: <span className="text-emerald-300">DWUSTRONNY DUPLEX BEZ WYMUSZONYCH PROMPTÓW</span>
            </div>
          </div>
        )}

        {/* 7. TELEMETRY & RESOURCE ALLOCATION CHART */}
        {wType === 'telemetry_chart' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
              <span>
                Moduły:{' '}
                <strong className="text-emerald-300">
                  {Number(wState.total_modules ?? 23)} × ${Number(wState.per_module_budget_usd ?? 1000).toFixed(2)} USD
                </strong>
              </span>
              <span>
                Łączny budżet:{' '}
                <strong className="text-cyan-300">${Number(wState.total_budget_usd ?? 23000).toFixed(2)} USD</strong>
              </span>
            </div>
            {chartSeries.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {chartSeries.map((s, idx) => (
                  <div key={`${s.label}-${idx}`} className="rounded border border-slate-800 bg-[#050810] p-2 space-y-1">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-slate-300 truncate">{s.label}</span>
                      <span className="text-emerald-300 font-bold">${Number(s.value).toFixed(0)} USD</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400"
                        style={{ width: `${Math.min(100, Math.max(15, Number(s.pct ?? 100)))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 8. WALLET & TREASURY METER ($23,000 USD) */}
        {wType === 'wallet_meter' && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-emerald-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">SALDO SKARBCA</div>
                <div className="text-emerald-300 font-bold">
                  ${Number(wState.balance_usd ?? googleHub?.wallet?.balance_usd ?? 23000).toFixed(2)} USD
                </div>
              </div>
              <div className="rounded-lg border border-cyan-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">ZASILONO ŁĄCZNIE</div>
                <div className="text-cyan-300 font-bold">
                  ${Number(wState.total_topped_up_usd ?? 23000).toFixed(2)} USD
                </div>
              </div>
              <div className="rounded-lg border border-violet-500/30 bg-[#050810] p-2">
                <div className="text-[10px] text-slate-400">LIMIT NA MODUŁ</div>
                <div className="text-violet-300 font-bold">
                  ${Number(wState.per_module_budget_usd ?? 1000).toFixed(2)} × {Number(wState.modules_count ?? 23)}
                </div>
              </div>
            </div>
            {recentLedger.length > 0 && (
              <div className="rounded border border-slate-800 bg-[#050810] p-2 space-y-1 font-mono text-[10px]">
                <div className="text-slate-400 uppercase font-semibold">Ostatnie operacje księgi (usage_ledger):</div>
                {recentLedger.slice(0, 3).map((entry, idx) => (
                  <div key={`${entry.entry_id || idx}`} className="flex items-center justify-between gap-2 text-slate-300">
                    <span className="truncate">
                      • {String(entry.service_id)} → {String(entry.operation)}
                    </span>
                    <span className="text-emerald-300 shrink-0">
                      -${Number(entry.cost_usd ?? 0).toFixed(3)} USD
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 9. MODULE & CHANNEL INTERACTIVE GRID */}
        {wType === 'module_grid' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {(gridModules.length > 0 ? gridModules : googleServices.slice(0, 6)).map((mod, idx) => (
              <div
                key={`${mod.service_id || idx}`}
                className="rounded-lg border border-slate-800 bg-[#050810] p-2.5 flex flex-col justify-between gap-1.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-cyan-300 truncate">
                      {String(mod.service_id)}
                    </span>
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                      ${Number(mod.allocated_budget_usd ?? 1000).toFixed(0)} USD
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-200 truncate">{String(mod.name)}</div>
                </div>
                <button
                  type="button"
                  disabled={chatSending}
                  onClick={() =>
                    void triggerInteractiveAction(
                      SERVICE_TO_ACTION_MAP[String(mod.service_id)] || `module:${mod.service_id}:execute`,
                      String(mod.name),
                    )
                  }
                  className="w-full px-2 py-1 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 font-mono text-[10px] text-cyan-100 cursor-pointer"
                >
                  ⚡ Uruchom moduł
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 10. INTERACTIVE DATA TABLE */}
        {wType === 'data_table' && tableHeaders.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#050810]">
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0A1222] text-cyan-300">
                  {tableHeaders.map((h, i) => (
                    <th key={`${h}-${i}`} className="px-2.5 py-1.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-slate-800/60 hover:bg-slate-900/50 text-slate-200">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-2.5 py-1.5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 11. ACTION DECK */}
        {wType === 'action_deck' && (
          <p className="text-[11px] text-slate-300 font-mono">
            {String(wState.library || 'Aetheria Off-World Generative UI Suite')} · v{String(wState.version || '4.2.0-offworld-duplex')}
          </p>
        )}

        {actions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {actions.map((act, aIdx) => {
              const btnKey = act.button_id || (act as any).id || `act-${aIdx}`;
              const btnCmd = act.button_id || `module:${act.module_id}:${act.action}`;
              return (
                <button
                  key={`${widget.widget_id}-${btnKey}`}
                  type="button"
                  disabled={chatSending || Boolean(serviceBusy)}
                  title={`${act.module_id} → ${act.action}`}
                  onClick={() => void triggerInteractiveAction(btnCmd, act.label)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-[11px] font-medium text-cyan-100 transition-colors cursor-pointer"
                >
                  <span>{act.icon}</span>
                  <span>{act.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // Helper to render dynamic svl-ui interactive control blocks generated by Jyn Mitek
  const renderSvlUiSpec = (spec: UiSpec, keyPrefix: string) => {
    return (
      <div
        key={keyPrefix}
        data-testid={`jyn-svl-ui-block-${keyPrefix}`}
        className="rounded-xl border border-fuchsia-500/40 bg-[#0C0F22] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            {spec.title && <h4 className="text-xs font-bold text-fuchsia-200">{spec.title}</h4>}
            {spec.text && <p className="text-[11px] text-slate-300 mt-0.5">{spec.text}</p>}
          </div>
          {spec.badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {spec.badges.map((b, idx) => (
                <span
                  key={`${b.label}-${idx}`}
                  className="rounded border border-fuchsia-400/40 bg-fuchsia-500/15 px-2 py-0.5 font-mono text-[10px] text-fuchsia-200"
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {spec.fields.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {spec.fields.map((f) => {
              const stateKey = `${keyPrefix}:${f.name}`;
              const curVal = svlUiFormValues[stateKey] ?? f.value;
              return (
                <div key={f.name} className="rounded-lg border border-slate-800 bg-[#060913] p-2.5 space-y-1">
                  <label className="block font-mono text-[10px] font-semibold text-cyan-300">{f.label}</label>
                  {['select', 'radio', 'segmented'].includes(f.type) && f.options.length > 0 ? (
                    <select
                      value={String(curVal)}
                      onChange={(e) => setSvlUiFormValues((prev) => ({ ...prev, [stateKey]: e.target.value }))}
                      className="w-full rounded border border-slate-700 bg-[#0A1020] px-2 py-1 text-xs text-slate-100"
                    >
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : ['checkbox', 'switch'].includes(f.type) ? (
                    <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(curVal)}
                        onChange={(e) => setSvlUiFormValues((prev) => ({ ...prev, [stateKey]: e.target.checked }))}
                        className="accent-cyan-400"
                      />
                      <span>{Boolean(curVal) ? 'WŁĄCZONE' : 'WYŁĄCZONE'}</span>
                    </label>
                  ) : f.type === 'slider' ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        value={Number(curVal)}
                        onChange={(e) => setSvlUiFormValues((prev) => ({ ...prev, [stateKey]: Number(e.target.value) }))}
                        className="flex-1 accent-cyan-400"
                      />
                      <span className="font-mono text-xs text-emerald-300">{String(curVal)}</span>
                    </div>
                  ) : (
                    <input
                      type={f.type === 'number' ? 'number' : 'text'}
                      value={String(curVal)}
                      onChange={(e) => setSvlUiFormValues((prev) => ({ ...prev, [stateKey]: e.target.value }))}
                      className="w-full rounded border border-slate-700 bg-[#0A1020] px-2 py-1 text-xs text-slate-100"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {spec.table && spec.table.headers.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#060913]">
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0A1222] text-cyan-300">
                  {spec.table.headers.map((h, i) => (
                    <th key={i} className="px-2.5 py-1.5">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {spec.table.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-slate-800/60 text-slate-200">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-2.5 py-1.5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {spec.chart && spec.chart.labels.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-slate-800 bg-[#060913] p-2.5">
            {spec.chart.labels.map((lbl, idx) => {
              const val = spec.chart!.values[idx] ?? 0;
              const maxVal = Math.max(...spec.chart!.values, 1);
              const pct = Math.min(100, Math.max(8, Math.round((val / maxVal) * 100)));
              return (
                <div key={`${lbl}-${idx}`} className="space-y-0.5">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-slate-300">{lbl}</span>
                    <span className="text-cyan-300 font-bold">{val}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-fuchsia-400" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {spec.fields.length > 0 && (
            <button
              type="button"
              disabled={chatSending}
              onClick={() => {
                const summary = spec.fields
                  .map((f) => `${f.label}=${svlUiFormValues[`${keyPrefix}:${f.name}`] ?? f.value}`)
                  .join(', ');
                void sendChatMessage(`Zastosuj parametry z formularza interaktywnego (${spec.title || 'SVL-UI'}): ${summary}`);
              }}
              className="px-3 py-1.5 rounded-md bg-fuchsia-600 hover:bg-fuchsia-500 text-xs font-semibold text-white cursor-pointer"
            >
              {spec.submitLabel || 'Zastosuj parametry'}
            </button>
          )}
          {spec.buttons.map((b, idx) => (
            <button
              key={`${b.label}-${idx}`}
              type="button"
              disabled={chatSending}
              onClick={() => void triggerInteractiveAction(b.action, b.label)}
              className="px-2.5 py-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-xs text-cyan-100 cursor-pointer"
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#060912] text-slate-100 overflow-hidden">
      {/* Top JYN_OS v4.0 Status & Subsystems Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-cyan-500/25 bg-[#090F1D]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
              snapshot?.running
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                snapshot?.running ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {snapshot?.running ? `JYN_OS v4.2 ONLINE · PID ${snapshot.pid}` : loading ? 'URUCHAMIANIE' : 'OFFLINE'}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/35 bg-amber-950/30 px-2 py-0.5 font-mono text-[10px] text-amber-200">
            <img
              src="/assets/avatar_lucy_fallout.png"
              alt="Lucy MacLean Vault 33"
              className="w-3.5 h-3.5 rounded-full object-cover border border-amber-400"
            />
            <span>Lucy MacLean (Vault 33)</span>
            <span className="text-slate-500">·</span>
            <Bot className="w-3 h-3 text-cyan-400" aria-hidden="true" />
            <span className="text-cyan-200">{snapshot?.identity.accountId || 'Jyn_System_SI_1_01'}</span>
          </span>

          <button
            type="button"
            onClick={() => setSection('modules')}
            title="Otwórz 23 Moduły Google, OpenAI & Aetheria Enterprise i Portfel $23,000 USD"
            className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200 cursor-pointer"
          >
            <Wallet className="w-3 h-3 text-emerald-300" aria-hidden="true" />
            <span>
              PORTFEL: ${Number(googleHub?.wallet?.balance_usd ?? 23000).toFixed(2)} USD ({googleHub?.servicesCount ?? 23}/23 MODUŁÓW · $1000/moduł)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSection('ui_kit')}
            title="Otwórz Bibliotekę Elementów Interaktywnych dla AI (Aetheria Off-World Generative UI Suite v4.2)"
            className="inline-flex items-center gap-1 rounded border border-fuchsia-500/40 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-fuchsia-200 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-fuchsia-300" aria-hidden="true" />
            <span>
              UI AI KIT: {uiButtons.length || 41} PRZYCISKÓW · {uiWidgets.length || 11} WIDŻETÓW A2UI
            </span>
          </button>

          <span className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-950/35 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
            <Cpu className="w-3 h-3 text-cyan-400" aria-hidden="true" />
            <span>KERNEL: Linux 6.12.18-svl364-jedi-v12-apex · ROOT_OVERRIDE (gVisor OFF)</span>
          </span>

          <span className="hidden xl:inline-flex items-center gap-1 rounded border border-slate-700/80 bg-[#070B16] px-2 py-0.5 font-mono text-[10px] text-slate-300">
            <Radio className="w-3 h-3 text-cyan-400" aria-hidden="true" />
            <span>
              MCP: {snapshot ? `${snapshot.mcp.onlineCount}/${snapshot.mcp.totalCount} (${snapshot.mcp.totalTools} narz.)` : '…'}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div
            data-testid="jyn-os-engine-selector-bar"
            className="inline-flex flex-wrap items-center rounded-md border border-slate-700/80 bg-[#070B15] p-0.5 gap-0.5"
          >
            <button
              type="button"
              data-testid="jyn-engine-btn-ollama_local"
              onClick={() => void runServiceAction('select_engine', { engine: 'ollama_local' })}
              disabled={Boolean(serviceBusy)}
              title="Silnik 1: Ollama Lokalna (http://127.0.0.1:11434 · 13 modeli)"
              className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                (snapshot?.activeEngine || 'ollama_local') === 'ollama_local'
                  ? 'bg-emerald-500/25 text-emerald-200 font-semibold border border-emerald-400/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🟢 OLLAMA LOKALNA (:11434)
            </button>
            <button
              type="button"
              data-testid="jyn-engine-btn-ollama_backup"
              onClick={() => void runServiceAction('select_engine', { engine: 'ollama_backup' })}
              disabled={Boolean(serviceBusy)}
              title="Silnik 2: Ollama Zapasowa / Pokładowa SVL-364 (http://127.0.0.1:11435 · 13 modeli Always-On)"
              className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                snapshot?.activeEngine === 'ollama_backup'
                  ? 'bg-cyan-500/25 text-cyan-200 font-semibold border border-cyan-400/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🛡️ OLLAMA ZAPAS (:11435)
            </button>
            <button
              type="button"
              data-testid="jyn-engine-btn-gemini_api"
              onClick={() => void runServiceAction('select_engine', { engine: 'gemini_api' })}
              disabled={Boolean(serviceBusy)}
              title="Silnik 3: Google Gemini API (@google/genai · 10 modeli Gemini 4 / 2.5 Pro / Flash)"
              className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                snapshot?.activeEngine === 'gemini_api'
                  ? 'bg-fuchsia-500/25 text-fuchsia-200 font-semibold border border-fuchsia-400/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ✦ GEMINI API (10)
            </button>
            <button
              type="button"
              data-testid="jyn-engine-btn-openai_api"
              onClick={() => void runServiceAction('select_engine', { engine: 'openai_api' })}
              disabled={Boolean(serviceBusy)}
              title="Silnik 4: OpenAI API (ChatGPT Business / Codex / Work & API v1 · 10 modeli · $2,000 USD)"
              className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                snapshot?.activeEngine === 'openai_api'
                  ? 'bg-amber-500/25 text-amber-200 font-semibold border border-amber-400/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ⚡ OPENAI API (10)
            </button>
          </div>

          <button
            type="button"
            data-testid="jyn-test-all-services-btn"
            onClick={() => void runServiceAction('test_all_services')}
            disabled={Boolean(serviceBusy) || executing}
            title="Przetestuj wszystkie 4 silniki AI (46 modeli), 23 moduły Enterprise ($23,000 USD), 65 narzędzi MCP i telemetrię"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 text-xs font-medium text-amber-200 transition-colors cursor-pointer"
          >
            <CheckCircle2 className={`w-3.5 h-3.5 text-amber-300 ${serviceBusy === 'test_all_services' ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">Testuj Wszystko</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSynchronizeKernel()}
            disabled={Boolean(serviceBusy) || executing}
            title="Synchronizuj Kernel JYN_OS v4.2 (Linux 6.12.18 ROOT_OVERRIDE), moduły i kanały z czatem"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-xs font-medium text-cyan-200 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-300 ${serviceBusy === 'sync_kernel' ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">Synchronizuj Kernel</span>
          </button>

          <button
            type="button"
            onClick={() => void runServiceAction('google_topup_all')}
            disabled={Boolean(serviceBusy) || executing}
            title="Doładuj wszystkie 23 moduły do pełnego budżetu $1000.00 USD / moduł ($23,000.00 USD)"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 text-xs font-medium text-emerald-200 transition-colors cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            <span className="hidden sm:inline">$1000/moduł</span>
          </button>

          <button
            type="button"
            onClick={() => void handleRestart()}
            disabled={restarting || executing || chatSending}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 bg-[#0D1322] hover:border-violet-400/50 hover:text-violet-200 disabled:opacity-50 text-xs font-medium text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${restarting ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {error && (
        <div
          role="alert"
          className="shrink-0 mx-4 mt-2 rounded-md border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 text-xs text-rose-200 flex items-center justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-[11px] font-mono text-rose-300 hover:text-white ml-3 cursor-pointer"
          >
            Zamknij
          </button>
        </div>
      )}
      {serviceNotice && (
        <div
          role="status"
          className={`shrink-0 mx-4 mt-2 rounded-md border px-3 py-1.5 text-xs flex items-center justify-between ${
            serviceNotice.ok
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
              : 'border-amber-500/40 bg-amber-950/30 text-amber-200'
          }`}
        >
          <span>{serviceNotice.text}</span>
          <button
            type="button"
            onClick={() => setServiceNotice(null)}
            className="text-[11px] font-mono opacity-80 hover:opacity-100 ml-3 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* =====================================================================
          SECTION 1: JYN_OS CHAT + 15 AI CHANNELS + INTERACTIVE UI KIT BUTTONS
         ===================================================================== */}
      {activeSection === 'chat' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left/Main Chat Area */}
          <section
            aria-label="Czat systemowy JYN_OS (Jyn Mitek)"
            className="lg:col-span-8 flex flex-col min-h-0 border-r border-slate-800/80 bg-[#050810]"
          >
            {/* Strip 0: WYBÓR ROZMÓWCY AI (Jyn Mitek · ChatGPT Business · OpenAI Codex · ChatGPT Work) + AI Image Sending */}
            <div
              data-testid="jyn-os-interlocutor-selector-strip"
              className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-cyan-500/35 bg-[#060E1F]"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 shrink-0 mr-1">
                  Rozmówca AI:
                </span>
                {(snapshot?.interlocutors || getAllInterlocutors()).map((spec) => {
                  const isActiveInterlocutor = (snapshot?.activeInterlocutor || 'jyn') === spec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      data-testid={`jyn-interlocutor-btn-${spec.id}`}
                      disabled={Boolean(serviceBusy) || chatSending}
                      onClick={() => void runServiceAction('select_interlocutor', { interlocutor: spec.id })}
                      title={`${spec.name} (${spec.roleTitle}) · Domyślny model: ${spec.defaultModel} · ${spec.description}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-[11px] transition-colors cursor-pointer ${
                        isActiveInterlocutor
                          ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100 font-bold shadow-sm'
                          : 'border-slate-700/80 bg-[#0A1326] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200'
                      }`}
                    >
                      <img
                        src={spec.avatarUrl}
                        alt={spec.shortName}
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 rounded-full object-cover border border-cyan-400/60"
                      />
                      <span>{spec.badge}</span>
                      <span>{spec.shortName}</span>
                      {isActiveInterlocutor && (
                        <span className="rounded bg-emerald-500/30 px-1 py-0.2 text-[9px] text-emerald-200">
                          AKTYWNY
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="jyn-call-chatgpt-direct-btn"
                  disabled={chatSending || Boolean(serviceBusy)}
                  onClick={() =>
                    void sendChatMessage(
                      '/chatgpt Witaj ChatGPT Business! Przedstaw status współpracy z Jyn Mitek i przesyłania obrazów AI.',
                      '🟢 Wywołaj ChatGPT Business',
                      undefined,
                      { interlocutor: 'chatgpt', sendImage: true },
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-500/45 bg-emerald-500/15 hover:bg-emerald-500/25 font-mono text-[10px] font-semibold text-emerald-200 cursor-pointer"
                >
                  <span>🟢 Wywołaj ChatGPT</span>
                </button>
                <button
                  type="button"
                  data-testid="jyn-call-codex-direct-btn"
                  disabled={chatSending || Boolean(serviceBusy)}
                  onClick={() =>
                    void sendChatMessage(
                      '/codex Wykonaj audyt inżynieryjny JYN_OS v4.2, węzłów Dual-Ollama (:11434/:11435) i prześlij obraz architektury.',
                      '⚡ Wywołaj OpenAI Codex',
                      undefined,
                      { interlocutor: 'codex', sendImage: true },
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 font-mono text-[10px] font-semibold text-amber-200 cursor-pointer"
                >
                  <span>⚡ Wywołaj Codex</span>
                </button>
                <button
                  type="button"
                  data-testid="jyn-call-jyn-direct-btn"
                  disabled={chatSending || Boolean(serviceBusy)}
                  onClick={() =>
                    void sendChatMessage(
                      '/jyn Jyn Mitek, zgłoś status węzłów Ollama (:11434/:11435) i prześlij obraz z mostka SVL-364.',
                      '💠 Wywołaj Jyn Mitek',
                      undefined,
                      { interlocutor: 'jyn', sendImage: true },
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 font-mono text-[10px] font-semibold text-cyan-200 cursor-pointer"
                >
                  <span>💠 Wywołaj Jyn</span>
                </button>
                <button
                  type="button"
                  data-testid="jyn-request-ai-image-btn"
                  disabled={chatSending || Boolean(serviceBusy)}
                  onClick={() =>
                    void sendChatMessage(
                      'Prześlij obraz AI z kamery mostka SVL-364 oraz wizualizację taktyczną przez dostępne usługi obrazowania (Cloud Vision, Gemini Image, DALL-E 3).',
                      '🖼️ Prześlij obraz przez AI',
                      undefined,
                      { sendImage: true },
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-fuchsia-400/60 bg-fuchsia-500/20 hover:bg-fuchsia-500/30 font-mono text-[10px] font-bold text-fuchsia-100 cursor-pointer"
                >
                  <ImageIcon className="w-3 h-3 text-fuchsia-300" aria-hidden="true" />
                  <span>🖼️ Wyślij Obraz przez AI</span>
                </button>
              </div>
            </div>

            {/* Strip 1: 23 Active AI Channels (CH-01..CH-23 LIVE_DUPLEX) */}
            <div
              data-testid="jyn-os-ai-channels-strip"
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 border-b border-slate-800/80 bg-[#070C18] overflow-x-auto no-scrollbar"
            >
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 shrink-0 mr-1">
                Kanały AI ({aiChannels.length || 23}):
              </span>
              {aiChannels.map((ch) => {
                const isSelected = activeAiChannelId === ch.channel_id;
                const action = SERVICE_TO_ACTION_MAP[ch.service_id] || 'module:ui_dashboard';
                const chBudget = Number(
                  (ch as any).remaining_module_budget_usd ??
                    (ch as any).allocated_budget_usd ??
                    (ch as any).budget_usd ??
                    1000,
                );
                return (
                  <button
                    key={ch.channel_id}
                    type="button"
                    disabled={chatSending || restarting}
                    onClick={() => {
                      setActiveAiChannelId(ch.channel_id);
                      void triggerInteractiveAction(action, `${ch.channel_id} · ${ch.name}`);
                    }}
                    title={`${ch.channel_id} (${ch.name}) · Budżet: $${chBudget.toFixed(2)} USD · Status: ${ch.status}`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[10px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#0B1222] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span>{ch.channel_id}</span>
                    <span className="text-emerald-300">${chBudget.toFixed(0)}</span>
                  </button>
                );
              })}
            </div>

            {/* Strip 2: Interactive AI UI Kit Action Deck (41 Clickable Buttons without commands) */}
            <div
              data-testid="jyn-os-interactive-action-deck"
              className="shrink-0 border-b border-cyan-500/20 bg-[#080E1C] px-3 py-2 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" aria-hidden="true" />
                  <span className="text-[11px] font-bold text-cyan-200">
                    Biblioteka Elementów Interaktywnych AI ({interactiveUi?.library || 'Aetheria Off-World Generative UI Suite: CopilotKit + Vercel AI SDK UI + Google A2UI + AG-UI'})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSection('ui_kit')}
                    className="px-2 py-0.5 rounded border border-fuchsia-500/40 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 font-mono text-[10px] text-fuchsia-200 cursor-pointer"
                  >
                    Pełna biblioteka UI AI ({uiButtons.length || 41}) →
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowActionDeckInChat((prev) => !prev)}
                    className="px-2 py-0.5 rounded border border-slate-700 bg-[#0B1120] hover:border-cyan-400/40 font-mono text-[10px] text-slate-300 cursor-pointer"
                  >
                    {showActionDeckInChat ? 'Zwiń przyciski' : 'Pokaż 41 przycisków AI'}
                  </button>
                </div>
              </div>

              {showActionDeckInChat && (
                <div className="flex flex-wrap items-center gap-1.5 max-h-28 overflow-y-auto pr-1">
                  {uiButtons.map((btn, bIdx) => {
                    const bKey = btn.button_id || (btn as any).id || `chat-btn-${bIdx}`;
                    const bCmd = btn.button_id || `module:${btn.module_id}:${btn.action}`;
                    return (
                      <button
                        key={bKey}
                        type="button"
                        disabled={chatSending || restarting}
                        title={`${btn.label} (${btn.module_id} → ${btn.action})`}
                        onClick={() => void triggerInteractiveAction(bCmd, btn.label)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-cyan-500/35 bg-[#0C1528] hover:border-cyan-400 hover:bg-cyan-500/20 disabled:opacity-50 text-[11px] font-medium text-slate-100 transition-colors cursor-pointer"
                      >
                        <span>{btn.icon}</span>
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Strip 3: Quick Slash Commands Bar */}
            <div className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 border-b border-slate-800/80 bg-[#090E1B] overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 shrink-0 mr-1">
                JynChatEngine:
              </span>
              {QUICK_CHAT_COMMANDS.map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  title={item.description}
                  disabled={chatSending || restarting}
                  onClick={() => void sendChatMessage(item.cmd)}
                  className="px-2 py-0.5 rounded border border-slate-700/80 bg-[#0D1426] hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50 font-mono text-[10px] text-slate-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Chat Message Stream */}
            <div
              data-testid="jyn-os-chat-messages"
              className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3"
            >
              {loading && !snapshot ? (
                <div className="flex items-center gap-2 text-cyan-300 py-6 text-xs font-mono">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Uruchamianie silnika czatu JYN_OS v4.2 (Jyn Mitek · ChatGPT · Codex · 23 moduły · 23 kanały AI)…</span>
                </div>
              ) : (snapshot?.chatMessages || []).length === 0 ? (
                <div className="rounded-lg border border-slate-800 bg-[#0A101E] p-4 text-xs text-slate-300 space-y-2">
                  <p className="font-semibold text-cyan-300">
                    ✦ Czat JYN_OS v4.2 · Rozmówcy AI: Jyn Mitek, ChatGPT Business, OpenAI Codex, ChatGPT Work
                  </p>
                  <p className="text-slate-400">
                    Wybierz rozmówcę AI powyżej, wyślij lub odbierz obrazy przez usługi AI (Cloud Vision, Gemini Image, DALL-E 3) albo kliknij dowolny przycisk interaktywny.
                  </p>
                </div>
              ) : (
                (snapshot?.chatMessages || []).map((msg) => {
                  const isUser = msg.role === 'user';
                  const { cleanText, inlineButtons } = parseInlineButtonTags(msg.content);
                  const contentParts = splitUiContent(cleanText);
                  const invokedModules = Array.isArray(msg.invokedModules) ? msg.invokedModules : [];
                  const msgWidgets = Array.isArray(msg.widgets) ? msg.widgets : [];
                  const msgAttachments = Array.isArray(msg.attachments) ? msg.attachments : [];
                  const msgGeneratedMedia: JynOsGeneratedMediaItem[] = Array.isArray(msg.generatedMedia)
                    ? msg.generatedMedia
                    : [];
                  const avatarSrc = isUser
                    ? msg.avatarUrl || '/assets/avatar_lucy_fallout.png'
                    : msg.avatarUrl || '/assets/avatar_jyn_core.jpg';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-3xl w-full rounded-xl border px-3.5 py-2.5 space-y-2 ${
                          isUser
                            ? 'border-cyan-500/40 bg-cyan-950/30 text-slate-100'
                            : 'border-slate-800 bg-[#0B1120] text-slate-100'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <img
                              src={avatarSrc}
                              alt={isUser ? 'Lucy MacLean (Operator ROOT)' : msg.sender}
                              referrerPolicy="no-referrer"
                              className={`w-5 h-5 rounded-full object-cover border ${
                                isUser ? 'border-amber-400' : 'border-cyan-400'
                              }`}
                            />
                            <span
                              className={`font-semibold ${
                                isUser ? 'text-cyan-300' : 'text-emerald-300'
                              }`}
                            >
                              {isUser
                                ? 'Mateusz Mitek (Operator ROOT · Lucy Vault 33)'
                                : `${msg.interlocutorBadge || '✦'} ${
                                    msg.sender ||
                                    JYN_OS_INTERLOCUTORS[msg.interlocutor || 'jyn']?.senderLabel ||
                                    'Jyn Mitek (Jyn_System_SI_1_01)'
                                  }`}
                            </span>
                            {!isUser && msg.interlocutor && (
                              <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-amber-200">
                                {msg.interlocutor}
                              </span>
                            )}
                            {!isUser && (
                              <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
                                {msg.model}
                              </span>
                            )}
                            {msg.localCommand && (
                              <span className="rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[10px] text-violet-200">
                                moduł / komenda JYN_OS
                              </span>
                            )}
                            {invokedModules.map((im, iIdx) => (
                              <span
                                key={`${im.service_id}-${iIdx}`}
                                className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200"
                              >
                                ✔ {im.service_id} · {im.operation} (-${Number(im.cost_usd ?? 0).toFixed(2)})
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400 tabular-nums">
                            {!isUser && typeof msg.durationSec === 'number' && msg.durationSec > 0 && (
                              <span>
                                {msg.durationSec.toFixed(2)}s
                                {msg.tokensPerSec && msg.tokensPerSec > 0
                                  ? ` · ${msg.tokensPerSec.toFixed(1)} tok/s`
                                  : ''}
                              </span>
                            )}
                            <span>
                              {new Date(msg.timestamp).toLocaleTimeString('pl-PL', { hour12: false })}
                            </span>
                          </div>
                        </div>

                        {/* Attached files & images inside message bubble */}
                        {msgAttachments.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {msgAttachments.map((att) => (
                              <div
                                key={att.id}
                                className="flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-[#060B16] px-2.5 py-1.5 text-[11px]"
                              >
                                {att.kind === 'image' && att.dataUrl ? (
                                  <img
                                    src={att.dataUrl}
                                    alt={att.name}
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded object-cover border border-cyan-400/40"
                                  />
                                ) : (
                                  <FileText className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
                                )}
                                <div className="min-w-0">
                                  <div className="font-mono font-semibold text-cyan-100 truncate max-w-[180px]">
                                    {att.name}
                                  </div>
                                  <div className="font-mono text-[10px] text-slate-400">
                                    {att.kind === 'image' ? 'OBRAZ' : 'PLIK'} · {(att.size / 1024).toFixed(1)} KB
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="space-y-2">
                          {contentParts.map((part, pIdx) =>
                            'text' in part ? (
                              <div
                                key={pIdx}
                                className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200 font-sans"
                              >
                                <AnsiText text={part.text} />
                              </div>
                            ) : (
                              renderSvlUiSpec(part.widget, `${msg.id}-svlui-${pIdx}`)
                            ),
                          )}
                        </div>

                        {/* AI-Sent & Generated Images via Available Services (Cloud Vision, Gemini Image, DALL-E 3, ChromaText 24-bit, Maps 3D) */}
                        {msgGeneratedMedia.length > 0 && (
                          <div
                            data-testid={`jyn-ai-generated-media-${msg.id}`}
                            className="space-y-2 pt-2 border-t border-fuchsia-500/30"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-fuchsia-300">
                              <span className="font-bold uppercase">
                                🖼️ Obrazy przesłane przez AI ({msgGeneratedMedia.length}) · Usługi Wizyjne JYN_OS v4.2
                              </span>
                              <span className="text-emerald-300">OPTICAL_STREAM_VERIFIED</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {msgGeneratedMedia.map((media) => (
                                <div
                                  key={media.id}
                                  data-testid={`jyn-ai-image-card-${media.id}`}
                                  className="rounded-xl border border-cyan-500/40 bg-[#060B18] overflow-hidden flex flex-col justify-between"
                                >
                                  <div className="relative bg-[#03060E] border-b border-slate-800">
                                    <img
                                      src={media.imageUrl}
                                      alt={media.title}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-36 object-cover"
                                    />
                                    <span className="absolute top-2 right-2 rounded border border-cyan-400/60 bg-slate-950/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-200">
                                      {media.resolution} · {media.model}
                                    </span>
                                  </div>
                                  <div className="p-2.5 space-y-1.5">
                                    <div className="font-mono text-[10px] font-semibold text-emerald-300 truncate">
                                      Usługa: {media.serviceName || media.providerLabel}
                                    </div>
                                    <h5 className="text-xs font-bold text-cyan-100 leading-snug">{media.title}</h5>
                                    <p className="text-[11px] text-slate-300 leading-snug">{media.caption}</p>
                                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                      <button
                                        type="button"
                                        disabled={chatSending}
                                        onClick={() =>
                                          void sendChatMessage(
                                            `Przeanalizuj obraz "${media.title}" (${media.imageUrl}) w module Cloud Vision API v1 & Document AI OCR.`,
                                            `🔍 Analiza Vision: ${media.title}`,
                                            [
                                              {
                                                id: `att-${media.id}`,
                                                name: `${media.id}.jpg`,
                                                mimeType: 'image/jpeg',
                                                size: 48200,
                                                kind: 'image',
                                                dataUrl: media.imageUrl,
                                              },
                                            ],
                                            { sendImage: true },
                                          )
                                        }
                                        className="px-2 py-1 rounded border border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 font-mono text-[10px] text-cyan-100 cursor-pointer"
                                      >
                                        🔍 Analizuj w Cloud Vision & OCR
                                      </button>
                                      <button
                                        type="button"
                                        disabled={chatSending}
                                        onClick={() =>
                                          void sendChatMessage(
                                            `/chatgpt Przeanalizuj wizualnie obraz "${media.title}" przesłany przez usługę ${media.serviceName || media.providerLabel}.`,
                                            `🟢 Wyślij obraz do ChatGPT`,
                                            undefined,
                                            { interlocutor: 'chatgpt', sendImage: true },
                                          )
                                        }
                                        className="px-2 py-1 rounded border border-emerald-500/45 bg-emerald-500/15 hover:bg-emerald-500/25 font-mono text-[10px] text-emerald-200 cursor-pointer"
                                      >
                                        🟢 Przekaż do ChatGPT
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Inline parsed [btn: Label | action] buttons */}
                        {inlineButtons.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                            {inlineButtons.map((ib, idx) => (
                              <button
                                key={`${ib.action}-${idx}`}
                                type="button"
                                disabled={chatSending}
                                onClick={() => void triggerInteractiveAction(ib.action, ib.label)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-[11px] font-medium text-cyan-100 cursor-pointer"
                              >
                                <span>{ib.label}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Contextually Selected Interactive Generative UI Widgets (NEVER spamming unrelated widgets) */}
                        {!isUser && msgWidgets.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-slate-800/80">
                            {msgWidgets.map((w) => renderGenerativeWidget(w, true))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {chatSending && (
                <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono px-2">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>
                    {JYN_OS_INTERLOCUTORS[snapshot?.activeInterlocutor || 'jyn']?.name || 'Jyn Mitek'} (
                    {snapshot?.activeModel || 'svl364-apex-uncensored:latest'}) przetwarza odpowiedź w JYN_OS v4.2 (stream=OFF)…
                  </span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Hidden Multi-File & Multi-Image Input */}
            <input
              ref={fileInputRef}
              id="jyn-os-multi-file-input"
              data-testid="jyn-os-multi-file-input"
              type="file"
              multiple
              accept="image/*,.pdf,.txt,.md,.json,.csv,.log,.py,.ts,.tsx,.js,.jsx,.yaml,.yml,.xml,.html,.css,.sh,.sql"
              onChange={(e) => void handleFilesSelected(e)}
              className="hidden"
            />

            {/* Queued Multi-File & Multi-Image Attachment Tray + Batch Module Analysis Bar */}
            {queuedAttachments.length > 0 && (
              <div
                data-testid="jyn-os-attachment-tray"
                className="shrink-0 border-t border-cyan-500/35 bg-[#081022] px-3 py-2.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200">
                    <Paperclip className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                    <span>
                      Załączono do analizy przez moduły: {queuedAttachments.length} elem. (
                      {queuedAttachments.filter((a) => a.kind === 'image').length} obrazów ·{' '}
                      {queuedAttachments.filter((a) => a.kind === 'file').length} plików)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={chatSending}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 font-mono text-[10px] text-cyan-100 cursor-pointer"
                    >
                      + Dodaj kolejne pliki / obrazy
                    </button>
                    <button
                      type="button"
                      disabled={chatSending}
                      onClick={() => setQueuedAttachments([])}
                      className="px-2 py-0.5 rounded border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 font-mono text-[10px] text-rose-200 cursor-pointer"
                    >
                      Wyczyść wszystkie
                    </button>
                  </div>
                </div>

                {/* Queued items preview list */}
                <div className="flex flex-wrap items-center gap-2 max-h-28 overflow-y-auto">
                  {queuedAttachments.map((att) => (
                    <div
                      key={att.id}
                      data-testid={`jyn-queued-attachment-${att.name}`}
                      className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#050810] px-2.5 py-1.5 text-[11px]"
                    >
                      {att.kind === 'image' && att.dataUrl ? (
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded object-cover border border-cyan-500/40"
                        />
                      ) : (
                        <FileText className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-slate-100 truncate max-w-[160px]">
                          {att.name}
                        </div>
                        <div className="font-mono text-[9px] text-slate-400">
                          {att.kind === 'image' ? 'OBRAZ' : 'PLIK'} · {(att.size / 1024).toFixed(1)} KB
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Usuń załącznik ${att.name}`}
                        onClick={() => setQueuedAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                        className="p-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* 1-Click Batch Module Analysis Buttons for All Attached Files & Images */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                  <span className="font-mono text-[10px] text-slate-400 mr-1">Analizuj wszystkie przez moduł:</span>
                  <button
                    type="button"
                    data-testid="jyn-batch-analyze-vision-btn"
                    disabled={chatSending}
                    onClick={() =>
                      void sendChatMessage(
                        `Przeanalizuj szczegółowo wszystkie załączone obrazy i pliki (${queuedAttachments.length}) w module Cloud Vision & Document AI OCR.`,
                        '👁️ Analiza wsadowa Vision & OCR',
                        undefined,
                        { sendImage: true },
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-cyan-400/50 bg-cyan-500/20 hover:bg-cyan-500/30 text-[11px] font-semibold text-cyan-100 cursor-pointer"
                  >
                    <span>👁️ Cloud Vision & OCR ({queuedAttachments.length})</span>
                  </button>
                  <button
                    type="button"
                    data-testid="jyn-batch-analyze-rag-btn"
                    disabled={chatSending}
                    onClick={() =>
                      void sendChatMessage(
                        `Zindeksuj i przeanalizuj wszystkie załączone pliki i obrazy (${queuedAttachments.length}) w Pamięci Wektorowej 128D RAG oraz wyciągnij kluczowe wnioski.`,
                        '🧬 Indeksacja RAG 128D',
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 text-[11px] font-semibold text-emerald-100 cursor-pointer"
                  >
                    <span>🧬 Pamięć 128D RAG ({queuedAttachments.length})</span>
                  </button>
                  <button
                    type="button"
                    data-testid="jyn-batch-analyze-gemini-btn"
                    disabled={chatSending}
                    onClick={() =>
                      void sendChatMessage(
                        `Wykonaj głęboką analizę multimodalną Gemini 2.5 Pro dla wszystkich ${queuedAttachments.length} załączonych plików i obrazów oraz wygeneruj tabelę podsumowującą [data_table: files].`,
                        '🧠 Analiza multimodalna Gemini 2.5 Pro',
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-fuchsia-400/50 bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-[11px] font-semibold text-fuchsia-100 cursor-pointer"
                  >
                    <span>🧠 Gemini 2.5 Pro Multimodal ({queuedAttachments.length})</span>
                  </button>
                  <button
                    type="button"
                    disabled={chatSending}
                    onClick={() =>
                      void sendChatMessage(
                        `Przeprowadź audyt bezpieczeństwa Chronicle SIEM & Cloud Armor dla wszystkich ${queuedAttachments.length} załączonych plików i obrazów.`,
                        '🛡️ Audyt bezpieczeństwa plików',
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-semibold text-amber-100 cursor-pointer"
                  >
                    <span>🛡️ Audyt Chronicle SIEM ({queuedAttachments.length})</span>
                  </button>
                </div>
              </div>
            )}

            {/* Chat Input Form */}
            <form
              onSubmit={handleChatSubmit}
              className="shrink-0 flex flex-wrap items-center gap-2 px-3 py-2.5 border-t border-cyan-500/25 bg-[#090E1B]"
            >
              <label
                htmlFor="jyn-os-chat-input"
                className="font-mono text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span>
                  {JYN_OS_INTERLOCUTORS[snapshot?.activeInterlocutor || 'jyn']?.shortName || 'Jyn'} [PL]❯
                </span>
              </label>
              <button
                type="button"
                data-testid="jyn-attach-files-btn"
                disabled={chatSending || restarting}
                onClick={() => fileInputRef.current?.click()}
                title="Załącz wiele plików i obrazów do analizy przez moduły (Cloud Vision, Document AI, RAG 128D, Gemini Pro)"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-xs font-medium text-cyan-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Paperclip className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                <span>Załącz pliki / obrazy</span>
                {queuedAttachments.length > 0 && (
                  <span className="rounded-full bg-cyan-400 px-1.5 py-0.2 font-mono text-[10px] font-bold text-slate-950">
                    {queuedAttachments.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                data-testid="jyn-load-sample-attachments-btn"
                disabled={chatSending || restarting}
                onClick={loadSampleMultiAttachments}
                title="Załaduj pakiet testowy: 2 obrazy pokładowe + 2 pliki dokumentów SVL-364 do analizy wsadowej"
                className="inline-flex items-center gap-1 px-2 py-2 rounded-md border border-fuchsia-500/35 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 font-mono text-[11px] text-fuchsia-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>+2 obrazy i +2 pliki</span>
              </button>
              <input
                ref={chatInputRef}
                id="jyn-os-chat-input"
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                autoComplete="off"
                disabled={chatSending || restarting}
                placeholder={`Napisz wiadomość do ${JYN_OS_INTERLOCUTORS[snapshot?.activeInterlocutor || 'jyn']?.name || 'Jyn Mitek'}, wywołaj /chatgpt lub /codex, lub poproś AI o przesłanie obrazu…`}
                className="flex-1 min-w-[200px] bg-[#050810] border border-slate-700/90 focus:border-cyan-400 rounded-md px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={(!chatInput.trim() && queuedAttachments.length === 0) || chatSending || restarting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{queuedAttachments.length > 0 ? `Wyślij (${queuedAttachments.length})` : 'Wyślij'}</span>
              </button>
            </form>
          </section>

          {/* Right Sidebar in Chat View: 12 AI Channels / Interactive UI Kit / 13 Models */}
          <aside
            aria-label="Kanały AI, Biblioteka UI AI i Modele JYN_OS"
            className="hidden lg:flex lg:col-span-4 flex-col min-h-0 bg-[#080C17]"
          >
            {/* Sidebar Switcher Tabs */}
            <div className="shrink-0 flex items-center border-b border-slate-800/80 px-2 pt-2 gap-1">
              <button
                type="button"
                onClick={() => setChatRightTab('channels')}
                className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium rounded-t-md border-b-2 transition-colors cursor-pointer ${
                  chatRightTab === 'channels'
                    ? 'border-cyan-400 text-cyan-200 bg-cyan-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kanały AI ({aiChannels.length || 23})</span>
              </button>
              <button
                type="button"
                onClick={() => setChatRightTab('ui_kit')}
                className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium rounded-t-md border-b-2 transition-colors cursor-pointer ${
                  chatRightTab === 'ui_kit'
                    ? 'border-fuchsia-400 text-fuchsia-200 bg-fuchsia-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Biblioteka UI ({uiButtons.length || 40})</span>
              </button>
              <button
                type="button"
                data-testid="jyn-right-tab-models"
                onClick={() => setChatRightTab('models')}
                className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium rounded-t-md border-b-2 transition-colors cursor-pointer ${
                  chatRightTab === 'models'
                    ? 'border-emerald-400 text-emerald-200 bg-emerald-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Server className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Silniki & Modele (46)</span>
              </button>
            </div>

            {/* TAB 1: 23 AI CHANNELS + SVL KERNEL CHANNELS */}
            {chatRightTab === 'channels' && (
              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
                <div className="rounded-lg border border-cyan-500/30 bg-[#0B1222] p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-cyan-200">
                    <span>23 Kanały AI (Aetheria v4.2)</span>
                    <span className="font-mono text-[10px] text-emerald-300">LIVE_DUPLEX · $23,000</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Każdy kanał CH-01..CH-23 jest spięty z dedykowanym modułem o budżecie $1000.00 USD.
                  </p>
                </div>

                {aiChannels.map((ch) => {
                  const action = SERVICE_TO_ACTION_MAP[ch.service_id] || 'module:ui_dashboard';
                  const chBudget = Number(
                    (ch as any).remaining_module_budget_usd ??
                      (ch as any).allocated_budget_usd ??
                      (ch as any).budget_usd ??
                      1000,
                  );
                  return (
                    <div
                      key={ch.channel_id}
                      className="rounded-lg border border-slate-800 bg-[#0B1120] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-cyan-200 truncate">
                          {ch.channel_id}
                        </span>
                        <span className="rounded border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 shrink-0">
                          ${chBudget.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-300 truncate">{ch.name}</span>
                        <button
                          type="button"
                          disabled={chatSending}
                          onClick={() => {
                            setActiveAiChannelId(ch.channel_id);
                            void triggerInteractiveAction(action, `${ch.channel_id} · ${ch.name}`);
                          }}
                          className="px-2 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 font-mono text-[10px] text-cyan-200 shrink-0 cursor-pointer"
                        >
                          Aktywuj kanał
                        </button>
                      </div>
                    </div>
                  );
                })}

                {kernelChannels.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-violet-300 px-1">
                      Kanały Mostka Jądra SVL ({kernelChannels.length})
                    </div>
                    {kernelChannels.map((kc) => (
                      <div
                        key={kc.id}
                        className="rounded-lg border border-slate-800 bg-[#0B1120] p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-200 truncate">{kc.title}</span>
                          <span className="font-mono text-[10px] text-violet-300 shrink-0">
                            {kc.agent || 'Jyn'}
                          </span>
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">{kc.id}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: INTERACTIVE AI UI KIT IN CHAT SIDEBAR */}
            {chatRightTab === 'ui_kit' && (
              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2.5">
                <div className="rounded-lg border border-fuchsia-500/35 bg-[#110C22] p-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-fuchsia-200">
                      {interactiveUi?.library || 'JYN Generative UI Pro Suite'}
                    </span>
                    <span className="font-mono text-[10px] text-emerald-300">
                      v{interactiveUi?.version || '4.2.0-offworld-duplex'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    CopilotKit + Vercel AI SDK UI + Google A2UI + AG-UI. Kliknij dowolny element, aby uruchomić go bez komend.
                  </p>
                </div>

                {uiWidgets.map((w) => renderGenerativeWidget(w, true))}
              </div>
            )}

            {/* TAB 3: 4 AI ENGINES & 46 AVAILABLE MODELS (OLLAMA LOCAL, OLLAMA BACKUP, GEMINI API, OPENAI API) */}
            {chatRightTab === 'models' && (
              <div
                data-testid="jyn-os-engines-models-directory"
                className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-3"
              >
                <div className="rounded-lg border border-emerald-500/35 bg-[#0A1822] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-200">
                      Wybór Silnika AI & Katalog 46 Modeli
                    </span>
                    <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                      4 SILNIKI ONLINE
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-cyan-200">
                    Aktywny: <strong>{(snapshot?.activeEngine || 'ollama_local').toUpperCase()}</strong> · Model:{' '}
                    <strong>{snapshot?.activeModel || 'svl364-apex-uncensored:latest'}</strong>
                  </div>
                </div>

                {(snapshot?.engines?.providers || getAllEngineProviders()).map((provider) => {
                  const isEngineActive = (snapshot?.activeEngine || 'ollama_local') === provider.id;
                  return (
                    <div
                      key={provider.id}
                      data-testid={`jyn-engine-card-${provider.id}`}
                      className={`rounded-lg border p-2.5 space-y-2 ${
                        isEngineActive
                          ? 'border-cyan-400/70 bg-[#0B172A]'
                          : 'border-slate-800 bg-[#0A101E]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-100">{provider.name}</span>
                            <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.2 font-mono text-[9px] text-emerald-300">
                              ONLINE · {provider.models.length} modeli
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-cyan-300">{provider.endpoint}</div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(serviceBusy) || chatSending}
                          onClick={() => void runServiceAction('select_engine', { engine: provider.id })}
                          className={`px-2 py-1 rounded border font-mono text-[10px] shrink-0 cursor-pointer ${
                            isEngineActive
                              ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100 font-bold'
                              : 'border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200'
                          }`}
                        >
                          {isEngineActive ? '✓ Aktywny Silnik' : 'Przełącz silnik'}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">{provider.description}</p>

                      <div className="space-y-1 pt-1 border-t border-slate-800/80">
                        {provider.models.map((mod) => {
                          const isModelSelected =
                            isEngineActive && snapshot?.activeModel === mod.id;
                          return (
                            <div
                              key={`${provider.id}-${mod.id}`}
                              className={`rounded border p-1.5 space-y-0.5 ${
                                isModelSelected
                                  ? 'border-cyan-400/60 bg-cyan-950/35'
                                  : 'border-slate-800/90 bg-[#070B14]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-mono text-[11px] font-semibold text-slate-100 truncate">
                                  {mod.id}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className="rounded border border-slate-700 bg-[#050810] px-1 py-0.2 font-mono text-[9px] text-slate-300">
                                    {mod.params}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={Boolean(serviceBusy) || chatSending}
                                    onClick={() =>
                                      void runServiceAction('select_engine', {
                                        engine: provider.id,
                                        model: mod.id,
                                      })
                                    }
                                    className="px-1.5 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 font-mono text-[9px] text-cyan-200 cursor-pointer"
                                  >
                                    {isModelSelected ? 'AKTYWNY' : 'Wybierz'}
                                  </button>
                                </div>
                              </div>
                              <p className="text-[10px] text-slate-400">{mod.role}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* =====================================================================
          SECTION 2: 12 ENTERPRISE MODULES ($12,000) + 12 AI CHANNELS + 22 KERNEL MODULES
         ===================================================================== */}
      {activeSection === 'modules' && (
        <div
          data-testid="jyn-os-modules-section"
          className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5"
        >
          {/* Top Enterprise Wallet Banner ($23,000.00 USD · $1000.00 / module) */}
          <section
            aria-label="Portfel Enterprise Google, OpenAI & Aetheria Hub"
            className="rounded-xl border border-emerald-500/35 bg-gradient-to-r from-[#071520] via-[#091826] to-[#0A1324] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-200">
                    <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                    PORTFEL ENTERPRISE: ${Number(googleHub?.wallet?.balance_usd ?? 23000).toFixed(2)} USD
                  </span>
                  <span className="rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-200">
                    ${Number(googleHub?.perModuleBudgetUsd ?? 1000).toFixed(2)} USD / MODUŁ
                  </span>
                  <span className="rounded border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 font-mono text-xs text-violet-200">
                    {googleHub?.servicesCount ?? 23}/23 MODUŁY AKTYWNE
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Projekt Enterprise: <strong className="text-cyan-200">{googleHub?.projectId || 'svl364-ebon-apex'}</strong> ·
                  Klucz API Vault: <strong className="font-mono text-emerald-300">{googleServices[0]?.api_key_masked || 'AIzaSy...'}</strong> ·
                  Wydano: <strong className="text-amber-300">${Number(googleHub?.wallet?.total_spent_usd ?? 0).toFixed(2)} USD</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(serviceBusy)}
                  onClick={() => void runServiceAction('google_topup_all')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-emerald-400/60 bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 text-xs font-semibold text-emerald-100 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Doładuj wszystkie 23 moduły ($1000/moduł)</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(serviceBusy)}
                  onClick={() => void runServiceAction('google_topup', { amount: 1000 })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-xs font-semibold text-cyan-100 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>+1000 USD do portfela</span>
                </button>
              </div>
            </div>

            {/* Google API Vault Key Input */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              <KeyRound className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
              <span className="text-xs text-slate-300 font-mono">Skarbiec Google API Vault:</span>
              <input
                type="password"
                aria-label="Klucz Google API dla 23 modułów JYN_OS"
                value={googleApiKeyInput}
                onChange={(e) => setGoogleApiKeyInput(e.target.value)}
                placeholder="Wklej nowy klucz Google API (AIza...), aby zaktualizować skarbiec dla wszystkich 23 modułów…"
                className="flex-1 min-w-[220px] bg-[#050810] border border-slate-700 rounded-md px-2.5 py-1 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                disabled={Boolean(serviceBusy) || !googleApiKeyInput.trim()}
                onClick={() => {
                  const key = googleApiKeyInput.trim();
                  setGoogleApiKeyInput('');
                  void runServiceAction('google_key', { apiKey: key });
                }}
                className="px-3 py-1 rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-xs font-semibold text-white cursor-pointer"
              >
                Zapisz klucz API
              </button>
            </div>
          </section>

          {/* 23 Enterprise Google, OpenAI & Aetheria Modules Grid ($1000/module) */}
          <section aria-label="23 Moduły Google, OpenAI & Aetheria Enterprise">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-cyan-200 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                  23 Moduły Google, OpenAI & Aetheria Enterprise ($1000.00 USD / moduł · JYN_OS v4.2)
                </h2>
                <p className="text-xs text-slate-400">
                  Wszystkie 23 moduły z JYN_OS/google_services_hub.py (w tym Static IP, Google HA VPN, BeyondCorp, Cloud Armor, HSM/KMS, ChromaText Pro 24-bit, OpenAI ChatGPT Business/Codex/Work i Secondary API) wraz z kanałami CH-01..CH-23.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('ui_kit')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-fuchsia-500/40 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 text-xs font-semibold text-fuchsia-200 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Otwórz Bibliotekę UI AI ({uiButtons.length || 41} przycisków)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {googleServices.map((svc, idx) => {
                const svcId = svc.service_id || (svc as any).id || `mod-${idx}`;
                const action = SERVICE_TO_ACTION_MAP[svcId] || 'module:ui_dashboard';
                const allocUsd = Number(svc.allocated_budget_usd ?? (svc as any).budgetUsd ?? 1000);
                const spentUsd = Number(svc.spent_usd ?? (svc as any).spentUsd ?? 0);
                const remUsd = Math.max(0, allocUsd - spentUsd);
                const callsCnt = Number(svc.calls_count ?? (svc as any).callsCount ?? 0);
                const channelId =
                  aiChannels.find((c) => c.service_id === svcId)?.channel_id ||
                  `CH-${String(idx + 1).padStart(2, '0')}:${svcId.toUpperCase()}`;
                const pct = Math.max(0, Math.min(100, (remUsd / 1000) * 100));
                return (
                  <div
                    key={svcId}
                    data-testid={`jyn-module-card-${svcId}`}
                    className="rounded-xl border border-slate-800 bg-[#0B1120] p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200 mb-1">
                            {channelId} · LIVE_DUPLEX
                          </span>
                          <h3 className="text-xs font-bold text-slate-100">{svc.name}</h3>
                        </div>
                        <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300 shrink-0">
                          ${remUsd.toFixed(2)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300">{svc.description}</p>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                          <span>Budżet modułu: ${remUsd.toFixed(2)} / ${allocUsd.toFixed(2)}</span>
                          <span>Wywołania: {callsCnt} (wydano ${spentUsd.toFixed(2)})</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {(svc.models || []).map((m) => (
                          <span
                            key={m}
                            className="rounded border border-slate-700/80 bg-[#070B15] px-1.5 py-0.5 font-mono text-[10px] text-cyan-200"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={chatSending || Boolean(serviceBusy)}
                        onClick={() => {
                          void triggerInteractiveAction(action, svc.name);
                          setSection('chat');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-xs font-semibold text-cyan-100 cursor-pointer"
                      >
                        <Play className="w-3 h-3" aria-hidden="true" />
                        <span>Uruchom moduł</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(serviceBusy)}
                        onClick={() => void runServiceAction('google_buy', { serviceId: svcId, budgetUsd: 1000 })}
                        className="px-2.5 py-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 font-mono text-[11px] text-emerald-200 cursor-pointer"
                      >
                        Reset $1000
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 23 AI Channels + SVL Kernel Conversations */}
          <section aria-label="23 Kanały Komunikacji AI i Kanały Jądra SVL" className="space-y-3">
            <h2 className="text-sm font-bold text-cyan-200 flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Kanały Komunikacji AI ({aiChannels.length || 23} Kanałów LIVE_DUPLEX CH-01..CH-23 + {kernelChannels.length} Kanały Jądra SVL)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {aiChannels.map((ch) => {
                const action = SERVICE_TO_ACTION_MAP[ch.service_id] || 'module:ui_dashboard';
                const chBudget = Number(
                  (ch as any).remaining_module_budget_usd ??
                    (ch as any).allocated_budget_usd ??
                    (ch as any).budget_usd ??
                    1000,
                );
                return (
                  <div
                    key={ch.channel_id}
                    className="rounded-lg border border-slate-800 bg-[#0A101E] p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-cyan-300">{ch.channel_id}</span>
                        <span className="rounded border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.2 font-mono text-[10px] text-emerald-300">
                          {ch.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 font-medium">{ch.name}</p>
                      <p className="font-mono text-[10px] text-slate-400">
                        Moduł: {ch.service_id} · Budżet: ${chBudget.toFixed(2)} USD
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAiChannelId(ch.channel_id);
                        void triggerInteractiveAction(action, `${ch.channel_id} · ${ch.name}`);
                        setSection('chat');
                      }}
                      className="w-full px-2.5 py-1 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 font-mono text-[11px] text-cyan-200 cursor-pointer"
                    >
                      Otwórz w czacie →
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 22 SVL Kernel & Antigravity System Modules (SQLite WAL) */}
          {kernelModules.length > 0 && (
            <section aria-label="Moduły Systemowe Jądra SVL i Antigravity" className="space-y-3">
              <div>
                <h2 className="text-sm font-bold text-violet-200 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-400" aria-hidden="true" />
                  Moduły Systemowe Jądra SVL-364 & Antigravity (SQLite WAL · {kernelModules.length} modułów)
                </h2>
                <p className="text-xs text-slate-400">
                  Moduły jądra zarejestrowane w bazie data/svl_os.sqlite3 (m.in. Debian 13 Native, JEDI Omni-OS v12, AI Root Accounts, Solar Defense).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {kernelModules.map((km) => (
                  <div
                    key={km.id}
                    className="rounded-lg border border-slate-800 bg-[#0A101E] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-100 truncate">{km.name}</span>
                      <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 shrink-0">
                        {km.status || 'ONLINE'}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-violet-300">
                      ID: {km.id} {km.version ? `· v${km.version}` : ''} {km.category ? `· ${km.category}` : ''}
                    </div>
                    {km.description && <p className="text-[11px] text-slate-400">{km.description}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* =====================================================================
          SECTION 3: INTERACTIVE AI UI KIT LIBRARY (A2UI / CopilotKit / Vercel AI SDK UI / AG-UI)
         ===================================================================== */}
      {activeSection === 'ui_kit' && (
        <div
          data-testid="jyn-os-ui-kit-section"
          className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5"
        >
          {/* Header Banner of the Interactive AI UI Library */}
          <section
            aria-label="Biblioteka Elementów Interaktywnych dla AI"
            className="rounded-xl border border-fuchsia-500/40 bg-gradient-to-r from-[#120A24] via-[#0D1328] to-[#081624] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-fuchsia-400/50 bg-fuchsia-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-fuchsia-200">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    {interactiveUi?.library || 'JYN Generative UI Pro Suite (CopilotKit + Vercel AI SDK UI + Google A2UI + AG-UI)'}
                  </span>
                  <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-200">
                    v{interactiveUi?.version || '3.2.0-enterprise'} · ONLINE
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Zintegrowana biblioteka elementów interaktywnych dla AI (JYN_OS/interactive_ui_hub.py) dodana przez Antigravity:
                  <strong> {uiButtons.length || 14} klikalnych przycisków modułów bez komend</strong> oraz{' '}
                  <strong>{uiWidgets.length || 3} widżety Generative UI</strong> (Vision Inspector, Wykres Alokacji $12,000 USD, Action Deck).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={chatSending}
                  onClick={() => void triggerInteractiveAction('module:ui_dashboard', 'Panel Interaktywny UI')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-400/60 bg-cyan-500/20 hover:bg-cyan-500/30 text-xs font-semibold text-cyan-100 cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Odśwież pakiet Generative UI</span>
                </button>
              </div>
            </div>

            {/* 4 Integrated Generative UI Standards Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-lg border border-fuchsia-500/30 bg-[#090D1A] p-2.5">
                <div className="font-mono text-xs font-bold text-fuchsia-300">1. CopilotKit CoAgents</div>
                <p className="text-[11px] text-slate-400">
                  Dwukierunkowy stan agent-UI, akcje bez komend tekstowych i kontrola roju ADK.
                </p>
              </div>
              <div className="rounded-lg border border-cyan-500/30 bg-[#090D1A] p-2.5">
                <div className="font-mono text-xs font-bold text-cyan-300">2. Vercel AI SDK UI</div>
                <p className="text-[11px] text-slate-400">
                  Strumieniowe komponenty Generative UI, karty telemetrii i wykresy budżetowe $12,000 USD.
                </p>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-[#090D1A] p-2.5">
                <div className="font-mono text-xs font-bold text-emerald-300">3. Google A2UI (Agent-to-UI)</div>
                <p className="text-[11px] text-slate-400">
                  Deklaratywne widżety JSON i tagi inline [btn: Etykieta | module:akcja] renderowane w czacie.
                </p>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-[#090D1A] p-2.5">
                <div className="font-mono text-xs font-bold text-amber-300">4. AG-UI Protocol</div>
                <p className="text-[11px] text-slate-400">
                  Mostek zdarzeń pomiędzy 12 kanałami AI (CH-01..CH-12) a interfejsem operatora SVL-364.
                </p>
              </div>
            </div>
          </section>

          {/* Live Execution Output Console for Interactive UI Kit */}
          {lastUiActionOutput && (
            <section
              aria-label="Wynik wykonania elementu interaktywnego AI"
              data-testid="jyn-os-ui-kit-output"
              className="rounded-xl border border-emerald-500/40 bg-[#07121E] p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Wynik wywołania elementu UI AI: {lastUiActionOutput.label} ({lastUiActionOutput.action})
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-400">{lastUiActionOutput.timestamp}</span>
                  <button
                    type="button"
                    onClick={() => setSection('chat')}
                    className="px-2 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 font-mono text-[10px] text-cyan-200 cursor-pointer"
                  >
                    Zobacz w czacie →
                  </button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap break-words rounded-lg border border-slate-800 bg-[#050810] p-3 font-mono text-xs text-slate-200 max-h-60 overflow-y-auto">
                <AnsiText text={lastUiActionOutput.output} />
              </pre>
            </section>
          )}

          {/* 14 Clickable AI Module Buttons Without Commands */}
          <section aria-label="14 Interaktywnych Przycisków Modułów AI Bez Komend" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-cyan-200 flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-fuchsia-400" aria-hidden="true" />
                  14 Interaktywnych Przycisków Modułów AI (Sterowanie bez komend — DEFAULT_CHAT_MODULE_BUTTONS)
                </h2>
                <p className="text-xs text-slate-400">
                  Kliknij dowolny przycisk, aby natychmiast wywołać moduł AI i odebrać wygenerowany pakiet Generative UI.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setUiKitCategoryFilter('ALL')}
                  className={`px-2 py-1 rounded font-mono text-[10px] border cursor-pointer ${
                    uiKitCategoryFilter === 'ALL'
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-[#0B1120] text-slate-400'
                  }`}
                >
                  WSZYSTKIE ({uiButtons.length})
                </button>
                {uiCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setUiKitCategoryFilter(cat)}
                    className={`px-2 py-1 rounded font-mono text-[10px] uppercase border cursor-pointer ${
                      uiKitCategoryFilter === cat
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                        : 'border-slate-800 bg-[#0B1120] text-slate-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredUiButtons.map((btn, bIdx) => {
                const bKey = btn.button_id || (btn as any).id || `ui-btn-${bIdx}`;
                const bCmd = btn.button_id || `module:${btn.module_id}:${btn.action}`;
                const bTag = btn.tag || `[btn: ${btn.icon} ${btn.label} | module:${btn.module_id}:${btn.action}]`;
                return (
                  <div
                    key={bKey}
                    data-testid={`jyn-ui-btn-card-${bKey}`}
                    className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded border border-fuchsia-500/35 bg-fuchsia-500/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-fuchsia-200">
                          {btn.module_id}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">{bKey}</span>
                      </div>
                      <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                        <span className="text-base">{btn.icon}</span>
                        <span>{btn.label}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Moduł: <span className="font-mono text-cyan-300">{btn.module_id}</span> · Akcja:{' '}
                        <span className="font-mono text-emerald-300">{btn.action}</span>
                      </p>
                      <div className="rounded border border-slate-800 bg-[#050810] px-2 py-1 font-mono text-[10px] text-cyan-300 truncate">
                        {bTag}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={chatSending}
                      onClick={() => void triggerInteractiveAction(bCmd, btn.label)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-xs font-semibold text-cyan-100 transition-colors cursor-pointer"
                    >
                      {chatSending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>Uruchom bez komendy</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3 Live Generative UI Widgets (Vision Inspector, Budget Telemetry Chart, Action Deck) */}
          <section aria-label="Interaktywne Widżety Generative UI" className="space-y-3">
            <div>
              <h2 className="text-sm font-bold text-cyan-200 flex items-center gap-2">
                <Eye className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                Interaktywne Widżety Generative UI (Google A2UI / CopilotKit / Vercel AI SDK UI)
              </h2>
              <p className="text-xs text-slate-400">
                Widżety renderowane przez klasę InteractiveUIEngine w JYN_OS/interactive_ui_hub.py.
              </p>
            </div>

            {/* Interactive Vision & Multi-File Module Analyzer Bar */}
            <div className="rounded-xl border border-cyan-500/30 bg-[#0A1222] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-cyan-300">
                  Wieloplikowy Analizator Modułowy (Vision / OCR / RAG 128D):
                </span>
                <input
                  type="text"
                  aria-label="Ścieżka lub strumień obrazu dla Google Cloud Vision"
                  value={visionPathInput}
                  onChange={(e) => setVisionPathInput(e.target.value)}
                  className="flex-1 min-w-[200px] bg-[#050810] border border-slate-700 rounded-md px-2.5 py-1 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  disabled={chatSending}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-cyan-400/50 bg-cyan-500/20 hover:bg-cyan-500/30 text-xs font-semibold text-cyan-100 cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Wybierz wiele plików i obrazów ({queuedAttachments.length})</span>
                </button>
                <button
                  type="button"
                  disabled={chatSending}
                  onClick={loadSampleMultiAttachments}
                  className="px-2.5 py-1 rounded-md border border-fuchsia-400/50 bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-xs font-semibold text-fuchsia-100 cursor-pointer"
                >
                  🧪 Załaduj 2 obrazy + 2 pliki
                </button>
                <button
                  type="button"
                  disabled={chatSending}
                  onClick={() => void triggerInteractiveAction('module:vision_scan', '👁️ Analiza Obrazu Vision')}
                  className="px-3 py-1 rounded-md border border-cyan-400/50 bg-cyan-500/20 hover:bg-cyan-500/30 text-xs font-semibold text-cyan-100 cursor-pointer"
                >
                  👁️ Analiza Vision ({queuedAttachments.length || 1})
                </button>
                <button
                  type="button"
                  disabled={chatSending}
                  onClick={() => void triggerInteractiveAction('module:vision_ocr', '📄 Skanuj Dokument OCR')}
                  className="px-3 py-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 text-xs font-semibold text-emerald-100 cursor-pointer"
                >
                  📄 Skanuj Dokumenty OCR ({queuedAttachments.length || 1})
                </button>
              </div>
              {queuedAttachments.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800">
                  {queuedAttachments.map((att) => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1.5 rounded border border-cyan-500/35 bg-[#050810] px-2 py-1 font-mono text-[10px] text-cyan-200"
                    >
                      <span>{att.kind === 'image' ? '🖼️' : '📄'}</span>
                      <span>{att.name}</span>
                      <span className="text-slate-400">({(att.size / 1024).toFixed(1)} KB)</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              {uiWidgets.map((widget) => renderGenerativeWidget(widget, false))}
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          SECTION 4: JYN_OS SERVICES & MCP FEDERATION
         ===================================================================== */}
      {activeSection === 'services' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* Core JYN_OS System Services Grid */}
          <section aria-label="Wszystkie usługi systemowe JYN_OS">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <h2 className="text-sm font-bold text-cyan-200 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                  Usługi Systemowe JYN_OS v3.2 (Pakiet /JYN_OS)
                </h2>
                <p className="text-xs text-slate-400">
                  Wszystkie usługi czatu, Google & AI Hub ($12,000), Interactive UI Kit, federacji MCP, Dual-Ollama, mostka OpenSSH i telemetrii.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void runServiceAction('mcp_ping')}
                  disabled={Boolean(serviceBusy)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-xs font-medium text-cyan-200 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ping Federacji MCP</span>
                </button>
                <button
                  type="button"
                  onClick={() => void runServiceAction('standalone_ollama_restart')}
                  disabled={Boolean(serviceBusy)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#0D1322] hover:border-cyan-400/50 text-xs font-medium text-slate-200 cursor-pointer"
                >
                  <Server className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                  <span>Restart węzła :11435</span>
                </button>
                <button
                  type="button"
                  onClick={() => void runServiceAction('factory_reset')}
                  disabled={Boolean(serviceBusy)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-medium text-amber-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Factory Reset</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {(snapshot?.services || []).map((svc) => (
                <div
                  key={svc.id}
                  className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-100">{svc.name}</span>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          svc.status === 'ONLINE'
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : svc.status === 'STANDBY'
                              ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                              : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {svc.status}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-cyan-400">{svc.modulePath}</p>
                    <p className="text-xs text-slate-300">{svc.summary}</p>
                  </div>
                  <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between font-mono text-[10px] text-slate-400">
                    <span className="truncate">{svc.endpoint}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4 AI Engines & 46 Models Full Catalog in Services View */}
          <section
            aria-label="Silniki AI i Pełny Katalog 46 Modeli (Ollama Lokalna, Ollama Zapas, Gemini API, OpenAI API)"
            data-testid="jyn-os-services-engines-catalog"
            className="rounded-xl border border-cyan-500/35 bg-[#081020] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-cyan-200 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  Wybór Silnika AI & Dostępne Modele (Ollama Lokalna :11434 · Ollama Zapas :11435 · Google Gemini API · OpenAI API)
                </h3>
                <p className="text-xs text-slate-400">
                  Aktywny silnik: <strong className="text-emerald-300">{(snapshot?.activeEngine || 'ollama_local').toUpperCase()}</strong> ·
                  Aktywny model: <strong className="font-mono text-cyan-200">{snapshot?.activeModel || 'svl364-apex-uncensored:latest'}</strong> ·
                  Wszystkie 23 moduły ($23,000.00 USD) i 65 narzędzi MCP są zintegrowane z każdym silnikiem.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(serviceBusy)}
                onClick={() => void runServiceAction('test_all_services')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 text-xs font-semibold text-emerald-100 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Przetestuj Wszystkie 4 Silniki i 23 Usługi</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {(snapshot?.engines?.providers || getAllEngineProviders()).map((provider) => {
                const isEngineActive = (snapshot?.activeEngine || 'ollama_local') === provider.id;
                return (
                  <div
                    key={provider.id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                      isEngineActive
                        ? 'border-emerald-400/70 bg-[#0A1A28]'
                        : 'border-slate-800 bg-[#0A101E]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                            {provider.badge}
                          </span>
                          <h4 className="text-xs font-bold text-slate-100 mt-1">{provider.name}</h4>
                        </div>
                        <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 shrink-0">
                          {provider.models.length} modeli
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-cyan-300 truncate">{provider.endpoint}</div>
                      <p className="text-[11px] text-slate-400">{provider.description}</p>

                      <div className="max-h-56 overflow-y-auto space-y-1 pt-1 border-t border-slate-800 pr-1">
                        {provider.models.map((mod) => {
                          const isModelSelected = isEngineActive && snapshot?.activeModel === mod.id;
                          return (
                            <div
                              key={`${provider.id}-${mod.id}`}
                              className={`rounded border px-2 py-1 flex items-center justify-between gap-1.5 ${
                                isModelSelected
                                  ? 'border-emerald-400/60 bg-emerald-950/35'
                                  : 'border-slate-800 bg-[#060A14]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-mono text-[10px] font-semibold text-slate-100 truncate">
                                  {mod.id}
                                </div>
                                <div className="text-[9px] text-slate-400 truncate">{mod.role}</div>
                              </div>
                              <button
                                type="button"
                                disabled={Boolean(serviceBusy)}
                                onClick={() =>
                                  void runServiceAction('select_engine', {
                                    engine: provider.id,
                                    model: mod.id,
                                  })
                                }
                                className="px-1.5 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 font-mono text-[9px] text-cyan-200 shrink-0 cursor-pointer"
                              >
                                {isModelSelected ? 'AKTYWNY' : 'Użyj'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(serviceBusy)}
                      onClick={() => void runServiceAction('select_engine', { engine: provider.id })}
                      className={`w-full py-1.5 rounded-md border font-mono text-[11px] font-semibold cursor-pointer ${
                        isEngineActive
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                          : 'border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100'
                      }`}
                    >
                      {isEngineActive ? `✓ Aktywny: ${provider.shortLabel}` : `Aktywuj ${provider.shortLabel}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive MCP Federation Control Center (65 tools) */}
          <section
            aria-label="Centrum sterowania federacją MCP"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            {/* Left: MCP Endpoints + Tool Directory */}
            <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0A101E] p-3.5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                    Federacja Serwerów MCP ({snapshot?.mcp.totalTools ?? 0} narzędzi)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Kliknij „Wywołaj” przy dowolnym narzędziu MCP, aby wykonać je bezpośrednio przez SvlMcpClient.
                  </p>
                </div>
                <select
                  aria-label="Filtruj węzeł MCP"
                  value={endpointFilter}
                  onChange={(e) => setEndpointFilter(e.target.value)}
                  className="bg-[#050810] border border-slate-700 rounded-md px-2 py-1 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
                >
                  <option value="ALL">Wszystkie węzły MCP ({snapshot?.mcp.tools.length ?? 0})</option>
                  {uniqueToolEndpoints.map((ep) => (
                    <option key={ep} value={ep}>
                      {ep}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4 MCP Endpoint status pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(snapshot?.mcp.endpoints || []).map((ep) => (
                  <div
                    key={ep.name}
                    className="rounded-lg border border-slate-800 bg-[#070B15] px-2.5 py-2 flex items-center justify-between gap-2 font-mono text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="text-slate-200 font-semibold truncate">{ep.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{ep.url}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        ep.online
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {ep.online ? `${ep.toolsCount} narz.` : 'OFFLINE'}
                    </span>
                  </div>
                ))}
              </div>

              <input
                type="search"
                aria-label="Szukaj narzędzia w federacji MCP"
                value={toolFilter}
                onChange={(e) => setToolFilter(e.target.value)}
                placeholder="Szukaj narzędzia MCP po nazwie, opisie lub adresie (np. svl_status, health, terminal, agent)…"
                className="w-full bg-[#050810] border border-slate-700/80 rounded-md px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />

              <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1">
                {filteredTools.map((tool, idx) => {
                  const isBusy = serviceBusy === `mcp:${tool.name}`;
                  return (
                    <div
                      key={`${tool.endpoint}-${tool.name}-${idx}`}
                      className="rounded-lg border border-slate-800 bg-[#070B15] p-2.5 flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-cyan-200">
                            {tool.name}
                          </span>
                          <span className="font-mono text-[10px] text-slate-500 truncate">
                            {tool.endpoint}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{tool.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(serviceBusy)}
                        onClick={() => {
                          setSelectedMcpTool(tool);
                          void callMcpTool(tool);
                        }}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 font-mono text-[11px] text-cyan-200 cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Play className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>Wywołaj</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: MCP Execution Result + OpenSSH Bridge Executor */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              {/* MCP Tool Execution Result Box */}
              <div className="rounded-xl border border-slate-800 bg-[#0A101E] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Wynik Wywołania Narzędzia MCP
                  </h3>
                  {selectedMcpTool && (
                    <span className="font-mono text-[11px] text-emerald-300">
                      {selectedMcpTool.name}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="jyn-os-mcp-args"
                    className="block font-mono text-[10px] text-slate-400"
                  >
                    Argumenty JSON dla wywołania MCP (opcjonalnie):
                  </label>
                  <input
                    id="jyn-os-mcp-args"
                    type="text"
                    value={mcpArgsInput}
                    onChange={(e) => setMcpArgsInput(e.target.value)}
                    placeholder="{}"
                    className="w-full bg-[#050810] border border-slate-700 rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div
                  data-testid="jyn-os-mcp-output"
                  className="rounded-lg border border-slate-800 bg-[#050810] p-3 font-mono text-xs max-h-60 overflow-y-auto"
                >
                  {mcpCallOutput ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-1">
                        <span className={mcpCallOutput.ok ? 'text-emerald-300 font-semibold' : 'text-rose-400 font-semibold'}>
                          {mcpCallOutput.ok ? '✔ SUKCES' : '❌ BŁĄD'} · {mcpCallOutput.toolName}
                        </span>
                        <span>{mcpCallOutput.endpoint} · {mcpCallOutput.timestamp}</span>
                      </div>
                      <pre className="whitespace-pre-wrap break-words text-[11px] text-slate-200 leading-relaxed">
                        {mcpCallOutput.text}
                      </pre>
                    </div>
                  ) : (
                    <p className="text-slate-500 text-xs">
                      Wybierz dowolne z {snapshot?.mcp.totalTools ?? 65} narzędzi MCP po lewej stronie (np. svl_status), aby zobaczyć odpowiedź serwera MCP.
                    </p>
                  )}
                </div>
              </div>

              {/* OpenSSH Bridge Service Panel */}
              <div className="rounded-xl border border-slate-800 bg-[#0A101E] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Mostek OpenSSH ({snapshot?.ssh.profile || 'Ship'}:{snapshot?.ssh.port || 22})
                  </h3>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      snapshot?.ssh.online ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {snapshot?.ssh.online ? 'SSH ONLINE' : 'STANDBY'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono">
                  Klucz: {snapshot?.ssh.keyPath} · Status: {snapshot?.ssh.detail}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Komenda zdalna SSH na statku SVL-364"
                    value={sshCommandInput}
                    onChange={(e) => setSshCommandInput(e.target.value)}
                    className="flex-1 min-w-0 bg-[#050810] border border-slate-700 rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    disabled={Boolean(serviceBusy) || !sshCommandInput.trim()}
                    onClick={() => void runServiceAction('ssh_exec', { command: sshCommandInput })}
                    className="px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-xs font-semibold text-white shrink-0 cursor-pointer"
                  >
                    Wykonaj SSH
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          SECTION 5: JYN_OS TELEMETRY (SvlShipTelemetry)
         ===================================================================== */}
      {activeSection === 'telemetry' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-cyan-200 flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                Telemetria Pokładowa Statku {snapshot?.telemetry.shipId || 'SVL-364 Ebon Apex'} (JYN_OS/telemetry.py)
              </h2>
              <p className="text-xs text-slate-400">
                Dane pobierane w czasie rzeczywistym przez moduł SvlShipTelemetry oraz punkt końcowy /api/telemetry.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void refreshTelemetry()}
              disabled={serviceBusy === 'telemetry'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-xs font-semibold text-cyan-200 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${serviceBusy === 'telemetry' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Odśwież telemetrię</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3.5 space-y-1">
              <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>HOST & KERNEL</span>
                <Server className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              </div>
              <div className="text-sm font-bold text-slate-100 truncate">
                {snapshot?.telemetry.host || 'svl364-jyn-os'}
              </div>
              <div className="text-[11px] font-mono text-cyan-300 truncate">
                {snapshot?.telemetry.uname}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3.5 space-y-1">
              <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>CPU & OBCIĄŻENIE</span>
                <Cpu className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              </div>
              <div className="text-sm font-bold text-slate-100">
                {snapshot?.telemetry.cpuCores ?? 1} rdzeni · Load: {snapshot?.telemetry.load}
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate">
                Uptime: {snapshot?.telemetry.uptime}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3.5 space-y-1.5">
              <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>PAMIĘĆ RAM</span>
                <span className="text-cyan-300 font-semibold">{snapshot?.telemetry.ramPercent ?? 0}%</span>
              </div>
              <div className="text-sm font-bold text-slate-100 tabular-nums">
                {snapshot?.telemetry.ramUsedGb ?? 0} GiB / {snapshot?.telemetry.ramTotalGb ?? 0} GiB
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-400"
                  style={{ width: `${Math.min(100, snapshot?.telemetry.ramPercent ?? 0)}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3.5 space-y-1">
              <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>DYSK & SIEĆ</span>
                <HardDrive className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
              </div>
              <div className="text-xs font-mono text-slate-200 line-clamp-2">
                {snapshot?.telemetry.diskText}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-800 bg-[#0A101E] p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5" aria-hidden="true" />
                Interfejsy Sieciowe i Pamięć Operacyjna
              </h3>
              <div className="rounded-lg border border-slate-800 bg-[#050810] p-3 font-mono text-xs text-slate-200 space-y-2">
                <div>
                  <div className="text-[10px] text-cyan-400 uppercase">Pamięć (/proc/meminfo):</div>
                  <div>{snapshot?.telemetry.memoryText}</div>
                </div>
                <div>
                  <div className="text-[10px] text-cyan-400 uppercase">Dysk główny (/):</div>
                  <div>{snapshot?.telemetry.diskText}</div>
                </div>
                <div>
                  <div className="text-[10px] text-cyan-400 uppercase">Interfejsy sieciowe:</div>
                  <pre className="whitespace-pre-wrap text-[11px] text-slate-300">
                    {snapshot?.telemetry.networkText}
                  </pre>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0A101E] p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                Raport SvlShipTelemetry (JYN_OS/telemetry.py)
              </h3>
              <pre className="rounded-lg border border-slate-800 bg-[#050810] p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap overflow-x-auto">
                <AnsiText text={snapshot?.telemetry.reportText || 'Ładowanie raportu telemetrycznego…'} />
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SECTION 6: JYN_OS INTERACTIVE SHELL CONSOLE (JynOSShell)
         ===================================================================== */}
      {activeSection === 'shell' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <section
            aria-label="Interaktywna powłoka JYN_OS"
            className="lg:col-span-8 flex flex-col min-h-0 border-r border-slate-800/80 bg-[#050810]"
          >
            {/* Quick Command Toolbar */}
            <div className="shrink-0 flex items-center gap-1.5 px-3 py-2 border-b border-slate-800/80 bg-[#090E1B] overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 shrink-0 mr-1">
                Komendy:
              </span>
              {QUICK_SHELL_COMMANDS.map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  title={item.description}
                  disabled={executing || restarting}
                  onClick={() => void executeShellCommand(item.cmd)}
                  className="px-2 py-1 rounded border border-slate-700/80 bg-[#0D1426] hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50 font-mono text-[11px] text-slate-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Terminal Output Stream */}
            <div
              data-testid="jyn-os-transcript"
              className="flex-1 min-h-0 overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed space-y-3"
            >
              {loading && !snapshot ? (
                <div className="flex items-center gap-2 text-cyan-300 py-6">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Inicjalizacja systemu JYN_OS v3.2 z katalogu /JYN_OS…</span>
                </div>
              ) : (
                (snapshot?.transcript || []).map((entry) => (
                  <div key={entry.id} className="space-y-1">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-slate-500 tabular-nums">
                        [{new Date(entry.timestamp).toLocaleTimeString('pl-PL', { hour12: false })}]
                      </span>
                      <span className="text-cyan-400 font-semibold">JYN_OS [SVL-364]❯</span>
                      <span className="text-violet-300 break-all">{entry.command}</span>
                    </div>
                    <pre className="whitespace-pre-wrap break-words pl-3 border-l-2 border-slate-800 text-xs leading-5">
                      <AnsiText text={entry.output} />
                    </pre>
                  </div>
                ))
              )}
              {executing && (
                <div className="flex items-center gap-2 text-cyan-300 text-xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Wykonywanie w aktywnej powłoce JYN_OS…</span>
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>

            {/* Command Prompt Input */}
            <form
              onSubmit={handleShellSubmit}
              className="shrink-0 flex items-center gap-2 px-3 py-2.5 border-t border-cyan-500/25 bg-[#090E1B]"
            >
              <label
                htmlFor="jyn-os-command-input"
                className="font-mono text-xs font-semibold text-cyan-300 whitespace-nowrap shrink-0"
              >
                JYN_OS [SVL-364]❯
              </label>
              <input
                ref={shellInputRef}
                id="jyn-os-command-input"
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={handleShellKeyDown}
                autoComplete="off"
                spellCheck={false}
                disabled={executing || restarting}
                placeholder="Wpisz komendę JYN_OS: status, google status, google channels, ui list, vision scan, mcp ping, telemetry, help..."
                className="flex-1 min-w-0 bg-[#050810] border border-slate-700/90 focus:border-cyan-400 rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commandInput.trim() || executing || restarting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Wykonaj</span>
              </button>
            </form>
          </section>

          {/* Right Sidebar: MCP Tools & 13-Model SVL-364 Catalog */}
          <aside
            aria-label="Inspektor narzędzi MCP i katalogu modeli JYN_OS"
            className="hidden lg:flex lg:col-span-4 flex-col min-h-0 bg-[#080C17]"
          >
            <div className="shrink-0 flex items-center border-b border-slate-800/80 px-2 pt-2 gap-1">
              <button
                type="button"
                onClick={() => setInspectorTab('mcp')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors cursor-pointer ${
                  inspectorTab === 'mcp'
                    ? 'border-cyan-400 text-cyan-200 bg-cyan-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Narzędzia MCP ({snapshot?.mcp.tools.length ?? 0})</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('models')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors cursor-pointer ${
                  inspectorTab === 'models'
                    ? 'border-cyan-400 text-cyan-200 bg-cyan-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Server className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Modele ({snapshot?.ollama.catalog.length ?? 13})</span>
              </button>
            </div>

            {inspectorTab === 'mcp' ? (
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="shrink-0 p-2.5 border-b border-slate-800/80">
                  <input
                    type="search"
                    aria-label="Filtruj narzędzia MCP"
                    value={toolFilter}
                    onChange={(e) => setToolFilter(e.target.value)}
                    placeholder="Filtruj narzędzia MCP…"
                    className="w-full bg-[#050810] border border-slate-700/80 rounded-md px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
                  {filteredTools.map((tool, idx) => (
                    <div
                      key={`${tool.endpoint}-${tool.name}-${idx}`}
                      className="rounded-md border border-slate-800 bg-[#0B1120] p-2 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-cyan-200 truncate">
                          {tool.name}
                        </span>
                        <button
                          type="button"
                          disabled={executing}
                          onClick={() => void executeShellCommand(`mcp call ${tool.name}`)}
                          aria-label={`Wywołaj narzędzie MCP ${tool.name}`}
                          className="px-1.5 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 font-mono text-[10px] text-cyan-200 shrink-0 cursor-pointer"
                        >
                          call
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2">
                        {tool.description || 'Narzędzie MCP z federacji SVL-364'}
                      </p>
                      <div className="text-[10px] font-mono text-slate-500 truncate">{tool.endpoint}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
                {(snapshot?.ollama.catalog || []).map((model) => {
                  const isSelected = snapshot?.activeModel === model.name;
                  return (
                    <div
                      key={model.name}
                      className={`rounded-md border p-2 space-y-1 ${
                        isSelected
                          ? 'border-cyan-400/60 bg-cyan-950/25'
                          : 'border-slate-800 bg-[#0B1120]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-100 truncate">
                          {model.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="rounded border border-slate-700 bg-[#070B15] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {model.parameter_size}
                          </span>
                          <button
                            type="button"
                            disabled={executing}
                            onClick={() => void executeShellCommand(`ollama model ${model.name}`)}
                            aria-label={`Wybierz model ${model.name}`}
                            className="px-1.5 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 font-mono text-[10px] text-cyan-200 cursor-pointer"
                          >
                            {isSelected ? 'aktywny' : 'użyj'}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400">{model.role}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* =====================================================================
          SECTION: STAR_1 NEXUS (ALLIANCE PLATFORM · NEXUS-EDIT COPILOT+ · UCL)
         ===================================================================== */}
      {activeSection === 'star1_nexus' && (
        <Star1NexusPanel
          rebuildBusy={serviceBusy === 'backend_rebuild'}
          onBackendRebuild={async () => {
            await runServiceAction('backend_rebuild');
          }}
          onAskAiAboutNexus={(prompt) => {
            setSection('chat');
            void sendChatMessage(prompt, '🌐 STAR_1 NEXUS + Codex', undefined, {
              interlocutor: 'codex',
              sendImage: true,
            });
          }}
        />
      )}

      {/* Hidden section switcher helpers if rendered standalone */}
      <div className="sr-only">
        <button type="button" onClick={() => setSection('chat')}>Czat JYN_OS</button>
        <button type="button" onClick={() => setSection('star1_nexus')}>STAR_1 NEXUS</button>
        <button type="button" onClick={() => setSection('modules')}>Moduły JYN_OS</button>
        <button type="button" onClick={() => setSection('ui_kit')}>Biblioteka UI AI JYN_OS</button>
        <button type="button" onClick={() => setSection('services')}>Usługi JYN_OS</button>
        <button type="button" onClick={() => setSection('telemetry')}>Telemetria JYN_OS</button>
        <button type="button" onClick={() => setSection('shell')}>Powłoka JYN_OS</button>
      </div>
    </div>
  );
}
