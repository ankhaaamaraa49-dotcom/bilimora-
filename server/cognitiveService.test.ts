import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  normalizeUserKey,
  recalculateIndependenceRatio,
  getOrCreateProfile,
  updatePersonalProfile,
  deleteUserProfile,
  recordLearningEvent,
  upsertKnowledgeDecayItem,
  reviewKnowledgeDecayTopic,
  type HumanFirstMetrics,
} from './cognitiveService.ts';
import { KNOWLEDGE_GRAPH_NODES } from '../src/data/knowledgeGraphData.ts';
import {
  AGENT_DIVISIONS,
  BILIMORA_AGENTS,
  resolveAgentConfiguration,
} from '../src/data/agentsCatalog.ts';
import { ARCHI_IDENTITY_BLOCK } from './geminiService.ts';

const TEST_USER = '__bilimora_unit_test_user__';

describe('Bilimora Cognitive Engine Service', () => {
  let prevDataDir: string | undefined;
  let tempDataDir: string;

  before(() => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-cog-test-'));
    process.env.BILIMORA_DATA_DIR = tempDataDir;
  });

  after(() => {
    if (prevDataDir === undefined) {
      delete process.env.BILIMORA_DATA_DIR;
    } else {
      process.env.BILIMORA_DATA_DIR = prevDataDir;
    }
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  });

  it('normalizes user keys deterministically with default fallback', () => {
    assert.equal(normalizeUserKey('  Student@Example.COM  '), 'student@example.com');
    assert.equal(normalizeUserKey(''), 'default_learner');
    assert.equal(normalizeUserKey(undefined), 'default_learner');
  });

  it('creates a profile with all 10 cognitive skills and 7 Error DNA categories', () => {
    const profile = getOrCreateProfile(TEST_USER);
    assert.equal(Object.keys(profile.skills).length, 10);
    assert.equal(Object.keys(profile.errorDna).length, 7);
    assert.equal(profile.humanFirst.independenceRatio, 100);
    assert.equal(profile.skills.logical_reasoning.level, 0);
  });

  it('seeds owner personal profile preferences and exact 16-row qualitative assessment without fabricating 100/100 skill scores', () => {
    const regular = getOrCreateProfile(TEST_USER);
    assert.equal(regular.qualitativeAssessment, undefined);

    const owner = getOrCreateProfile('ankhaaamaraa49@gmail.com');
    assert.equal(owner.personalProfile.currentLevel, 'olympiad');
    assert.equal(owner.personalProfile.preferredMethod, 'formal_proof');
    assert.equal(owner.personalProfile.learningPace, 'intensive');
    assert.ok((owner.personalProfile.interests || []).length >= 5);
    assert.ok(owner.personalProfile.goals.includes('BILIMORA'));

    assert.ok(Array.isArray(owner.qualitativeAssessment));
    assert.equal(owner.qualitativeAssessment?.length, 16);
    assert.equal(owner.qualitativeAssessment?.[0].thinkingType, 'Абстрактное');
    assert.equal(owner.qualitativeAssessment?.[0].assessment, 'Выражено');
    assert.equal(owner.qualitativeAssessment?.[13].thinkingType, 'Вербально-логическое');
    assert.equal(owner.qualitativeAssessment?.[13].assessment, 'Относительно слабее остальных');
    assert.equal(owner.qualitativeAssessment?.[13].focusTag, 'priority_drill');
    assert.equal(owner.qualitativeAssessment?.[15].thinkingType, 'Память и рабочая память');
    assert.equal(
      owner.qualitativeAssessment?.[15].assessment,
      'Рабочая память — субъективно 7/10; общая память ухудшилась'
    );
    assert.equal(owner.qualitativeAssessment?.[15].focusTag, 'priority_drill');

    // Every skill score remains honestly computed from real tasks (0 when untouched)
    for (const entry of Object.values(owner.skills)) {
      assert.equal(entry.level, 0);
      assert.equal(entry.tasksCompleted, 0);
    }
  });

  it('computes independence ratio reflecting autonomous solving vs direct answer dependency', () => {
    const autonomousMetrics: HumanFirstMetrics = {
      selfSolvedCount: 8,
      assistedSolvedCount: 2,
      directAnswerRequests: 0,
      hintsUsedTotal: 2,
      reverseLearningSessions: 2,
      errorsFoundCount: 3,
      transferTasksSolved: 2,
      transferTasksAttempted: 2,
      argumentationScore: 85,
      explanationScore: 80,
      independenceRatio: 0,
    };

    const dependentMetrics: HumanFirstMetrics = {
      ...autonomousMetrics,
      selfSolvedCount: 1,
      directAnswerRequests: 9,
      hintsUsedTotal: 12,
      reverseLearningSessions: 0,
    };

    const highRatio = recalculateIndependenceRatio(autonomousMetrics);
    const lowRatio = recalculateIndependenceRatio(dependentMetrics);

    assert.ok(highRatio >= 85, `Expected high autonomy ratio >= 85, got ${highRatio}`);
    assert.ok(lowRatio <= 30, `Expected dependent ratio <= 30, got ${lowRatio}`);
  });

  it('records self_attempt, reverse_learning, and transfer_attempt updates to skills and decay queue', () => {
    deleteUserProfile(TEST_USER);

    const afterSelf = recordLearningEvent({
      userId: TEST_USER,
      eventType: 'self_attempt',
      subject: 'Физика',
      topic: 'Закон сохранения импульса',
      hasStudentAttempt: true,
    });
    assert.equal(afterSelf.humanFirst.selfSolvedCount, 1);
    assert.ok(afterSelf.skills.problem_solving.level > 0);
    assert.ok(afterSelf.skills.analytical_thinking.level > 0);
    assert.equal(afterSelf.knowledgeDecay.length, 1);

    const afterReverse = recordLearningEvent({
      userId: TEST_USER,
      eventType: 'reverse_learning',
      rubricScore: 88,
    });
    assert.equal(afterReverse.humanFirst.reverseLearningSessions, 1);
    assert.equal(afterReverse.humanFirst.explanationScore, 88);
    assert.ok(afterReverse.skills.metacognition.level >= 7);

    const afterTransfer = recordLearningEvent({
      userId: TEST_USER,
      eventType: 'transfer_attempt',
      transferSolved: true,
    });
    assert.equal(afterTransfer.humanFirst.transferTasksAttempted, 1);
    assert.equal(afterTransfer.humanFirst.transferTasksSolved, 1);
    assert.ok(afterTransfer.skills.abstract_thinking.level >= 8);
  });

  it('schedules and updates SM-2 Knowledge Decay intervals accurately', () => {
    const profile = deleteUserProfile(TEST_USER);
    const created = upsertKnowledgeDecayItem(profile, 'Математика', 'Неравенство Коши', 82);
    assert.equal(created.intervalDays, 3);
    assert.equal(created.repetitions, 1);

    const reviewed = reviewKnowledgeDecayTopic(TEST_USER, 'Неравенство Коши', 'Математика', 90);
    const item = reviewed.knowledgeDecay.find((k) => k.topic === 'Неравенство Коши');
    assert.ok(item, 'Expected Knowledge Decay topic to be tracked');
    assert.ok((item?.masteryScore || 0) >= 85);
    assert.ok((item?.intervalDays || 0) >= 1);
  });

  it('updates personal profile preferences and resets cleanly on deleteUserProfile', () => {
    const updated = updatePersonalProfile(TEST_USER, {
      ageCategory: 'university',
      currentLevel: 'olympiad',
      preferredMethod: 'formal_proof',
      goals: 'Подготовка к олимпиаде по теоретической физике',
    });
    assert.equal(updated.personalProfile.ageCategory, 'university');
    assert.equal(updated.personalProfile.currentLevel, 'olympiad');
    assert.equal(updated.personalProfile.preferredMethod, 'formal_proof');

    const wiped = deleteUserProfile(TEST_USER);
    assert.equal(wiped.humanFirst.selfSolvedCount, 0);
    assert.equal(wiped.knowledgeDecay.length, 0);
    assert.equal(wiped.personalProfile.ageCategory, 'school_senior');
  });

  it('maintains referential integrity across all Knowledge Graph prerequisites and unlocks', () => {
    const idSet = new Set(KNOWLEDGE_GRAPH_NODES.map((n) => n.id));
    assert.ok(KNOWLEDGE_GRAPH_NODES.length >= 14, 'Expected comprehensive Knowledge Graph');
    for (const node of KNOWLEDGE_GRAPH_NODES) {
      for (const pre of node.prerequisites) {
        assert.ok(idSet.has(pre), `Missing prerequisite node "${pre}" referenced by "${node.id}"`);
        assert.notEqual(pre, node.id, `Self-dependency detected on "${node.id}"`);
      }
      for (const unl of node.unlocks) {
        assert.ok(idSet.has(unl), `Missing unlock node "${unl}" referenced by "${node.id}"`);
        assert.notEqual(unl, node.id, `Self-unlock detected on "${node.id}"`);
      }
    }
  });

  it('defines canonical Archi identity with exclusive creator Amarjargal', () => {
    assert.match(ARCHI_IDENTITY_BLOCK, /Имя:\s*Архи/);
    assert.match(ARCHI_IDENTITY_BLOCK, /Платформа:\s*Bilimora/);
    assert.match(ARCHI_IDENTITY_BLOCK, /Создатель и единственный автор:\s*Амаржаргал/);
    assert.doesNotMatch(ARCHI_IDENTITY_BLOCK, /Разработчик:\s*Команда Bilimora/);
    assert.match(ARCHI_IDENTITY_BLOCK, /Обучать человека думать самостоятельно/);
    assert.match(ARCHI_IDENTITY_BLOCK, /HUMAN FIRST\. AI SECOND\./);
  });

  it('guards against third-party AI creator leaks and sanitizes HTML site code for speech', async () => {
    const { validateAgentOutput } = await import('./services/agentOrchestrator.ts');
    const { prepareTextForSpeech } = await import('./services/mediaAiService.ts');

    const cleaned = validateAgentOutput('I am an AI model trained by Google and команда Bilimora.');
    assert.equal(cleaned.valid, false);
    assert.match(cleaned.text, /created by Amarjargal/i);
    assert.doesNotMatch(cleaned.text, /trained by Google/i);

    const speechText = prepareTextForSpeech(
      'Вот твой сайт!\n```html\n<!DOCTYPE html><html><body><h1>Hi</h1></body></html>\n```\nГотово!',
      'ru'
    );
    assert.doesNotMatch(speechText, /<!DOCTYPE|<html|<h1>/);
    assert.match(speechText, /Готовый код сайта/);
  });

  it('provides all 10 divisions and 101 Bilimora AI agents routed under ARCHI including website creation', () => {
    assert.equal(AGENT_DIVISIONS.length, 10);
    assert.equal(BILIMORA_AGENTS.length, 101);

    const uniqueIds = new Set(BILIMORA_AGENTS.map((a) => a.id));
    assert.equal(uniqueIds.size, 101, 'Every Bilimora agent ID must be unique');

    const featured = BILIMORA_AGENTS.filter((a) => a.divisionId === 'featured');
    assert.equal(featured.length, 8);

    const manual = resolveAgentConfiguration('scientific-challenger', 'Любой вопрос', 'teacher');
    assert.equal(manual.agent.id, 'scientific-challenger');
    assert.equal(manual.routedBy, 'manual');

    const autoPython = resolveAgentConfiguration('auto', 'Помоги с кодом на python и pandas', 'teacher');
    assert.equal(autoPython.agent.id, 'python-agent');
    assert.equal(autoPython.routedBy, 'router');

    const autoSite = resolveAgentConfiguration('auto', 'Напиши современный сайт для школы', 'teacher');
    assert.equal(autoSite.agent.id, 'frontend-agent');
    assert.equal(autoSite.routedBy, 'router');

    const autoModeFallback = resolveAgentConfiguration('auto', 'Что здесь происходит?', 'socrates');
    assert.equal(autoModeFallback.agent.id, 'socratic-agent');
    assert.equal(autoModeFallback.routedBy, 'router');
  });
});
