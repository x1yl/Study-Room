/** Six-character room codes use an unambiguous uppercase alphabet. */
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeRoomCode(raw: string): string {
  const trimmed = raw.trim();
  const fromUrl = /\/room\/([a-z0-9]{4,10})(?:[/?#]|$)/i.exec(trimmed);
  const source = fromUrl?.[1] ?? trimmed;
  return source
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}
