import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { translations } from '../src/i18n/translations.ts';
import { AUTH_COPY } from '../src/i18n/authCopy.ts';
import { TEACHER_MODE_TR } from '../src/i18n/agentsTranslations.ts';
import {
  ADAPTIVE_TRACK_META_I18N,
  THINKING_MODALITIES_I18N,
  CAPABILITIES_I18N,
  SINGULARITY_REASON_I18N,
} from '../src/i18n/cognitiveTranslations.ts';
import {
  GRAVITY_PRESET_I18N,
  CATEGORY_META_I18N,
  REACTION_MEDIA_I18N,
  SIM_LAB_TITLES_I18N,
  SIM_LAB_CHALLENGES_I18N,
  LAB3D_MISSIONS_I18N,
  LAB3D_PART_CATEGORIES_I18N,
} from '../src/i18n/labsTranslations.ts';
import {
  FIPI_DIFFICULTY_META,
  FIPI_EXAM_TASKS,
  FIPI_SUBJECT_META,
  generateFreshFipiTask,
  supportsParametricFipiVariant,
} from '../src/data/fipiExamBank.ts';
import {
  SLIDES_TEMPLATE_CATEGORIES_I18N,
  SLIDE_THEMES_I18N,
  LAYOUT_LABELS_I18N,
  STYLE_PRESETS_I18N,
} from '../src/i18n/slidesTranslations.ts';
import {
  SHIVA_DAY_PHASE_LABELS,
  SHIVA_SPECIES_LABELS,
  SHIVA_BEHAVIOR_LABELS,
  SHIVA_WEAPON_LABELS,
  SHIVA_INFECTION_LABELS,
  SHIVA_MEMORY_CATEGORY_LABELS,
  SHIVA_MEMORY_SYSTEM_LABELS,
  SHIVA_COGNITIVE_PHASE_LABELS,
  SHIVA_BODY_SYSTEM_META,
  SHIVA_BRAIN_LEVEL_META,
  SHIVA_ZONE_NAME_LABELS,
  getLocalizedZoneName,
  getShivaInteractiveStepLabels,
} from '../src/i18n/shivaTranslations.ts';
import {
  SCHOOL_PRESENTATION_TOPICS,
  getLocalizedSchoolTopic,
} from '../src/data/schoolPresentations.ts';
import {
  JURY_CATEGORY_LABELS_BY_LANG,
  JURY_PROOF_LABELS_BY_LANG,
  getLocalizedJuryKnowledgeBase,
  matchJuryKnowledgeBase,
} from '../src/data/juryKnowledgeBase.ts';
import { auditProjectFiles } from '../src/utils/projectZip.ts';

const LOCALES = ['ru', 'mn', 'en'] as const;

function assertTripletMap(map: Record<string, { ru: string; mn: string; en: string }>, label: string) {
  const keys = Object.keys(map);
  assert.ok(keys.length > 0, `${label} should not be empty`);
  for (const key of keys) {
    const entry = map[key];
    for (const loc of LOCALES) {
      assert.equal(typeof entry[loc], 'string', `${label}.${key}.${loc} must be a string`);
      assert.ok(entry[loc].trim().length > 0, `${label}.${key}.${loc} must not be empty`);
    }
  }
}

describe('Full RU / MN / EN Localization Parity', () => {
  it('translations.ts has identical non-empty keys across ru, mn, en', () => {
    const ruKeys = Object.keys(translations.ru).sort();
    assert.ok(ruKeys.length > 20);
    for (const loc of LOCALES) {
      assert.deepEqual(Object.keys(translations[loc]).sort(), ruKeys, `translations.${loc} keys mismatch`);
      for (const k of ruKeys) {
        const val = (translations[loc] as unknown as Record<string, unknown>)[k];
        if (typeof val === 'string') {
          assert.ok(val.trim().length > 0, `translations.${loc}.${k} is empty`);
        }
      }
    }
  });

  it('AUTH_COPY has identical non-empty keys across ru, mn, en', () => {
    const ruKeys = Object.keys(AUTH_COPY.ru).sort();
    for (const loc of LOCALES) {
      assert.deepEqual(Object.keys(AUTH_COPY[loc]).sort(), ruKeys, `AUTH_COPY.${loc} keys mismatch`);
      for (const k of ruKeys) {
        const val = (AUTH_COPY[loc] as unknown as Record<string, unknown>)[k];
        if (typeof val === 'string') {
          assert.ok(val.trim().length > 0, `AUTH_COPY.${loc}.${k} is empty`);
        }
      }
    }
  });

  it('TEACHER_MODE_TR covers ru, mn, en with non-empty label & desc', () => {
    for (const [mode, map] of Object.entries(TEACHER_MODE_TR)) {
      for (const loc of LOCALES) {
        assert.ok(map[loc]?.label?.trim(), `TEACHER_MODE_TR.${mode}.${loc}.label missing`);
        assert.ok(map[loc]?.desc?.trim(), `TEACHER_MODE_TR.${mode}.${loc}.desc missing`);
      }
    }
  });

  it('cognitiveTranslations maps have complete ru, mn, en entries', () => {
    for (const [id, entry] of Object.entries(ADAPTIVE_TRACK_META_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(entry[loc]?.title?.trim(), `ADAPTIVE_TRACK_META_I18N.${id}.${loc}.title missing`);
      }
    }
    for (const [id, entry] of Object.entries(THINKING_MODALITIES_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(entry[loc]?.name?.trim(), `THINKING_MODALITIES_I18N.${id}.${loc}.name missing`);
      }
    }
    for (const [id, entry] of Object.entries(CAPABILITIES_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(entry[loc]?.name?.trim(), `CAPABILITIES_I18N.${id}.${loc}.name missing`);
      }
    }
    assertTripletMap(SINGULARITY_REASON_I18N, 'SINGULARITY_REASON_I18N');
  });

  it('labsTranslations maps cover ru, mn, en completely', () => {
    for (const [pid, map] of Object.entries(GRAVITY_PRESET_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(map[loc]?.label?.trim(), `GRAVITY_PRESET_I18N.${pid}.${loc}.label missing`);
      }
    }
    assertTripletMap(CATEGORY_META_I18N, 'CATEGORY_META_I18N');
    for (const [id, map] of Object.entries(REACTION_MEDIA_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(map[loc]?.label?.trim(), `REACTION_MEDIA_I18N.${id}.${loc}.label missing`);
      }
    }
    assertTripletMap(SIM_LAB_TITLES_I18N, 'SIM_LAB_TITLES_I18N');
    for (const [id, map] of Object.entries(SIM_LAB_CHALLENGES_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(map[loc]?.question?.trim(), `SIM_LAB_CHALLENGES_I18N.${id}.${loc}.question missing`);
      }
    }
    for (const [id, map] of Object.entries(LAB3D_MISSIONS_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(map[loc]?.title?.trim(), `LAB3D_MISSIONS_I18N.${id}.${loc}.title missing`);
      }
    }
    assertTripletMap(LAB3D_PART_CATEGORIES_I18N, 'LAB3D_PART_CATEGORIES_I18N');
  });

  it('FIPI OGE/EGE catalog metadata and tasks cover ru, mn, en completely', () => {
    assertTripletMap(FIPI_DIFFICULTY_META, 'FIPI_DIFFICULTY_META');
    for (const [sid, meta] of Object.entries(FIPI_SUBJECT_META)) {
      for (const loc of LOCALES) {
        assert.ok(meta.label[loc]?.trim(), `FIPI_SUBJECT_META.${sid}.label.${loc} missing`);
      }
    }
    for (const task of FIPI_EXAM_TASKS) {
      for (const loc of LOCALES) {
        assert.ok(task.title[loc]?.trim(), `FIPI task ${task.id} title.${loc} missing`);
        assert.ok(task.topic[loc]?.trim(), `FIPI task ${task.id} topic.${loc} missing`);
        assert.ok(task.statement[loc]?.trim(), `FIPI task ${task.id} statement.${loc} missing`);
        assert.ok(task.explanation[loc]?.trim(), `FIPI task ${task.id} explanation.${loc} missing`);
        if (task.choices) {
          for (const ch of task.choices) {
            assert.ok(ch.label[loc]?.trim(), `FIPI task ${task.id} choice ${ch.id}.${loc} missing`);
          }
        }
      }
      if (supportsParametricFipiVariant(task.id)) {
        const fresh = generateFreshFipiTask(task, 2, () => 0.37);
        for (const loc of LOCALES) {
          assert.ok(fresh.statement[loc]?.trim(), `Parametric ${task.id} statement.${loc} missing`);
          assert.ok(fresh.formulaHint[loc]?.trim(), `Parametric ${task.id} hint.${loc} missing`);
          for (const st of fresh.solutionSteps) {
            assert.ok(st[loc]?.trim(), `Parametric ${task.id} solutionStep.${loc} missing`);
          }
        }
      }
    }
  });

  it('slidesTranslations maps cover ru, mn, en completely', () => {
    assertTripletMap(SLIDES_TEMPLATE_CATEGORIES_I18N, 'SLIDES_TEMPLATE_CATEGORIES_I18N');
    for (const [id, entry] of Object.entries(LAYOUT_LABELS_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(entry.label[loc]?.trim(), `LAYOUT_LABELS_I18N.${id}.label.${loc} missing`);
        assert.ok(entry.desc[loc]?.trim(), `LAYOUT_LABELS_I18N.${id}.desc.${loc} missing`);
      }
    }
    for (const [tid, entry] of Object.entries(SLIDE_THEMES_I18N)) {
      for (const loc of LOCALES) {
        assert.ok(entry.name[loc]?.trim(), `SLIDE_THEMES_I18N.${tid}.name.${loc} missing`);
      }
    }
    for (const preset of STYLE_PRESETS_I18N) {
      for (const loc of LOCALES) {
        assert.ok(preset.label[loc]?.trim(), `STYLE_PRESETS_I18N.${preset.id}.label.${loc} missing`);
      }
    }
  });

  it('shivaTranslations maps & helpers cover ru, mn, en completely', () => {
    assertTripletMap(SHIVA_DAY_PHASE_LABELS, 'SHIVA_DAY_PHASE_LABELS');
    assertTripletMap(SHIVA_SPECIES_LABELS, 'SHIVA_SPECIES_LABELS');
    assertTripletMap(SHIVA_BEHAVIOR_LABELS, 'SHIVA_BEHAVIOR_LABELS');
    assertTripletMap(SHIVA_WEAPON_LABELS, 'SHIVA_WEAPON_LABELS');
    assertTripletMap(SHIVA_INFECTION_LABELS, 'SHIVA_INFECTION_LABELS');
    assertTripletMap(SHIVA_MEMORY_CATEGORY_LABELS, 'SHIVA_MEMORY_CATEGORY_LABELS');
    assertTripletMap(SHIVA_MEMORY_SYSTEM_LABELS, 'SHIVA_MEMORY_SYSTEM_LABELS');
    assertTripletMap(SHIVA_COGNITIVE_PHASE_LABELS, 'SHIVA_COGNITIVE_PHASE_LABELS');
    assertTripletMap(SHIVA_ZONE_NAME_LABELS, 'SHIVA_ZONE_NAME_LABELS');

    for (const [id, meta] of Object.entries(SHIVA_BODY_SYSTEM_META)) {
      for (const loc of LOCALES) {
        assert.ok(meta.label[loc]?.trim(), `SHIVA_BODY_SYSTEM_META.${id}.label.${loc} missing`);
      }
    }
    for (const [lvl, meta] of Object.entries(SHIVA_BRAIN_LEVEL_META)) {
      for (const loc of LOCALES) {
        assert.ok(meta.label[loc]?.trim(), `SHIVA_BRAIN_LEVEL_META.${lvl}.label.${loc} missing`);
      }
    }
    assert.equal(getLocalizedZoneName('Светлая река', 'mn'), 'Цэлмэг гол');
    assert.equal(getLocalizedZoneName('Светлая река', 'en'), 'Bright River');
    for (const loc of LOCALES) {
      assert.equal(getShivaInteractiveStepLabels(loc).length, 9);
    }
  });

  it('schoolPresentations returns distinct localized content for mn and en', () => {
    assert.ok(SCHOOL_PRESENTATION_TOPICS.length > 0);
    const first = SCHOOL_PRESENTATION_TOPICS[0];
    const mn = getLocalizedSchoolTopic(first, 'mn');
    const en = getLocalizedSchoolTopic(first, 'en');
    assert.ok(mn.title.trim().length > 0 && en.title.trim().length > 0);
    assert.notEqual(en.title, first.title);
    assert.notEqual(mn.title, first.title);
  });

  it('juryKnowledgeBase returns localized categories, proofs, entries, and answers for mn and en', () => {
    const ruCats = Object.keys(JURY_CATEGORY_LABELS_BY_LANG.ru).sort();
    const ruProofs = Object.keys(JURY_PROOF_LABELS_BY_LANG.ru).sort();
    for (const loc of LOCALES) {
      assert.deepEqual(Object.keys(JURY_CATEGORY_LABELS_BY_LANG[loc]).sort(), ruCats);
      assert.deepEqual(Object.keys(JURY_PROOF_LABELS_BY_LANG[loc]).sort(), ruProofs);
    }
    const kbEn = getLocalizedJuryKnowledgeBase('en');
    const kbMn = getLocalizedJuryKnowledgeBase('mn');
    assert.equal(kbEn.length, getLocalizedJuryKnowledgeBase('ru').length);
    assert.equal(kbMn.length, getLocalizedJuryKnowledgeBase('ru').length);
    assert.ok(!/[а-яА-ЯёЁ]{4,}/.test(kbEn[0].directThesis), 'English jury thesis should not leak Russian words');

    const ansEn = matchJuryKnowledgeBase('How is Bilimora different from ChatGPT?', 'all', null, undefined, 'en');
    const ansMn = matchJuryKnowledgeBase('ChatGPT-ээс юугаараа ялгаатай вэ?', 'all', null, undefined, 'mn');
    assert.ok(ansEn.directThesis.length > 10 && !/[а-яА-ЯёЁ]{4,}/.test(ansEn.directThesis));
    assert.ok(ansMn.directThesis.length > 10);
  });

  it('auditProjectFiles localizes warnings for mn and en while preserving ru defaults', () => {
    const broken = [{ path: 'app.js', language: 'js', content: 'function f() { return (1 + 2;' }];
    const ruReport = auditProjectFiles(broken);
    const enReport = auditProjectFiles(broken, 'en');
    const mnReport = auditProjectFiles(broken, 'mn');
    assert.ok(ruReport.warnings.length > 0 && enReport.warnings.length > 0 && mnReport.warnings.length > 0);
    assert.ok(!/[а-яА-ЯёЁ]{3,}/.test(enReport.warnings[0]), 'EN audit warning should not contain Russian');
    assert.notEqual(mnReport.warnings[0], ruReport.warnings[0]);
  });

  it('src/ contains zero legacy binary isMn conditionals', () => {
    const walk = (dir: string, acc: string[] = []): string[] => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full, acc);
        else if (/\.(ts|tsx|js)$/.test(e.name)) acc.push(full);
      }
      return acc;
    };
    const matches: string[] = [];
    for (const file of walk('src')) {
      const content = fs.readFileSync(file, 'utf8');
      if (/\bisMn\b/.test(content)) matches.push(file);
    }
    assert.deepEqual(matches, []);
  });
});
