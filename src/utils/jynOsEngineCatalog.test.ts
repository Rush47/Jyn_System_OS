import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllEngineProviders,
  normalizeEngineId,
  detectEngineForModel,
  resolveModelForEngine,
  getEngineSummaryCounts,
  getAllInterlocutors,
  normalizeInterlocutorId,
  buildAiGeneratedMediaForContext,
  OLLAMA_LOCAL_MODELS,
  OLLAMA_BACKUP_MODELS,
  GEMINI_API_MODELS,
  OPENAI_API_MODELS,
} from './jynOsEngineCatalog.ts';

test('jynOsEngineCatalog defines all 4 AI engines and complete model lists', () => {
  const providers = getAllEngineProviders();
  assert.equal(providers.length, 4);
  assert.deepEqual(
    providers.map((p) => p.id),
    ['ollama_local', 'ollama_backup', 'gemini_api', 'openai_api']
  );

  assert.equal(OLLAMA_LOCAL_MODELS.length, 13);
  assert.equal(OLLAMA_BACKUP_MODELS.length, 13);
  assert.equal(GEMINI_API_MODELS.length, 10);
  assert.equal(OPENAI_API_MODELS.length, 10);

  const counts = getEngineSummaryCounts();
  assert.equal(counts.totalEngines, 4);
  assert.equal(counts.totalModels, 46);
});

test('normalizeEngineId maps aliases accurately', () => {
  assert.equal(normalizeEngineId('local'), 'ollama_local');
  assert.equal(normalizeEngineId('ollama_local'), 'ollama_local');
  assert.equal(normalizeEngineId('zapas'), 'ollama_backup');
  assert.equal(normalizeEngineId('ship'), 'ollama_backup');
  assert.equal(normalizeEngineId('ollama_backup'), 'ollama_backup');
  assert.equal(normalizeEngineId('gemini'), 'gemini_api');
  assert.equal(normalizeEngineId('gemini_api'), 'gemini_api');
  assert.equal(normalizeEngineId('openai'), 'openai_api');
  assert.equal(normalizeEngineId('codex'), 'openai_api');
});

test('detectEngineForModel and resolveModelForEngine handle cross-engine switching cleanly', () => {
  assert.equal(detectEngineForModel('gemini-4-neon'), 'gemini_api');
  assert.equal(detectEngineForModel('gpt-4.1'), 'openai_api');
  assert.equal(detectEngineForModel('codex-1'), 'openai_api');
  assert.equal(detectEngineForModel('svl364-apex-uncensored:latest', 'ollama_local'), 'ollama_local');
  assert.equal(detectEngineForModel('svl364-apex-uncensored:latest', 'ollama_backup'), 'ollama_backup');

  assert.equal(resolveModelForEngine('gemini_api', 'svl364-apex-uncensored:latest'), 'gemini-4-hydrogen');
  assert.equal(resolveModelForEngine('openai_api', 'o3-pro'), 'o3-pro');
  assert.equal(resolveModelForEngine('openai_api', 'dolphin-mixtral:8x22b'), 'gpt-4.1');
});

test('Interlocutors (Jyn, ChatGPT, Codex, ChatGPT Work) and AI image sending pipeline work', () => {
  const interlocutors = getAllInterlocutors();
  assert.equal(interlocutors.length, 4);
  assert.deepEqual(
    interlocutors.map((i) => i.id),
    ['jyn', 'chatgpt', 'codex', 'chatgpt_work']
  );

  assert.equal(normalizeInterlocutorId('jyn'), 'jyn');
  assert.equal(normalizeInterlocutorId('chatgpt'), 'chatgpt');
  assert.equal(normalizeInterlocutorId('codex'), 'codex');
  assert.equal(normalizeInterlocutorId('work'), 'chatgpt_work');

  const media = buildAiGeneratedMediaForContext({
    userText: 'Wygeneruj i prześlij obraz krążownika EDEN_PRIME',
    replyText: 'Przesyłam wizualizację taktyczną.',
    interlocutor: 'chatgpt',
  });
  assert.ok(media.length >= 1);
  assert.ok(media[0].imageUrl.startsWith('/assets/'));
  assert.equal(media[0].model, 'dall-e-3');

  const dalleMedia = buildAiGeneratedMediaForContext({
    userText: 'Wyrenderuj coś dallem 3 dla STAR_1 NEXUS',
    replyText: 'Generuję wizualizację STAR_1 NEXUS.',
    interlocutor: 'jyn',
  });
  assert.ok(dalleMedia.length >= 1);
  assert.equal(dalleMedia[0].model, 'dall-e-3');
  assert.ok(dalleMedia[0].title.includes('STAR_1 NEXUS'));
});
