import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'streevastras-super-secret-key-12345';
const encoder = new TextEncoder();

async function getCryptoKey() {
  const rawKey = encoder.encode(JWT_SECRET);
  return await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Simple base64url helpers
function base64url(str: string): string {
  // Use btoa safely with UTF-8
  const bytes = new TextEncoder().encode(str);
  const binString = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  const base64 = btoa(binString);
  return base64.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64urlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  const binString = atob(base64);
  const bytes = Uint8Array.from(binString, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function signJWT(payload: any): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const headerPart = base64url(JSON.stringify(header));
  const payloadPart = base64url(JSON.stringify({ 
    ...payload, 
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 // 7 days
  }));
  
  const key = await getCryptoKey();
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${headerPart}.${payloadPart}`)
  );
  
  // Base64url encode the signature buffer
  const signatureBytes = new Uint8Array(signatureBuffer);
  const signatureBinString = Array.from(signatureBytes, (byte) => String.fromCharCode(byte)).join('');
  const signaturePart = btoa(signatureBinString).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  
  return `${headerPart}.${payloadPart}.${signaturePart}`;
}

export async function verifyJWT(token: string): Promise<any | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, signaturePart] = parts;
    
    const key = await getCryptoKey();
    
    // Decode signature
    let sigBase64 = signaturePart.replace(/-/g, '+').replace(/_/g, '/');
    while (sigBase64.length % 4) sigBase64 += '=';
    const sigBinString = atob(sigBase64);
    const sigBytes = Uint8Array.from(sigBinString, (char) => char.charCodeAt(0));
    
    const verified = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      encoder.encode(`${headerPart}.${payloadPart}`)
    );
    
    if (!verified) return null;
    
    const payload = JSON.parse(base64urlDecode(payloadPart));
    if (payload.exp && payload.exp < Date.now() / 1000) {
      return null; // token expired
    }
    
    return payload;
  } catch (e) {
    return null;
  }
}
