const confirmedSprintByName = new Map<string, number>([
  ["João Vitor Serrão Ramos", 3],
  ["Roberth Henrique Baia Farias", 3],
  ["Jardel Oliveira Lima", 3],
  ["Kauã Jander Costa Alves", 2],
  ["Douglas Henrique dos Santos", 2],
  ["Eduardo Pablo da Conceição Sousa", 2],
  ["Danilo Souza Soares", 4],
  ["Fernando Sousa de Almeida", 4],
  ["Leonardo Pire Martinez", 4],
  ["Leocarlos Silva Conceição", 4],
  ["Leocarlos Silva da Conceição", 4],
  ["Gabryel de Jesus Parente", 2],
]);

export function confirmedSprintFor(name: string, storedSprint: number) {
  return Math.max(storedSprint || 1, confirmedSprintByName.get(name.trim()) || 1);
}
