const encoder = new TextEncoder();
const decoder = new TextDecoder();

/* ===============================
   Base64 Helpers
================================ */

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/* ===============================
   Key Derivation (PBKDF2)
================================ */

export async function derivePasswordKey(
  password: string,
  salt: string
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password) as BufferSource,
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt) as BufferSource,
      iterations: 100_000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/* ===============================
   Vault Key Generation
================================ */

export function generateVaultKey(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

/* ===============================
   AES-GCM Encrypt
================================ */

export async function encryptData(
  data: Uint8Array,
  key: CryptoKey
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    data as BufferSource
  );

  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);

  return arrayBufferToBase64(combined.buffer);
}

/* ===============================
   AES-GCM Decrypt
================================ */

export async function decryptData(
  base64: string,
  key: CryptoKey
): Promise<Uint8Array> {
  const combined = new Uint8Array(base64ToArrayBuffer(base64));

  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext as BufferSource
  );

  return new Uint8Array(decrypted);
}

/* ===============================
   Helper: String Encryption
================================ */

export async function encryptString(
  text: string,
  key: CryptoKey
): Promise<string> {
  return encryptData(encoder.encode(text), key);
}

export async function decryptString(
  base64: string,
  key: CryptoKey
): Promise<string> {
  const decrypted = await decryptData(base64, key);
  return decoder.decode(decrypted);
}