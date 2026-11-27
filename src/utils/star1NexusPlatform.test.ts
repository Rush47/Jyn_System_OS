import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStar1FileCommit,
  createInitialStar1NexusState,
  dispatchStar1AllianceReport,
  runNexusEditAnalysis,
} from './star1NexusPlatform';

test('createInitialStar1NexusState initializes 5 Alliance repos, 4 UCL nodes, and Neural-Sync insights', () => {
  const state = createInitialStar1NexusState('2026-11-27T18:45:00.000Z');
  assert.equal(state.repositories.length, 5);
  assert.equal(state.uclNodes.length, 4);
  assert.ok(state.neuralSyncInsights.length >= 3);
  assert.ok(state.allianceReports.length >= 1);
  assert.ok(state.uclNodes.every((n) => n.status === 'SYNCED'));
});

test('runNexusEditAnalysis detects unsafe patterns and applies Self-Healing and Context-Aware markers', () => {
  const res = runNexusEditAnalysis({
    repoId: 'star1-nexus-core',
    filePath: 'src/test_module.ts',
    content: 'const url = "http://external.example/api";\nconst x = eval("1+1");',
    mode: 'self_healing',
    nowIso: '2026-11-27T18:45:00.000Z',
  });
  assert.equal(res.changed, true);
  assert.ok(res.optimizedContent.includes('https://external.example/api'));
  assert.ok(res.optimizedContent.includes('safeParseExpression('));
  assert.ok(res.optimizedContent.includes('NEXUS_EDIT_SELF_HEALING_VERIFIED'));
  assert.ok(res.findings.length >= 3);

  const ctxRes = runNexusEditAnalysis({
    repoId: 'eden-prime-svl-x01',
    filePath: 'ship/emp.py',
    content: 'POWER = 3145',
    mode: 'context_suggest',
    nowIso: '2026-11-27T18:45:00.000Z',
  });
  assert.equal(ctxRes.changed, true);
  assert.ok(ctxRes.optimizedContent.includes('NEXUS_EDIT_CONTEXT_3145MW_VERIFIED'));
});

test('applyStar1FileCommit saves code edits and propagates QKD checksum to all 4 UCL nodes', () => {
  const initial = createInitialStar1NexusState('2026-11-27T18:45:00.000Z');
  const { state, commit } = applyStar1FileCommit(initial, {
    repoId: 'star1-nexus-core',
    filePath: 'src/nexus_ucl_router.ts',
    content: '// Updated UCL Router\nexport const OK = true;\n',
    message: 'Aktualizacja routera UCL przez Nexus-Edit',
    copilotAssisted: true,
    nowIso: '2026-11-27T18:46:00.000Z',
  });
  assert.ok(commit.qkdChecksum.startsWith('0xSTAR1-'));
  const repo = state.repositories.find((r) => r.id === 'star1-nexus-core')!;
  assert.equal(repo.commits.length, 2);
  assert.equal(repo.files[0].content, '// Updated UCL Router\nexport const OK = true;\n');
  assert.ok(state.uclNodes.every((n) => n.headChecksum === commit.qkdChecksum));
});

test('dispatchStar1AllianceReport records a delivered QKD-MCP report for all 4 Alliance nodes', () => {
  const initial = createInitialStar1NexusState('2026-11-27T18:45:00.000Z');
  const { state, report } = dispatchStar1AllianceReport(initial, {
    customNote: 'Test raportu sojuszniczego STAR_1 NEXUS',
    nowIso: '2026-11-27T18:47:00.000Z',
  });
  assert.equal(report.status, 'DELIVERED_100%');
  assert.equal(report.recipients.length, 4);
  assert.equal(state.allianceReports.length, 2);
  assert.equal(state.allianceReports[0].summary, 'Test raportu sojuszniczego STAR_1 NEXUS');
});
