/** PBKDF2-SHA256 password hashing for the local (device-only) account mode. */
const enc = new TextEncoder()

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function randomHex(bytes = 16): string {
  const a = new Uint8Array(bytes)
  crypto.getRandomValues(a)
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hashPassword(password: string, saltHex: string, iterations = 150_000): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)))
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
  return toHex(bits)
}

/** Constant-time string compare. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

async function pipeBytes(bytes: Uint8Array, transform: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const input = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(bytes); c.close() } })
  return new Uint8Array(await new Response(input.pipeThrough(transform as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer())
}

/** URL-safe base64 of a UTF-8 string, gzip-compressed when CompressionStream is available. */
export async function packPayload(obj: unknown): Promise<string> {
  const json = JSON.stringify(obj)
  let bytes: Uint8Array = enc.encode(json)
  let prefix = 'j'
  if (typeof CompressionStream !== 'undefined') {
    bytes = await pipeBytes(bytes, new CompressionStream('gzip'))
    prefix = 'z'
  }
  let s = ''
  bytes.forEach((b) => (s += String.fromCharCode(b)))
  return prefix + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function unpackPayload<T>(packed: string): Promise<T> {
  const prefix = packed[0]
  const b64 = packed.slice(1).replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
  let bytes: Uint8Array = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  if (prefix === 'z') {
    bytes = await pipeBytes(bytes, new DecompressionStream('gzip'))
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as T
}
