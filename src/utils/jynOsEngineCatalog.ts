export type JynOsEngineId = 'ollama_local' | 'ollama_backup' | 'gemini_api' | 'openai_api';

export interface JynOsModelSpec {
  id: string;
  name: string;
  engine: JynOsEngineId;
  providerLabel: string;
  role: string;
  params: string;
  quant: string;
  contextWindow: string;
  capabilities: string[];
  uncensored?: boolean;
  vision?: boolean;
  installed: boolean;
  status: 'ONLINE' | 'READY' | 'STANDBY';
  endpoint: string;
}

export interface JynOsEngineProviderSpec {
  id: JynOsEngineId;
  name: string;
  shortLabel: string;
  badge: string;
  endpoint: string;
  protocol: string;
  defaultModel: string;
  fallbackEngine: JynOsEngineId;
  budgetUsd?: number;
  description: string;
  models: JynOsModelSpec[];
}

const BASE_OLLAMA_MODELS: Array<{
  id: string;
  role: string;
  params: string;
  quant: string;
  contextWindow: string;
  capabilities: string[];
  uncensored: boolean;
  vision: boolean;
}> = [
  {
    id: 'svl364-apex-uncensored:latest',
    role: 'Rdzeń Operacyjny SVL-364 Apex Uncensored (Primary AI Kernel)',
    params: '70B',
    quant: 'Q4_K_M',
    contextWindow: '128K',
    capabilities: ['Autonomous Control', 'MCP 65 Tools', '23 Modules', 'Zero-Filter', 'Code & Telemetry'],
    uncensored: true,
    vision: true,
  },
  {
    id: 'dolphin-mixtral:8x22b',
    role: 'Głębokie Wnioskowanie MoE Uncensored',
    params: '8x22B (141B)',
    quant: 'Q4_K_M',
    contextWindow: '64K',
    capabilities: ['MoE Architecture', 'Uncensored', 'Multi-Agent Swarm', 'System Strategy'],
    uncensored: true,
    vision: false,
  },
  {
    id: 'dolphin-llama3:70b',
    role: 'Ciężka Analityka i Inżynieria Systemowa Uncensored',
    params: '70B',
    quant: 'Q4_K_M',
    contextWindow: '64K',
    capabilities: ['Deep Reasoning', 'Uncensored', 'Security Audit', 'Kernel Ops'],
    uncensored: true,
    vision: false,
  },
  {
    id: 'wizard-vicuna-uncensored:30b',
    role: 'Synteza Naukowa i Badawcza Uncensored',
    params: '30B',
    quant: 'Q5_K_M',
    contextWindow: '32K',
    capabilities: ['Uncensored Research', 'Exo-Botany', 'Orbital Physics'],
    uncensored: true,
    vision: false,
  },
  {
    id: 'dolphin-mixtral:8x7b',
    role: 'Szybki Klaster MoE Uncensored',
    params: '8x7B (47B)',
    quant: 'Q4_K_M',
    contextWindow: '32K',
    capabilities: ['Fast MoE', 'Uncensored', 'Tool Routing'],
    uncensored: true,
    vision: false,
  },
  {
    id: 'dolphin-llama3:8b-v2.9-q2_K',
    role: 'Niskolatencyjny Agent Operacyjny Uncensored',
    params: '8B',
    quant: 'Q2_K',
    contextWindow: '32K',
    capabilities: ['Ultra-Low Latency', 'Uncensored', 'Tactical Commands'],
    uncensored: true,
    vision: false,
  },
  {
    id: 'llama3.2-vision:90b',
    role: 'Multimodalny Inspektor Wizyjny High-Res OCR/Vision',
    params: '90B',
    quant: 'Q4_K_M',
    contextWindow: '128K',
    capabilities: ['Vision Inspector', 'Multi-Image Batch', 'Document AI OCR', 'Telemetry HUD'],
    uncensored: false,
    vision: true,
  },
  {
    id: 'llama3.2-vision:11b',
    role: 'Szybki Skaner Wizyjny i Telemetria Obrazu',
    params: '11B',
    quant: 'Q4_K_M',
    contextWindow: '128K',
    capabilities: ['Fast Vision', 'OCR', 'Attachment Analysis'],
    uncensored: false,
    vision: true,
  },
  {
    id: 'deepseek-r1:7b',
    role: 'Silnik Rozumowania Łańcuchowego (Chain-of-Thought)',
    params: '7B',
    quant: 'Q4_K_M',
    contextWindow: '64K',
    capabilities: ['Chain-of-Thought', 'Math & Logic', 'Diagnostic Verification'],
    uncensored: false,
    vision: false,
  },
  {
    id: 'qwen2.5:7b',
    role: 'Wielojęzyczny Asystent Operacyjny PL/EN',
    params: '7B',
    quant: 'Q4_K_M',
    contextWindow: '128K',
    capabilities: ['Multilingual PL/EN', 'Structured JSON', 'Service Orchestration'],
    uncensored: false,
    vision: false,
  },
  {
    id: 'qwen2.5-coder:7b',
    role: 'Inżynieria Kodu, Kernel Python/TypeScript & Kubity 364',
    params: '7B',
    quant: 'Q4_K_M',
    contextWindow: '128K',
    capabilities: ['Code Synthesis', 'Refactoring', 'ChromaText & CUBE 364'],
    uncensored: false,
    vision: false,
  },
  {
    id: 'llama3:8b',
    role: 'Standardowy Węzeł Konwersacyjny i Automatyzacja',
    params: '8B',
    quant: 'Q4_0',
    contextWindow: '16K',
    capabilities: ['General Chat', 'Fast Execution', 'Watchdog Tasks'],
    uncensored: false,
    vision: false,
  },
  {
    id: 'mistral:7b',
    role: 'Lekki Silnik Pomocniczy i Routing Pakietów',
    params: '7B',
    quant: 'Q4_0',
    contextWindow: '32K',
    capabilities: ['Fast Routing', 'Log Summarization', 'Low Footprint'],
    uncensored: false,
    vision: false,
  },
];

export const OLLAMA_LOCAL_MODELS: JynOsModelSpec[] = BASE_OLLAMA_MODELS.map((m) => ({
  id: m.id,
  name: m.id,
  engine: 'ollama_local',
  providerLabel: 'Ollama Lokalna (:11434)',
  role: m.role,
  params: m.params,
  quant: m.quant,
  contextWindow: m.contextWindow,
  capabilities: m.capabilities,
  uncensored: m.uncensored,
  vision: m.vision,
  installed: true,
  status: 'ONLINE',
  endpoint: 'http://127.0.0.1:11434',
}));

export const OLLAMA_BACKUP_MODELS: JynOsModelSpec[] = BASE_OLLAMA_MODELS.map((m) => ({
  id: m.id,
  name: m.id,
  engine: 'ollama_backup',
  providerLabel: 'Ollama Zapas / SVL-364 (:11435)',
  role: `${m.role} [ZAPAS POKŁADOWY SVL-364]`,
  params: m.params,
  quant: m.quant,
  contextWindow: m.contextWindow,
  capabilities: [...m.capabilities, 'Failover Ready'],
  uncensored: m.uncensored,
  vision: m.vision,
  installed: true,
  status: 'ONLINE',
  endpoint: 'http://127.0.0.1:11435',
}));

export const GEMINI_API_MODELS: JynOsModelSpec[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen (Flash Multimodal)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Domyślny szybki silnik multimodalny Google AI Studio (Tekst, Kod, Wizja, Narzędzia)',
    params: 'Cloud Frontier',
    quant: 'FP16/BF16 TPUv5p',
    contextWindow: '1M',
    capabilities: ['Multimodal', 'Tool Calling', 'Interactive UI', 'Search Grounding', 'Fast Streaming'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-4-neon',
    name: 'Gemini 4 Neon (Pro Reasoning & Coding)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Zaawansowane rozumowanie, architektura oprogramowania, STEM i pełna orkiestracja 23 modułów',
    params: 'Cloud Frontier Pro',
    quant: 'BF16 TPUv5p',
    contextWindow: '2M',
    capabilities: ['Deep Thinking', 'Complex Coding', '23 Enterprise Modules', '65 MCP Tools', 'Vision'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-4-argon',
    name: 'Gemini 4 Argon (SVL-364 Tactical Core)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Dedykowany profil operacyjny dla telemetrii okrętowej EDEN_PRIME i mostu MCP',
    params: 'Cloud Tactical',
    quant: 'BF16 TPUv5p',
    contextWindow: '1M',
    capabilities: ['Ship Telemetry', 'Exo-Infrastructure', 'QKD-MCP Bridge', 'Maps 3D'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-4-carbon',
    name: 'Gemini 4 Carbon (Security & SIEM Analyst)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Analityka bezpieczeństwa Chronicle SIEM, BeyondCorp Zero-Trust, Cloud Armor i HSM FIPS 140-3',
    params: 'Cloud Security',
    quant: 'BF16 TPUv5p',
    contextWindow: '2M',
    capabilities: ['Chronicle SIEM', 'Zero-Trust IAP', 'Cloud Armor WAF', 'HSM KMS Audit'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash Lite (Ultra-Low Latency)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Ultraszybki model niskolatencyjny dla komend powłoki i telemetrii czasu rzeczywistego',
    params: 'Cloud Lite',
    quant: 'INT8/FP16',
    contextWindow: '1M',
    capabilities: ['Sub-100ms Latency', 'High Throughput', 'Shell Commands'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro (Vertex AI Enterprise)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Model klasy korporacyjnej Vertex AI Model Garden z głęboką analizą dokumentów i kodu',
    params: 'Vertex Pro',
    quant: 'BF16',
    contextWindow: '2M',
    capabilities: ['Vertex AI Garden', 'Long Context 2M', 'Code Audit', 'BigQuery SQL'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash (Multimodal & Grounding)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Uniwersalny model multimodalny do analizy wielu obrazów, plików i Google Search Grounding',
    params: 'Vertex Flash',
    quant: 'FP16',
    contextWindow: '1M',
    capabilities: ['Batch Vision', 'Search Grounding', 'Google Workspace Bridge'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-3.1-flash-lite-image',
    name: 'Gemini 3.1 Flash Image (Nano Banana)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Generowanie i edycja obrazów wysokiego realizmu oraz wizualizacji sektora kosmicznego',
    params: 'Diffusion/Autoregressive',
    quant: 'FP16',
    contextWindow: '32K',
    capabilities: ['Image Generation', 'Visual Editing', 'HUD Render'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-3.8-flash-lite-tts',
    name: 'Gemini 3.8 Flash TTS (Neural Speech)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Synteza mowy Neural2 / Studio Voice (Kore, Puck, Zephyr) dla komunikatów mostka SVL-364',
    params: 'Audio Neural',
    quant: 'FP16',
    contextWindow: '32K',
    capabilities: ['Text-to-Speech', '24kHz PCM Audio', 'Multi-Speaker'],
    uncensored: false,
    vision: false,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'gemini-embedding-2',
    name: 'Gemini Embedding 2 (Vector RAG 128D/768D)',
    engine: 'gemini_api',
    providerLabel: 'Google Gemini API',
    role: 'Silnik wektoryzacji semantycznej dla pamięci długotrwałej Vector RAG 128D',
    params: 'Embedding',
    quant: 'FP32',
    contextWindow: '8K',
    capabilities: ['Vector RAG 128D', 'Semantic Search', 'Document Indexing'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
  },
];

export const OPENAI_API_MODELS: JynOsModelSpec[] = [
  {
    id: 'gpt-4.1',
    name: 'GPT-4.1 (ChatGPT Business Flagship)',
    engine: 'openai_api',
    providerLabel: 'OpenAI API (Business / Codex / Work)',
    role: 'Flagowy model korporacyjny ChatGPT Business ($1,000 USD) — strategia, analityka i kod',
    params: 'Enterprise Frontier',
    quant: 'Cloud FP16',
    contextWindow: '1M',
    capabilities: ['ChatGPT Business', 'Enterprise Reasoning', 'Function Calling', 'Vision', 'All 23 Modules'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/chat/completions',
  },
  {
    id: 'o3-pro',
    name: 'OpenAI o3-pro (Deep Reasoning CoT)',
    engine: 'openai_api',
    providerLabel: 'OpenAI API (Business / Codex / Work)',
    role: 'Głębokie wnioskowanie łańcuchowe (Chain-of-Thought) dla fizyki orbitalnej, kryptografii i architektury',
    params: 'Reasoning Pro',
    quant: 'Cloud BF16',
    contextWindow: '200K',
    capabilities: ['Deep Reasoning CoT', 'QKD Cryptography', 'System Verification', 'STEM'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/responses',
  },
  {
    id: 'codex-1',
    name: 'OpenAI Codex-1 (Autonomous Software Engineer)',
    engine: 'openai_api',
    providerLabel: 'OpenAI API (Business / Codex / Work)',
    role: 'Autonomiczny silnik inżynierii oprogramowania OpenAI Codex — generowanie, testy i refaktoryzacja',
    params: 'Codex Agent',
    quant: 'Cloud FP16',
    contextWindow: '256K',
    capabilities: ['OpenAI Codex', 'Autonomous Coding', 'Unit Tests', 'Full-Stack Architecture'],
    uncensored: false,
    vision: false,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/responses',
  },
  {
    id: 'gpt-4.1-codex',
    name: 'GPT-4.1 Codex (Code & Kernel Specialist)',
    engine: 'openai_api',
    providerLabel: 'OpenAI API (Business / Codex / Work)',
    role: 'Specjalizowany wariant GPT-4.1 dla jądra JYN_OS, Python/TypeScript, MCP i Kodeka CUBE 364',
    params: 'Codex Frontier',
    quant: 'Cloud FP16',
    contextWindow: '1M',
    capabilities: ['Code Audit', 'MCP Tool Synthesis', 'ChromaText 24-bit', 'CUBE 364'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/chat/completions',
  },
  {
    id: 'chatgpt-work-enterprise',
    name: 'ChatGPT Work Enterprise (Workspace & Deep Research)',
    engine: 'openai_api',
    providerLabel: 'OpenAI API (Business / Codex / Work)',
    role: 'Zintegrowane środowisko ChatGPT Work — raporty wykonawcze, Canvas, Deep Research i automatyzacja',
    params: 'Work Suite',
    quant: 'Cloud FP16',
    contextWindow: '256K',
    capabilities: ['ChatGPT Work', 'Executive Reports', 'Workspace Automation', 'Multi-File Analysis'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/chat/completions',
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o (OpenAI Secondary REST API v1 · $1,000 USD)',
    engine: 'openai_api',
    providerLabel: 'OpenAI Secondary API v1',
    role: 'Drugi niezależny kanał OpenAI REST API v1 ($1,000 USD) — multimodalny failover wysokiej dostępności',
    params: 'Omni Multimodal',
    quant: 'Cloud FP16',
    contextWindow: '128K',
    capabilities: ['Secondary API v1', 'Omni Vision & Audio', 'High-Availability Failover'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/chat/completions',
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini (Fast REST API v1)',
    engine: 'openai_api',
    providerLabel: 'OpenAI Secondary API v1',
    role: 'Szybki model niskokosztowy dla routingu zapytań, klasyfikacji i telemetrii pomocniczej',
    params: 'Omni Mini',
    quant: 'Cloud INT8/FP16',
    contextWindow: '128K',
    capabilities: ['Low Latency', 'Batch Classification', 'JSON Schema'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/chat/completions',
  },
  {
    id: 'o4-mini-high',
    name: 'OpenAI o4-mini-high (Fast STEM & Coding CoT)',
    engine: 'openai_api',
    providerLabel: 'OpenAI API (Business / Codex / Work)',
    role: 'Szybkie rozumowanie techniczne i algorytmiczne o wysokiej precyzji',
    params: 'Reasoning Mini High',
    quant: 'Cloud FP16',
    contextWindow: '200K',
    capabilities: ['Fast CoT', 'Algorithmic Logic', 'Diagnostic Scripting'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/responses',
  },
  {
    id: 'dall-e-3',
    name: 'DALL-E 3 HD (OpenAI Image Engine)',
    engine: 'openai_api',
    providerLabel: 'OpenAI Secondary API v1',
    role: 'Generowanie obrazów i schematów koncepcyjnych przez OpenAI Images API',
    params: 'Image Diffusion',
    quant: 'Cloud FP16',
    contextWindow: '4K',
    capabilities: ['Image Generation', 'HD Blueprints'],
    uncensored: false,
    vision: true,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/images/generations',
  },
  {
    id: 'text-embedding-3-large',
    name: 'text-embedding-3-large (OpenAI Vector Index)',
    engine: 'openai_api',
    providerLabel: 'OpenAI Secondary API v1',
    role: 'Wektoryzacja 3072D / 128D kompatybilna z mostem hybrydowym Vector RAG',
    params: 'Embedding 3072D',
    quant: 'Cloud FP32',
    contextWindow: '8K',
    capabilities: ['Vector Embeddings', 'Hybrid RAG Sync'],
    uncensored: false,
    vision: false,
    installed: true,
    status: 'ONLINE',
    endpoint: 'https://api.openai.com/v1/embeddings',
  },
];

export const JYN_OS_ENGINE_PROVIDERS: Record<JynOsEngineId, JynOsEngineProviderSpec> = {
  ollama_local: {
    id: 'ollama_local',
    name: 'Ollama Lokalna (Primary Node :11434)',
    shortLabel: 'Ollama Lokalna',
    badge: 'LOCAL :11434',
    endpoint: 'http://127.0.0.1:11434',
    protocol: 'Ollama REST /api/chat & /api/tags',
    defaultModel: 'svl364-apex-uncensored:latest',
    fallbackEngine: 'ollama_backup',
    description: 'Lokalny silnik Ollama na porcie 11434 z pełnym katalogiem 13 modeli (w tym 6 Uncensored i 2 Vision) oraz automatycznym przełączaniem na Zapas (:11435).',
    models: OLLAMA_LOCAL_MODELS,
  },
  ollama_backup: {
    id: 'ollama_backup',
    name: 'Ollama Zapasowa / Pokładowa SVL-364 (:11435)',
    shortLabel: 'Ollama Zapas (:11435)',
    badge: 'ZAPAS :11435',
    endpoint: 'http://127.0.0.1:11435',
    protocol: 'SVL-364 Standalone Ollama Proxy /api/chat',
    defaultModel: 'svl364-apex-uncensored:latest',
    fallbackEngine: 'gemini_api',
    description: 'Zapasowy pokładowy silnik Ollama SVL-364 na porcie 11435 (100% Always-On, 13 modeli preinstalowanych, bezpośredni dostęp do telemetrii okrętu i 65 narzędzi MCP).',
    models: OLLAMA_BACKUP_MODELS,
  },
  gemini_api: {
    id: 'gemini_api',
    name: 'Google Gemini API (AI Studio & Vertex AI)',
    shortLabel: 'Gemini API',
    badge: 'GEMINI CLOUD',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
    protocol: '@google/genai SDK (Server-Side Proxy)',
    defaultModel: 'gemini-4-hydrogen',
    fallbackEngine: 'ollama_backup',
    budgetUsd: 21000.0,
    description: 'Oficjalny silnik Google Gemini API (@google/genai) z obsługą Gemini 4 Hydrogen/Neon/Argon/Carbon, Gemini 2.5 Pro/Flash, Nano Banana Image, TTS i Embedding 2.',
    models: GEMINI_API_MODELS,
  },
  openai_api: {
    id: 'openai_api',
    name: 'OpenAI API (ChatGPT Business / Codex / Work + API v1)',
    shortLabel: 'OpenAI API',
    badge: 'OPENAI $2K',
    endpoint: 'https://api.openai.com/v1',
    protocol: 'OpenAI REST API v1 & Responses API (CH-22 + CH-23)',
    defaultModel: 'gpt-4.1',
    fallbackEngine: 'gemini_api',
    budgetUsd: 2000.0,
    description: 'Podwójny most OpenAI ($2,000.00 USD: CH-22 ChatGPT Business/Codex/Work $1,000 + CH-23 Secondary REST API v1 $1,000) z modelami GPT-4.1, o3-pro, Codex-1 i GPT-4o.',
    models: OPENAI_API_MODELS,
  },
};

export function getAllEngineProviders(): JynOsEngineProviderSpec[] {
  return [
    JYN_OS_ENGINE_PROVIDERS.ollama_local,
    JYN_OS_ENGINE_PROVIDERS.ollama_backup,
    JYN_OS_ENGINE_PROVIDERS.gemini_api,
    JYN_OS_ENGINE_PROVIDERS.openai_api,
  ];
}

export function normalizeEngineId(raw?: string | null): JynOsEngineId {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'ollama_local' || val === 'local' || val === 'ollama' || val === '11434') {
    return 'ollama_local';
  }
  if (val === 'ollama_backup' || val === 'backup' || val === 'zapas' || val === 'ship' || val === '11435') {
    return 'ollama_backup';
  }
  if (val === 'gemini_api' || val === 'gemini' || val === 'google') {
    return 'gemini_api';
  }
  if (val === 'openai_api' || val === 'openai' || val === 'chatgpt' || val === 'codex') {
    return 'openai_api';
  }
  return 'ollama_local';
}

export function detectEngineForModel(modelId: string, preferredEngine?: JynOsEngineId): JynOsEngineId {
  const cleaned = (modelId || '').trim().toLowerCase();
  if (!cleaned) {
    return preferredEngine || 'ollama_local';
  }
  if (GEMINI_API_MODELS.some((m) => m.id.toLowerCase() === cleaned) || cleaned.startsWith('gemini-')) {
    return 'gemini_api';
  }
  if (
    OPENAI_API_MODELS.some((m) => m.id.toLowerCase() === cleaned) ||
    cleaned.startsWith('gpt-') ||
    cleaned.startsWith('o3') ||
    cleaned.startsWith('o4') ||
    cleaned.startsWith('codex') ||
    cleaned.startsWith('chatgpt-') ||
    cleaned.startsWith('dall-e') ||
    cleaned.startsWith('text-embedding-')
  ) {
    return 'openai_api';
  }
  if (preferredEngine === 'ollama_backup') {
    return 'ollama_backup';
  }
  return 'ollama_local';
}

export function resolveModelForEngine(engine: JynOsEngineId, requestedModel?: string | null): string {
  const provider = JYN_OS_ENGINE_PROVIDERS[engine] || JYN_OS_ENGINE_PROVIDERS.ollama_local;
  const cleaned = (requestedModel || '').trim();
  if (!cleaned) {
    return provider.defaultModel;
  }
  const exact = provider.models.find((m) => m.id.toLowerCase() === cleaned.toLowerCase());
  if (exact) {
    return exact.id;
  }
  // If user selected an engine explicitly, ensure the active model belongs to that engine
  const detectedEngine = detectEngineForModel(cleaned, engine);
  if (detectedEngine !== engine) {
    return provider.defaultModel;
  }
  return cleaned;
}

export function getEngineSummaryCounts() {
  return {
    totalEngines: 4,
    ollamaLocalModels: OLLAMA_LOCAL_MODELS.length,
    ollamaBackupModels: OLLAMA_BACKUP_MODELS.length,
    geminiModels: GEMINI_API_MODELS.length,
    openaiModels: OPENAI_API_MODELS.length,
    totalModels:
      OLLAMA_LOCAL_MODELS.length +
      OLLAMA_BACKUP_MODELS.length +
      GEMINI_API_MODELS.length +
      OPENAI_API_MODELS.length,
  };
}

export type JynOsInterlocutorId = 'jyn' | 'chatgpt' | 'codex' | 'chatgpt_work';

export interface JynOsInterlocutorSpec {
  id: JynOsInterlocutorId;
  name: string;
  shortLabel: string;
  shortName: string;
  title: string;
  roleTitle: string;
  senderLabel: string;
  badge: string;
  avatarUrl: string;
  defaultEngine: JynOsEngineId;
  defaultModel: string;
  serviceId: string;
  operation: string;
  channelId: string;
  description: string;
  accentColor: 'cyan' | 'emerald' | 'amber' | 'fuchsia';
}

export interface JynOsGeneratedMediaItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  serviceId: string;
  serviceName: string;
  providerLabel: string;
  model: string;
  aspectRatio?: string;
  resolution: string;
  timestamp: string;
}

export const JYN_OS_INTERLOCUTORS: Record<JynOsInterlocutorId, JynOsInterlocutorSpec> = {
  jyn: {
    id: 'jyn',
    name: 'Jyn Mitek (Jyn_System_SI_1_01)',
    shortLabel: 'Jyn Mitek',
    shortName: 'Jyn Mitek',
    title: 'Rdzeń Operacyjny SI SVL-364 Ebon Apex · Aetheria Off-World v4.2',
    roleTitle: 'Rdzeń Operacyjny SI SVL-364 Ebon Apex · Aetheria Off-World v4.2',
    senderLabel: 'Jyn Mitek (Jyn_System_SI_1_01)',
    badge: 'JYN CORE SI',
    avatarUrl: '/assets/avatar_jyn_core.jpg',
    defaultEngine: 'ollama_local',
    defaultModel: 'svl364-apex-uncensored:latest',
    serviceId: 'gemini_ai_studio',
    operation: 'run_pro',
    channelId: 'CH-01:GEMINI_AI_STUDIO',
    description:
      'Główna inteligencja pokładowa SVL-364 Ebon Apex z bezpośrednim dostępem do wszystkich 23 modułów Enterprise ($23,000 USD), 65 narzędzi MCP, telemetrii i przesyłania obrazów.',
    accentColor: 'cyan',
  },
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT Business (GPT-4.1 / o3-pro)',
    shortLabel: 'ChatGPT',
    shortName: 'ChatGPT Business',
    title: 'OpenAI ChatGPT Business Flagship · Strategia, Analityka & Wizja ($1,000 USD)',
    roleTitle: 'OpenAI ChatGPT Business Flagship · Strategia, Analityka & Wizja ($1,000 USD)',
    senderLabel: 'ChatGPT Business (OpenAI GPT-4.1 / o3-pro)',
    badge: 'CHATGPT BUSINESS',
    avatarUrl: '/assets/avatar_operator.jpg',
    defaultEngine: 'openai_api',
    defaultModel: 'gpt-4.1',
    serviceId: 'openai_chatgpt_business_suite',
    operation: 'run_chatgpt_business',
    channelId: 'CH-22:OPENAI_CHATGPT_BUSINESS_SUITE',
    description:
      'Rozmówca korporacyjny OpenAI ChatGPT Business (GPT-4.1, o3-pro, GPT-4o, DALL-E 3) zintegrowany z mostem JYN_OS, analizą obrazów i generowaniem wizualizacji.',
    accentColor: 'emerald',
  },
  codex: {
    id: 'codex',
    name: 'OpenAI Codex (codex-1 / gpt-4.1-codex)',
    shortLabel: 'Codex',
    shortName: 'OpenAI Codex',
    title: 'Autonomiczny Inżynier Oprogramowania, Architektury & Kodeka CUBE 364 ($1,000 USD)',
    roleTitle: 'Autonomiczny Inżynier Oprogramowania, Architektury & Kodeka CUBE 364 ($1,000 USD)',
    senderLabel: 'OpenAI Codex (codex-1 / gpt-4.1-codex)',
    badge: 'OPENAI CODEX',
    avatarUrl: '/assets/avatar_jyn_core.jpg',
    defaultEngine: 'openai_api',
    defaultModel: 'codex-1',
    serviceId: 'openai_chatgpt_business_suite',
    operation: 'run_openai_codex',
    channelId: 'CH-22:OPENAI_CHATGPT_BUSINESS_SUITE',
    description:
      'Specjalizowany rozmówca inżynieryjny OpenAI Codex (codex-1, gpt-4.1-codex) do pisania kodu, refaktoryzacji, audytu bezpieczeństwa, ChromaText 24-bit i schematów technicznych.',
    accentColor: 'amber',
  },
  chatgpt_work: {
    id: 'chatgpt_work',
    name: 'ChatGPT Work Enterprise (Workspace & Deep Research)',
    shortLabel: 'ChatGPT Work',
    shortName: 'ChatGPT Work',
    title: 'Zintegrowane Środowisko ChatGPT Work · Raporty Wykonawcze & Canvas ($1,000 USD)',
    roleTitle: 'Zintegrowane Środowisko ChatGPT Work · Raporty Wykonawcze & Canvas ($1,000 USD)',
    senderLabel: 'ChatGPT Work Enterprise (CH-22 Workspace)',
    badge: 'CHATGPT WORK',
    avatarUrl: '/assets/avatar_operator.jpg',
    defaultEngine: 'openai_api',
    defaultModel: 'chatgpt-work-enterprise',
    serviceId: 'openai_chatgpt_business_suite',
    operation: 'run_chatgpt_work',
    channelId: 'CH-22:OPENAI_CHATGPT_BUSINESS_SUITE',
    description:
      'Rozmówca wykonawczy ChatGPT Work Enterprise do tworzenia raportów dla Sojuszu, analizy wieloplikowej, tabel operacyjnych i prezentacji wizualnych.',
    accentColor: 'fuchsia',
  },
};

export function getAllInterlocutors(): JynOsInterlocutorSpec[] {
  return [
    JYN_OS_INTERLOCUTORS.jyn,
    JYN_OS_INTERLOCUTORS.chatgpt,
    JYN_OS_INTERLOCUTORS.codex,
    JYN_OS_INTERLOCUTORS.chatgpt_work,
  ];
}

export function normalizeInterlocutorId(
  raw?: string | null,
  fallback: JynOsInterlocutorId = 'jyn',
): JynOsInterlocutorId {
  const val = (raw || '').trim().toLowerCase();
  if (!val) {
    return fallback;
  }
  if (val === 'jyn' || val === 'jyn_mitek' || val === 'jyn-mitek') {
    return 'jyn';
  }
  if (val === 'chatgpt' || val === 'gpt' || val === 'gpt-4.1' || val === 'o3-pro' || val === 'business') {
    return 'chatgpt';
  }
  if (val === 'codex' || val === 'codex-1' || val === 'gpt-4.1-codex') {
    return 'codex';
  }
  if (val === 'chatgpt_work' || val === 'work' || val === 'chatgpt-work' || val === 'chatgpt-work-enterprise') {
    return 'chatgpt_work';
  }
  return fallback;
}

export const JYN_OS_AI_IMAGE_GALLERY: Array<{
  keywords: string[];
  title: string;
  caption: string;
  imageUrl: string;
  serviceId: string;
  providerLabel: string;
  model: string;
  aspectRatio: string;
  resolution: string;
}> = [
  {
    keywords: ['eden_prime', 'eden prime', 'krążownik', 'krazownik', 'dreadnought', 'statek', 'svl-364', 'mostek', 'bridge', 'hud'],
    title: 'Wizualizacja Taktyczna Mostka SVL-364 Ebon Apex & Krążownika EDEN_PRIME (2,4 km)',
    caption: 'Obraz przesłany przez AI z modułu Cloud Vision & Gemini 3.1 Flash Image (Nano Banana) — telemetria mostka dowodzenia i osi grzbietowej Blackout-Pulse EMP.',
    imageUrl: '/assets/aistudio/Screenshot_20261117_170803_Brave_805ba199.jpg',
    serviceId: 'gemini_ai_studio',
    providerLabel: 'Google Gemini Image + Cloud Vision API ($1,000 USD)',
    model: 'gemini-3.1-flash-lite-image',
    aspectRatio: '16:9',
    resolution: '1920×1080 HD',
  },
  {
    keywords: ['układ', 'uklad', 'słoneczn', 'sloneczn', 'solar', 'orbita', 'sektor', 'mapa', 'maps', 'earth', 'mars', 'jowisz'],
    title: 'Mapa Telemetryczna 3D Sektora Układu Słonecznego (SVL-364 · 3145 MW)',
    caption: 'Obraz wygenerowany i przesłany przez usługę Maps & Earth 3D Telemetry + ChromaText Ring-0 (Ziemia 1.00 AU ↔ Jowisz/Europa 5.20 AU).',
    imageUrl: '/assets/aistudio/Screenshot_20261119_145752_Brave_5bf3be5b.jpg',
    serviceId: 'maps_earth_telemetry',
    providerLabel: 'Google Maps 3D Telemetry + DALL-E 3 HD ($1,000 USD)',
    model: 'dall-e-3',
    aspectRatio: '16:9',
    resolution: '1920×1080 HD',
  },
  {
    keywords: ['kod', 'code', 'codex', 'architektur', 'schemat', 'ring-0', 'ring0', 'głocki', 'glocki', 'cube 364', 'chroma'],
    title: 'Schemat Architektury Ring-0 & Kodeka W. Głockiego (CUBE 364 · 24-bit TrueColor)',
    caption: 'Obraz techniczny przesłany przez OpenAI Codex & ChromaText Pro 24-bit — macierz transkodowania NKB / Gray / BCD 8421 / Excess-3.',
    imageUrl: '/assets/aistudio/Screenshot_20261119_185033_Brave_3d2f8e8e.jpg',
    serviceId: 'chroma_rich_typography_suite',
    providerLabel: 'OpenAI Codex + ChromaText 24-bit Graphics ($1,000 USD)',
    model: 'gpt-4.1-codex',
    aspectRatio: '16:9',
    resolution: '1920×1080 HD',
  },
  {
    keywords: ['lucy', 'fallout', 'vault', 'awatar', 'avatar', 'portret', 'operator'],
    title: 'Portret Holograficzny: Lucy MacLean (Vault 33) & Jyn Mitek Neural Core',
    caption: 'Obraz przesłany przez moduł Interactive AI UI Kit & Avatar Hub — aktywne łącze Pip-Boy 3000 Mk V.',
    imageUrl: '/assets/avatar_lucy_fallout.png',
    serviceId: 'interactive_ai_ui_kit',
    providerLabel: 'Aetheria Avatar Visual Engine ($1,000 USD)',
    model: 'gemini-3.1-flash-lite-image',
    aspectRatio: '1:1',
    resolution: '1024×1024 HD',
  },
  {
    keywords: ['star_1', 'star1', 'nexus', 'sojusz', 'ucl', 'neural-sync', 'copilot', 'dalle', 'dall-e', 'dallem', 'gitchub'],
    title: 'Centrum Dowodzenia STAR_1 NEXUS · Unified Command Layer & DALL-E 3 HD',
    caption: 'Wizualizacja platformy sojuszniczej STAR_1 NEXUS (JEDI Omni-OS v12 · Nexus-Edit Copilot+ · QKD-MCP 0x88F2-ALPHA-ROOT · 3145 MW).',
    imageUrl: '/assets/aistudio/Screenshot_20261120_153618_Brave_eb9aaedb.jpg',
    serviceId: 'openai_chatgpt_business_suite',
    providerLabel: 'OpenAI DALL-E 3 HD + Cloud Vision API ($1,000 USD)',
    model: 'dall-e-3',
    aspectRatio: '16:9',
    resolution: '1792×1024 HD',
  },
  {
    keywords: ['jyn', 'rdzeń', 'rdzen', 'si', 'ai', 'neural'],
    title: 'Matryca Rdzenia Jyn Mitek (Jyn_System_SI_1_01 · Holographic Core)',
    caption: 'Wizualizacja rdzenia neuronowego Jyn Mitek przesłana przez Vertex AI Model Garden & Cloud Vision.',
    imageUrl: '/assets/avatar_jyn_core.jpg',
    serviceId: 'vertex_ai_garden',
    providerLabel: 'Vertex AI Vision & Imagen 3 ($1,000 USD)',
    model: 'gemini-3.1-flash-lite-image',
    aspectRatio: '1:1',
    resolution: '1024×1024 HD',
  },
];

export function buildAiGeneratedMediaForContext(params: {
  userText: string;
  replyText: string;
  interlocutor: JynOsInterlocutorId;
  forceIncludeImage?: boolean;
}): JynOsGeneratedMediaItem[] {
  const combined = `${params.userText || ''}\n${params.replyText || ''}`.toLowerCase();
  const wantsImage =
    Boolean(params.forceIncludeImage) ||
    /\b(obraz\w*|grafik\w*|zdjęci\w*|zdjeci\w*|wizualizacj\w*|wygeneruj\s+obraz|prześlij\s+obraz|przeslij\s+obraz|pokaż\s+obraz|pokaz\s+obraz|podeślij\s+zdjęci\w*|podeslij\s+zdjeci\w*|wyrender\w*|render\w*|narysuj\w*|dall-?e\w*|dallem|nano\s+banana|vision|kamera|foto|schemat\s+wizualny|screen)\b/i.test(
      combined,
    ) ||
    combined.includes('analyze_camera') ||
    combined.includes('render_chart') ||
    combined.includes('btn_vision');

  if (!wantsImage) {
    return [];
  }

  const matched = JYN_OS_AI_IMAGE_GALLERY.filter((item) =>
    item.keywords.some((kw) => combined.includes(kw)),
  );
  const picked = matched.length > 0 ? matched.slice(0, 2) : [JYN_OS_AI_IMAGE_GALLERY[0], JYN_OS_AI_IMAGE_GALLERY[1]];

  const explicitDalle = /dall-?e|dallem|wyrender/i.test(combined);

  return picked.map((item, idx) => {
    const label = explicitDalle
      ? 'OpenAI DALL-E 3 HD + Cloud Vision API ($1,000 USD)'
      : params.interlocutor === 'chatgpt'
      ? 'ChatGPT Business + DALL-E 3 HD ($1,000 USD)'
      : params.interlocutor === 'codex'
      ? 'OpenAI Codex Visual Blueprint + ChromaText 24-bit ($1,000 USD)'
      : params.interlocutor === 'chatgpt_work'
      ? 'ChatGPT Work Enterprise + Cloud Vision API ($1,000 USD)'
      : item.providerLabel;
    return {
      id: `ai-media-${Date.now()}-${idx}`,
      title: item.title,
      caption: item.caption,
      imageUrl: item.imageUrl,
      serviceId:
        explicitDalle ||
        params.interlocutor === 'chatgpt' ||
        params.interlocutor === 'codex' ||
        params.interlocutor === 'chatgpt_work'
          ? 'openai_chatgpt_business_suite'
          : item.serviceId,
      serviceName: label,
      providerLabel: label,
      model: explicitDalle
        ? 'dall-e-3'
        : params.interlocutor === 'chatgpt' || params.interlocutor === 'chatgpt_work'
        ? 'dall-e-3'
        : params.interlocutor === 'codex'
        ? 'gpt-4.1-codex'
        : item.model,
      aspectRatio: item.aspectRatio,
      resolution: item.resolution,
      timestamp: new Date().toISOString(),
    };
  });
}

