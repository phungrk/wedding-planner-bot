import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('./data/personas');
await fs.mkdir(root, { recursive: true });

const personas = [
  {
    id: 'modern',
    displayName: 'Modern',
    styleLabel: 'Hiện đại',
    planningPrinciples: ['clean execution', 'guest comfort', 'contemporary aesthetic'],
    active: true
  },
  {
    id: 'romantic',
    displayName: 'Romantic',
    styleLabel: 'Lãng mạn',
    planningPrinciples: ['emotion-first', 'memorable guest experience', 'soft aesthetic'],
    active: true
  },
  {
    id: 'budget-conscious',
    displayName: 'Budget Conscious',
    styleLabel: 'Tiết kiệm',
    planningPrinciples: ['prioritize must-have', 'optimize cost', 'avoid waste'],
    active: true
  }
];

for (const persona of personas) {
  const dir = path.join(root, persona.id);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'persona.json'), JSON.stringify(persona, null, 2) + '\n', 'utf8');
}

console.log('Seeded wedding-planner-bot personas');
