import {
  VAULT_CIPHERTEXT_B64,
  VAULT_ITERATIONS,
  VAULT_IV_B64,
  VAULT_SALT_B64,
} from '../data/encryptedVault';
import { PlanState } from '../types/plan';
import { parseBackupJson } from './exportMarkdown';

function base64ToBytes(b64: string): Uint8Array {
  const bin = window.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function unlockEncryptedVault(passcode: string): Promise<PlanState> {
  const normalized = passcode.trim().toLowerCase();
  if (!normalized) {
    throw new Error('Ingresa la clave para continuar.');
  }
  if (!window.crypto?.subtle) {
    throw new Error('Este navegador requiere HTTPS o localhost para desencriptar.');
  }

  const enc = new TextEncoder();
  const salt = base64ToBytes(VAULT_SALT_B64);
  const iv = base64ToBytes(VAULT_IV_B64);
  const ciphertext = base64ToBytes(VAULT_CIPHERTEXT_B64);

  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(normalized),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const aesKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: VAULT_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  try {
    const plainBuf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      aesKey,
      ciphertext as BufferSource
    );
    const jsonText = new TextDecoder().decode(plainBuf);
    const parsed = parseBackupJson(jsonText);
    return {
      ...parsed,
      envelopeOpened: true,
    };
  } catch {
    throw new Error('Clave incorrecta. Intenta nuevamente.');
  }
}
