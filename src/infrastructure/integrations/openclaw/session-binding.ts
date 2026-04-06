export interface SessionBinding {
  sessionKey: string;
  workspaceId: string;
  userId?: string;
  transport: 'telegram' | 'web' | 'internal';
  kind: 'dm' | 'group' | 'topic';
}

export function describeSessionBinding(binding: SessionBinding): string {
  return `${binding.transport}:${binding.kind}:${binding.workspaceId}`;
}
