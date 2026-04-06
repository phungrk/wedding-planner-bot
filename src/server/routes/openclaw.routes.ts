import { z } from 'zod';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { describeSessionBinding, type SessionBinding } from '../../infrastructure/integrations/openclaw/session-binding.js';
import { buildPlannerPromptPolicy } from '../../infrastructure/integrations/openclaw/agent-prompt-policy.js';
import { DEFAULT_MEMORY_PROMOTION_RULES } from '../../infrastructure/integrations/openclaw/memory-sync.js';
import type { ReminderSyncRecord } from '../../infrastructure/integrations/openclaw/cron-sync.js';
import type { PlannerPersona, PlannerPersonaId } from '../../domain/planners/planner.types.js';
import type { WeddingProfile } from '../../domain/profiles/profile.types.js';
import type { WeddingWorkspace } from '../../domain/workspaces/workspace.types.js';
import { readJsonFile, writeJsonAtomic, ensureDir, exists } from '../../infrastructure/persistence/file-store/state.io.js';
import fs from 'node:fs/promises';
import path from 'node:path';

const DATA_ROOT = path.resolve(process.cwd(), process.env.DATA_DIR ?? './data');
const RUNTIME_ROOT = path.join(DATA_ROOT, 'runtime');
const WORKSPACES_ROOT = path.join(RUNTIME_ROOT, 'workspaces');
const BINDINGS_ROOT = path.join(RUNTIME_ROOT, 'bindings');
const PERSONAS_ROOT = path.join(DATA_ROOT, 'personas');
const REMINDERS_FILE = path.join(RUNTIME_ROOT, 'reminders.json');

const tokenHeaderName = 'x-openclaw-token';

const bindSessionSchema = z.object({
  sessionKey: z.string().min(1),
  workspaceId: z.string().min(1),
  userId: z.string().min(1).optional(),
  transport: z.enum(['telegram', 'web', 'internal']).default('web'),
  kind: z.enum(['dm', 'group', 'topic']).default('dm')
});

const ensureWorkspaceSchema = z.object({
  sessionKey: z.string().min(1),
  ownerUserId: z.string().min(1),
  title: z.string().min(1).optional(),
  transport: z.enum(['telegram', 'web', 'internal']).default('web'),
  kind: z.enum(['dm', 'group', 'topic']).default('dm')
});

const updateViaSessionSchema = z.object({
  sessionKey: z.string().min(1),
  patch: z.object({
    city: z.string().min(1).nullable().optional(),
    eventMonth: z.string().min(1).nullable().optional(),
    datePrecision: z.enum(['month-only', 'exact', 'unknown']).optional(),
    budgetTarget: z.number().int().nonnegative().nullable().optional(),
    budgetCurrency: z.string().min(1).optional(),
    guestTarget: z.number().int().nonnegative().nullable().optional()
  })
});

const summaryViaSessionSchema = z.object({
  sessionKey: z.string().min(1),
  personaId: z.enum(['modern', 'romantic', 'budget-conscious']).default('modern')
});

const syncReminderSchema = z.object({
  reminderId: z.string().min(1),
  workspaceId: z.string().min(1),
  cronJobId: z.string().min(1).optional(),
  status: z.enum(['pending', 'synced', 'failed'])
});

function getWorkspaceDir(workspaceId: string): string {
  return path.join(WORKSPACES_ROOT, workspaceId);
}

function getWorkspaceFile(workspaceId: string): string {
  return path.join(getWorkspaceDir(workspaceId), 'workspace.json');
}

function getProfileFile(workspaceId: string): string {
  return path.join(getWorkspaceDir(workspaceId), 'profile.json');
}

function getBindingFile(sessionKey: string): string {
  return path.join(BINDINGS_ROOT, `${encodeURIComponent(sessionKey)}.json`);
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

function makeWorkspace(ownerUserId: string, title?: string): WeddingWorkspace {
  const now = new Date().toISOString();
  const suffix = Math.random().toString(36).slice(2, 10);
  return {
    id: `wed_${Date.now().toString(36)}_${suffix}`,
    title: title ?? 'Wedding Workspace',
    status: 'active',
    ownerUserIds: [ownerUserId],
    createdAt: now,
    updatedAt: now
  };
}

async function loadWorkspace(workspaceId: string): Promise<WeddingWorkspace> {
  return readJsonFile<WeddingWorkspace>(getWorkspaceFile(workspaceId));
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

async function saveBinding(binding: SessionBinding): Promise<void> {
  await ensureDir(BINDINGS_ROOT);
  await writeJsonAtomic(getBindingFile(binding.sessionKey), binding);
}

async function loadBinding(sessionKey: string): Promise<SessionBinding | null> {
  const filePath = getBindingFile(sessionKey);
  if (!(await exists(filePath))) {
    return null;
  }
  return readJsonFile<SessionBinding>(filePath);
}

async function loadPersona(personaId: PlannerPersonaId): Promise<PlannerPersona> {
  return readJsonFile<PlannerPersona>(path.join(PERSONAS_ROOT, personaId, 'persona.json'));
}

async function requireOpenClawToken(request: FastifyRequest, reply: FastifyReply): Promise<boolean> {
  const configuredToken = process.env.OPENCLAW_SHARED_TOKEN;
  if (!configuredToken) {
    reply.code(503).send({ error: 'openclaw_token_not_configured' });
    return false;
  }

  const presentedToken = request.headers[tokenHeaderName] ?? request.headers[tokenHeaderName.toLowerCase()];
  if (presentedToken !== configuredToken) {
    reply.code(401).send({ error: 'unauthorized' });
    return false;
  }

  return true;
}

async function upsertWorkspaceForSession(input: z.infer<typeof ensureWorkspaceSchema>) {
  const existingBinding = await loadBinding(input.sessionKey);
  if (existingBinding) {
    const workspace = await loadWorkspace(existingBinding.workspaceId);
    const profile = await loadProfile(existingBinding.workspaceId);
    return {
      created: false,
      binding: existingBinding,
      workspace,
      profile
    };
  }

  const workspace = makeWorkspace(input.ownerUserId, input.title);
  const profile = makeEmptyProfile(workspace.id);
  await ensureDir(getWorkspaceDir(workspace.id));
  await writeJsonAtomic(getWorkspaceFile(workspace.id), workspace);
  await writeJsonAtomic(getProfileFile(workspace.id), profile);
  const binding: SessionBinding = {
    sessionKey: input.sessionKey,
    workspaceId: workspace.id,
    userId: input.ownerUserId,
    transport: input.transport,
    kind: input.kind
  };
  await saveBinding(binding);
  return {
    created: true,
    binding,
    workspace,
    profile
  };
}

async function loadReminders(): Promise<ReminderSyncRecord[]> {
  if (!(await exists(REMINDERS_FILE))) {
    return [];
  }
  return readJsonFile<ReminderSyncRecord[]>(REMINDERS_FILE);
}

async function saveReminders(records: ReminderSyncRecord[]): Promise<void> {
  await writeJsonAtomic(REMINDERS_FILE, records);
}

export async function registerOpenClawRoutes(app: FastifyInstance): Promise<void> {
  app.get('/openclaw/health', async () => ({ ok: true, bridge: 'openclaw-wedding-planner' }));

  app.get('/openclaw/tools', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    return {
      tools: [
        {
          name: 'ensure_workspace_for_session',
          description: 'Ensure an OpenClaw session is bound to a wedding workspace, creating one when needed.'
        },
        {
          name: 'get_workspace_by_session',
          description: 'Fetch workspace + profile via an OpenClaw session binding.'
        },
        {
          name: 'update_profile_by_session',
          description: 'Update a workspace wedding profile using the active OpenClaw session binding.'
        },
        {
          name: 'get_summary_by_session',
          description: 'Get a planner summary for the workspace bound to the OpenClaw session.'
        },
        {
          name: 'bind_session',
          description: 'Explicitly bind an OpenClaw session to an existing workspace.'
        }
      ],
      auth: {
        header: tokenHeaderName
      }
    };
  });

  app.post('/openclaw/bind-session', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    const body = bindSessionSchema.parse(request.body);
    if (!(await exists(getWorkspaceFile(body.workspaceId)))) {
      reply.code(404);
      return { error: 'workspace_not_found' };
    }

    const binding: SessionBinding = body;
    await saveBinding(binding);
    return {
      binding,
      bindingLabel: describeSessionBinding(binding)
    };
  });

  app.post('/openclaw/ensure-workspace', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    const body = ensureWorkspaceSchema.parse(request.body);
    const result = await upsertWorkspaceForSession(body);
    return {
      created: result.created,
      binding: result.binding,
      bindingLabel: describeSessionBinding(result.binding),
      workspace: result.workspace,
      profile: result.profile,
      onboarding: { nextStep: 'ask-basic-wedding-profile' }
    };
  });

  app.get('/openclaw/session/:sessionKey/workspace', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    const params = z.object({ sessionKey: z.string().min(1) }).parse(request.params);
    const binding = await loadBinding(params.sessionKey);
    if (!binding) {
      reply.code(404);
      return { error: 'session_binding_not_found' };
    }

    const workspace = await loadWorkspace(binding.workspaceId);
    const profile = await loadProfile(binding.workspaceId);
    return {
      binding,
      workspace,
      profile
    };
  });

  app.post('/openclaw/session/update-profile', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    const body = updateViaSessionSchema.parse(request.body);
    const binding = await loadBinding(body.sessionKey);
    if (!binding) {
      reply.code(404);
      return { error: 'session_binding_not_found' };
    }

    const current = await loadProfile(binding.workspaceId);
    const next: WeddingProfile = {
      ...current,
      ...body.patch,
      updatedAt: new Date().toISOString()
    };
    await writeJsonAtomic(getProfileFile(binding.workspaceId), next);
    return {
      binding,
      profile: next
    };
  });

  app.post('/openclaw/session/get-summary', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    const body = summaryViaSessionSchema.parse(request.body);
    const binding = await loadBinding(body.sessionKey);
    if (!binding) {
      reply.code(404);
      return { error: 'session_binding_not_found' };
    }

    const profile = await loadProfile(binding.workspaceId);
    const persona = await loadPersona(body.personaId);
    const budgetSummary = profile.budgetTarget
      ? `${Math.round(profile.budgetTarget / 1_000_000)} ${profile.budgetCurrency}`
      : 'chưa rõ';

    return {
      binding,
      persona,
      promptPolicy: buildPlannerPromptPolicy(persona),
      summary: [
        '# Wedding Summary',
        '',
        `- Planner: ${persona.displayName}`,
        `- City: ${profile.city ?? 'chưa rõ'}`,
        `- Event month: ${profile.eventMonth ?? 'chưa rõ'}`,
        `- Budget: ${budgetSummary}`,
        `- Guest target: ${profile.guestTarget ?? 'chưa rõ'}`
      ].join('\n')
    };
  });

  app.get('/openclaw/policies/memory', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    return {
      rules: DEFAULT_MEMORY_PROMOTION_RULES
    };
  });

  app.post('/openclaw/reminders/sync', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    const body = syncReminderSchema.parse(request.body);
    const records = await loadReminders();
    const next = records.filter((record) => record.reminderId !== body.reminderId);
    next.push(body);
    await saveReminders(next);
    return {
      synced: true,
      reminder: body
    };
  });

  app.get('/openclaw/reminders', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    return {
      reminders: await loadReminders()
    };
  });

  app.get('/openclaw/personas/:personaId/prompt-policy', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    const params = z.object({ personaId: z.enum(['modern', 'romantic', 'budget-conscious']) }).parse(request.params);
    const persona = await loadPersona(params.personaId);
    return {
      persona,
      promptPolicy: buildPlannerPromptPolicy(persona)
    };
  });

  app.get('/openclaw/debug/bindings', async (request, reply) => {
    if (!(await requireOpenClawToken(request, reply))) {
      return;
    }

    await ensureDir(BINDINGS_ROOT);
    const files = await fs.readdir(BINDINGS_ROOT);
    const bindings = await Promise.all(files.map((file) => readJsonFile<SessionBinding>(path.join(BINDINGS_ROOT, file))));
    return { bindings };
  });
}
