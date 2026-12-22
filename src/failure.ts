/** Kegagalan yang alasannya boleh dibaca pengguna. Rincian teknisnya sengaja tidak dibawa. */
export class Failure extends Error {}

const UNKNOWN = 'Coba lagi sebentar lagi.'

export function reasonOf(error: unknown): string {
  return error instanceof Failure ? error.message : UNKNOWN
}
