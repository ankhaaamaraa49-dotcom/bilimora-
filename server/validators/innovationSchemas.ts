import { z } from 'zod';

export const innovationLangSchema = z.enum(['ru', 'mn', 'en']).default('ru');

export const councilRequestSchema = z.object({
  hypothesis: z.string().trim().min(8).max(1500),
  domain: z.string().trim().min(2).max(120).optional(),
  lang: innovationLangSchema,
});

export const ideaGenomeRequestSchema = z.object({
  idea: z.string().trim().min(3).max(400),
  context: z.string().trim().max(800).optional(),
  lang: innovationLangSchema,
});

export const universalProblemRequestSchema = z.object({
  domains: z.array(z.string().trim().min(2).max(40)).min(2).max(6),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced', 'olympiad']).default('intermediate'),
  theme: z.string().trim().max(240).optional(),
  lang: innovationLangSchema,
});

export const humanVsAiRequestSchema = z.object({
  problem: z.string().trim().min(10).max(1500),
  studentSolution: z.string().trim().min(10).max(3000),
  studentAssumptions: z.string().trim().max(1000).optional(),
  lang: innovationLangSchema,
});

export const inventionReviewRequestSchema = z.object({
  title: z.string().trim().min(2).max(160),
  problem: z.string().trim().min(8).max(1200),
  concept: z.string().trim().min(8).max(2000),
  constraints: z
    .object({
      massKg: z.number().finite().min(0).max(1e9).optional(),
      powerW: z.number().finite().min(0).max(1e12).optional(),
      efficiencyPct: z.number().finite().min(0).max(100).optional(),
      budgetUsd: z.number().finite().min(0).max(1e13).optional(),
    })
    .optional(),
  lang: innovationLangSchema,
});

export const researchReviewRequestSchema = z.object({
  title: z.string().trim().min(3).max(200),
  hypothesis: z.string().trim().min(8).max(1200),
  methodology: z.string().trim().min(8).max(2500),
  datasetSummary: z.string().trim().max(1500).optional(),
  findings: z.string().trim().max(2000).optional(),
  lang: innovationLangSchema,
});

export type InnovationLang = z.infer<typeof innovationLangSchema>;
