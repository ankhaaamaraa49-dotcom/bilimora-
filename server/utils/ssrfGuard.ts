import dns from 'dns/promises';
import net from 'net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
]);

const MAX_REDIRECTS = 3;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const FETCH_TIMEOUT_MS = 8000;

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map((n) => parseInt(n, 10));
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return 0;
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function inCidr4(ipInt: number, base: string, maskBits: number): boolean {
  const baseInt = ipv4ToInt(base);
  const mask = maskBits === 0 ? 0 : (~((1 << (32 - maskBits)) - 1) >>> 0);
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (!clean) return true;

  if (net.isIPv4(clean)) {
    const ipInt = ipv4ToInt(clean);
    return (
      inCidr4(ipInt, '0.0.0.0', 8) || // Current network
      inCidr4(ipInt, '10.0.0.0', 8) || // Private RFC1918
      inCidr4(ipInt, '100.64.0.0', 10) || // CGNAT
      inCidr4(ipInt, '127.0.0.0', 8) || // Loopback
      inCidr4(ipInt, '169.254.0.0', 16) || // Link-local / Cloud metadata
      inCidr4(ipInt, '172.16.0.0', 12) || // Private RFC1918
      inCidr4(ipInt, '192.0.0.0', 24) || // IETF protocol
      inCidr4(ipInt, '192.0.2.0', 24) || // TEST-NET-1
      inCidr4(ipInt, '192.168.0.0', 16) || // Private RFC1918
      inCidr4(ipInt, '198.18.0.0', 15) || // Benchmarking
      inCidr4(ipInt, '198.51.100.0', 24) || // TEST-NET-2
      inCidr4(ipInt, '203.0.113.0', 24) || // TEST-NET-3
      inCidr4(ipInt, '224.0.0.0', 4) || // Multicast
      inCidr4(ipInt, '240.0.0.0', 4) // Reserved / broadcast
    );
  }

  if (net.isIPv6(clean)) {
    if (clean === '::' || clean === '::1') return true;
    // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1
    if (clean.startsWith('::ffff:')) {
      const mapped = clean.slice('::ffff:'.length);
      if (net.isIPv4(mapped)) return isPrivateOrReservedIp(mapped);
      const hexParts = mapped.split(':');
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16);
        const lo = parseInt(hexParts[1], 16);
        if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
          const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
          return isPrivateOrReservedIp(ipv4);
        }
      }
      return true;
    }
    // Unique local (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
    const firstWord = parseInt(clean.split(':')[0] || '0', 16);
    if ((firstWord & 0xfe00) === 0xfc00) return true;
    if ((firstWord & 0xffc0) === 0xfe80) return true;
    if ((firstWord & 0xff00) === 0xff00) return true;
    return false;
  }

  return true;
}

export async function validateExternalImageUrl(
  rawUrl: string
): Promise<{ safe: true; url: URL } | { safe: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { safe: false, reason: 'Некорректный формат URL' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { safe: false, reason: 'Разрешены только протоколы HTTP и HTTPS' };
  }

  if (parsed.username || parsed.password) {
    return { safe: false, reason: 'Учётные данные в URL запрещены' };
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { safe: false, reason: 'Разрешены только стандартные порты HTTP/HTTPS (80, 443)' };
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!host) {
    return { safe: false, reason: 'Пустое имя хоста' };
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { safe: false, reason: 'Доступ к внутренним адресам запрещён' };
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      return { safe: false, reason: 'Доступ к приватным или зарезервированным IP-адресам запрещён' };
    }
    return { safe: true, url: parsed };
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records || records.length === 0) {
      return { safe: false, reason: 'Не удалось разрешить DNS-имя хоста' };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return { safe: false, reason: 'Хост указывает на внутренний или приватный IP-адрес' };
      }
    }
    return { safe: true, url: parsed };
  } catch {
    return { safe: false, reason: 'Ошибка проверки DNS для указанного домена' };
  }
}

export async function safeFetchImage(rawUrl: string): Promise<
  | { ok: true; contentType: string; buffer: Buffer }
  | { ok: false; status: number; reason: string }
> {
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const check = await validateExternalImageUrl(currentUrl);
    if (!check.safe) {
      return { ok: false, status: 403, reason: check.reason };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(check.url.toString(), {
        headers: {
          'User-Agent': 'Bilimora-ImageProxy/1.0',
          Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif',
        },
        redirect: 'manual',
        signal: controller.signal,
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return { ok: false, status: 502, reason: 'Некорректное перенаправление' };
        }
        currentUrl = new URL(location, check.url).toString();
        continue;
      }

      if (!response.ok) {
        return { ok: false, status: response.status, reason: `Ошибка удалённого сервера (${response.status})` };
      }

      const rawContentType = (response.headers.get('content-type') || '').toLowerCase();
      const mimeOnly = rawContentType.split(';')[0]?.trim() || '';
      const ALLOWED_RASTER_MIMES = new Set([
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
        'image/gif',
        'image/avif',
      ]);
      if (!ALLOWED_RASTER_MIMES.has(mimeOnly)) {
        return {
          ok: false,
          status: 415,
          reason: 'Удалённый ресурс должен быть растровым изображением (PNG, JPEG, WebP, GIF, AVIF)',
        };
      }
      const contentType = mimeOnly;

      const contentLengthHeader = Number(response.headers.get('content-length') || 0);
      if (contentLengthHeader > MAX_IMAGE_BYTES) {
        return { ok: false, status: 413, reason: 'Размер изображения превышает 5 МБ' };
      }

      const reader = response.body?.getReader();
      if (!reader) {
        const arrBuf = await response.arrayBuffer();
        if (arrBuf.byteLength > MAX_IMAGE_BYTES) {
          return { ok: false, status: 413, reason: 'Размер изображения превышает 5 МБ' };
        }
        const finalBuffer = Buffer.from(arrBuf);
        if (!hasMatchingImageSignature(finalBuffer, contentType)) {
          return {
            ok: false,
            status: 415,
            reason: 'Содержимое файла не соответствует заявленному формату изображения',
          };
        }
        return { ok: true, contentType, buffer: finalBuffer };
      }

      const chunks: Buffer[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_IMAGE_BYTES) {
          await reader.cancel();
          return { ok: false, status: 413, reason: 'Размер изображения превышает 5 МБ' };
        }
        chunks.push(Buffer.from(value));
      }

      const finalBuffer = Buffer.concat(chunks);
      if (!hasMatchingImageSignature(finalBuffer, contentType)) {
        return {
          ok: false,
          status: 415,
          reason: 'Содержимое файла не соответствует заявленному формату изображения',
        };
      }

      return {
        ok: true,
        contentType,
        buffer: finalBuffer,
      };
    } catch {
      return { ok: false, status: 502, reason: 'Не удалось загрузить изображение' };
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: false, status: 508, reason: 'Слишком много перенаправлений' };
}

export function hasMatchingImageSignature(buf: Buffer, mime: string): boolean {
  if (!buf || buf.length < 12) return false;
  switch (mime) {
    case 'image/png':
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case 'image/jpeg':
    case 'image/jpg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'image/gif': {
      const sig = buf.subarray(0, 6).toString('ascii');
      return sig === 'GIF87a' || sig === 'GIF89a';
    }
    case 'image/webp':
      return (
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif':
      return buf.subarray(4, 8).toString('ascii') === 'ftyp';
    default:
      return false;
  }
}
