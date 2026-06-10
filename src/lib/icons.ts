export const featureIconMap: Record<string, string> = {
  medal: 'fas fa-medal',
  clock: 'fas fa-clock',
  handshake: 'fas fa-handshake'
};

export const serviceIconMap: Record<string, string> = {
  home: 'fas fa-home',
  tools: 'fas fa-tools',
  dungeon: 'fas fa-dungeon',
  'swimming-pool': 'fas fa-swimming-pool',
  'border-all': 'fas fa-border-all',
  roof: 'fas fa-house-chimney',
  hammer: 'fas fa-hammer',
  'hard-hat': 'fas fa-hard-hat'
};

export function resolveIcon(name: string, map: Record<string, string>): string {
  return map[name] ?? 'fas fa-question-circle';
}
