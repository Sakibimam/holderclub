import { Identity } from "@semaphore-protocol/identity";
import { HOLDERCLUB } from "./chain";

// Anonymous identities live only in this browser, one per club and wallet. The exported string is the backup key.
type Store = Record<string, string>;
const key = (clubId: number) => `holderclub:${HOLDERCLUB}:${clubId}`;

function read(clubId: number): Store {
  try {
    return JSON.parse(localStorage.getItem(key(clubId)) ?? "{}");
  } catch {
    return {};
  }
}

function save(clubId: number, wallet: string, secret: string) {
  localStorage.setItem(key(clubId), JSON.stringify({ ...read(clubId), [wallet.toLowerCase()]: secret }));
}

export function identityFor(clubId: number, wallet: string): Identity {
  const stored = read(clubId)[wallet.toLowerCase()];
  if (stored) return Identity.import(stored);
  const identity = new Identity();
  save(clubId, wallet, identity.export());
  return identity;
}

export function restoreIdentity(clubId: number, wallet: string, secret: string) {
  Identity.import(secret.trim()); // throws on a malformed key
  save(clubId, wallet, secret.trim());
}

export const allIdentities = (clubId: number): Identity[] => Object.values(read(clubId)).map((s) => Identity.import(s));
