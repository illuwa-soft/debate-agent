import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'

/** 같은 IP의 표기 차이를 제거합니다. / Canonicalizes IPv4/IPv6 before hashing. */
export function normalizeClientIp(value: string): string {
  const ip = value.trim().toLowerCase()
  const version = isIP(ip)

  if (version === 4) return ip

  if (version !== 6 || ip.includes('%')) throw new Error('Invalid client IP')
  const canonical = new URL(`http://[${ip}]/`).hostname.slice(1, -1)
  const mapped = /^::ffff:([a-f0-9]{1,4}):([a-f0-9]{1,4})$/.exec(canonical)

  if (!mapped) return canonical
  const high = Number.parseInt(mapped[1], 16)
  const low = Number.parseInt(mapped[2], 16)

  return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`
}

/** 원본 IP 대신 용도가 분리된 식별자를 만듭니다. / Derives a purpose-scoped, pseudonymous network key. */
export function createNetworkId(ip: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(`debate:network:v1:${normalizeClientIp(ip)}`)
    .digest('hex')
}
