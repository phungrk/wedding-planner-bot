import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { CreateWorkspaceCommand } from '../../application/commands/workspaces/create-workspace.command.js';
import { UpdateWeddingProfileCommand } from '../../application/commands/profiles/update-wedding-profile.command.js';
import { GetWorkspaceSnapshotQuery } from '../../application/queries/workspaces/get-workspace-snapshot.query.js';
import { GetSummaryQuery } from '../../application/queries/summaries/get-summary.query.js';
import { StartOnboardingWorkflow } from '../../application/workflows/onboarding/start-onboarding.workflow.js';
import type { PlannerPersona, PlannerPersonaId } from '../../domain/planners/planner.types.js';
import type { WeddingProfile } from '../../domain/profiles/profile.types.js';
import type { WeddingWorkspace } from '../../domain/workspaces/workspace.types.js';
import { ensureDir, exists, readJsonFile, writeJsonAtomic } from '../../infrastructure/persistence/file-store/state.io.js';

const DATA_ROOT = path.resolve(process.cwd(), 'data/runtime');
const WORKSPACES_ROOT = path.join(DATA_ROOT, 'workspaces');
const PERSONAS_ROOT = path.resolve(process.cwd(), 'data/personas');

const createWorkspaceBodySchema = z.object({
  ownerUserId: z.string().min(1),
  title: z.string().min(1).optional()
});

const updateProfileBodySchema = z.object({
  city: z.string().min(1).nullable().optional(),
  eventMonth: z.string().min(1).nullable().optional(),
  datePrecision: z.enum(['month-only', 'exact', 'unknown']).optional(),
  budgetTarget: z.number().int().nonnegative().nullable().optional(),
  budgetCurrency: z.string().min(1).optional(),
  guestTarget: z.number().int().nonnegative().nullable().optional()
});

const summaryQuerySchema = z.object({
  personaId: z.enum(['modern', 'romantic', 'budget-conscious']).default('modern')
});

const createWorkspaceCommand = new CreateWorkspaceCommand();
const updateWeddingProfileCommand = new UpdateWeddingProfileCommand();
const getWorkspaceSnapshotQuery = new GetWorkspaceSnapshotQuery();
const getSummaryQuery = new GetSummaryQuery();
const startOnboardingWorkflow = new StartOnboardingWorkflow();

function getWorkspaceDir(workspaceId: string): string {
  return path.join(WORKSPACES_ROOT, workspaceId);
}

function getWorkspaceFile(workspaceId: string): string {
  return path.join(getWorkspaceDir(workspaceId), 'workspace.json');
}

function getProfileFile(workspaceId: string): string {
  return path.join(getWorkspaceDir(workspaceId), 'profile.json');
}

function makeEmptyProfile(workspaceId: string): WeddingProfile {
  return {
    workspaceId,
    city: null,
    eventMonth: null,
    datePrecision: 'unknown',
    budgetTarget: null,
    budgetCurrency: 'VND',
    guestTarget: null,
    updatedAt: new Date().toISOString()
  };
}

async function loadWorkspace(workspaceId: string): Promise<WeddingWorkspace> {
  const filePath = getWorkspaceFile(workspaceId);
  if (!(await exists(filePath))) {
    throw new Error(`Workspace not found: ${workspaceId}`);
  }
  return readJsonFile<WeddingWorkspace>(filePath);
}

async function loadProfile(workspaceId: string): Promise<WeddingProfile> {
  const filePath = getProfileFile(workspaceId);
  if (!(await exists(filePath))) {
    const profile = makeEmptyProfile(workspaceId);
    await writeJsonAtomic(filePath, profile);
    return profile;
  }
  return readJsonFile<WeddingProfile>(filePath);
}

async function loadPersona(personaId: PlannerPersonaId): Promise<PlannerPersona> {
  return readJsonFile<PlannerPersona>(path.join(PERSONAS_ROOT, personaId, 'persona.json'));
}

async function listPersonas(): Promise<PlannerPersona[]> {
  const ids = await fs.readdir(PERSONAS_ROOT);
  const personas = await Promise.all(
    ids.map((id) => readJsonFile<PlannerPersona>(path.join(PERSONAS_ROOT, id, 'persona.json')))
  );
  return personas.filter((persona) => persona.active);
}

export async function registerMvpRoutes(app: FastifyInstance): Promise<void> {
  app.get('/personas', async () => {
    return { personas: await listPersonas() };
  });

  app.post('/workspaces', async (request, reply) => {
    const body = createWorkspaceBodySchema.parse(request.body);
    const workspace = createWorkspaceCommand.execute(body.ownerUserId);
    if (body.title) {
      workspace.title = body.title;
    }
    const profile = makeEmptyProfile(workspace.id);
    await ensureDir(getWorkspaceDir(workspace.id));
    await writeJsonAtomic(getWorkspaceFile(workspace.id), workspace);
    await writeJsonAtomic(getProfileFile(workspace.id), profile);
    reply.code(201);
    return {
      workspace,
      profile,
      onboarding: startOnboardingWorkflow.execute()
    };
  });

  app.get('/workspaces/:workspaceId', async (request, reply) => {
    const params = z.object({ workspaceId: z.string().min(1) }).parse(request.params);
    try {
      const workspace = await loadWorkspace(params.workspaceId);
      const profile = await loadProfile(params.workspaceId);
      return getWorkspaceSnapshotQuery.execute(workspace, profile);
    } catch {
      reply.code(404);
      return { error: 'workspace_not_found' };
    }
  });

  app.patch('/workspaces/:workspaceId/profile', async (request, reply) => {
    const params = z.object({ workspaceId: z.string().min(1) }).parse(request.params);
    const patch = updateProfileBodySchema.parse(request.body);
    try {
      await loadWorkspace(params.workspaceId);
      const current = await loadProfile(params.workspaceId);
      const next = updateWeddingProfileCommand.execute(current, patch);
      await writeJsonAtomic(getProfileFile(params.workspaceId), next);
      return { profile: next };
    } catch {
      reply.code(404);
      return { error: 'workspace_not_found' };
    }
  });

  app.get('/workspaces/:workspaceId/summary', async (request, reply) => {
    const params = z.object({ workspaceId: z.string().min(1) }).parse(request.params);
    const query = summaryQuerySchema.parse(request.query);
    try {
      await loadWorkspace(params.workspaceId);
      const profile = await loadProfile(params.workspaceId);
      const planner = await loadPersona(query.personaId);
      return {
        workspaceId: params.workspaceId,
        persona: planner,
        ...getSummaryQuery.execute(profile, planner)
      };
    } catch {
      reply.code(404);
      return { error: 'workspace_not_found' };
    }
  });

  app.get('/workspaces/:workspaceId/onboarding', async (request, reply) => {
    const params = z.object({ workspaceId: z.string().min(1) }).parse(request.params);
    try {
      await loadWorkspace(params.workspaceId);
      return {
        workspaceId: params.workspaceId,
        ...startOnboardingWorkflow.execute()
      };
    } catch {
      reply.code(404);
      return { error: 'workspace_not_found' };
    }
  });
}
