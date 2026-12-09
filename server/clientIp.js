// Works out each visitor's real IP address (used by spam limits, login lockouts and lead records).
//
//  Visitor → Netlify (website) → Cloudflare → cloudflared on our server → this app
//
// 1. Requests forwarded by Netlify carry a signature (x-nf-sign) made with NETLIFY_PROXY_SECRET and the
//    visitor's address (x-nf-client-connection-ip). The address is trusted only if the signature is valid,
//    so nobody can fake it by calling the API directly.
// 2. Otherwise, behind Cloudflare (CLOUDFLARE=true), Cloudflare's own CF-Connecting-IP header is used;
//    Cloudflare overwrites it, so visitors can't fake it either.
// 3. Otherwise Express's req.ip (from TRUST_PROXY) is kept, e.g. for local development or Hostinger.
import jwt from 'jsonwebtoken'
import { config } from './config.js'

export function resolveClientIp(req, _res, next) {
  let ip = null
  let source = 'proxy chain'

  const signature = req.get('x-nf-sign')
  const netlifyIp = req.get('x-nf-client-connection-ip')
  if (config.netlifyProxySecret && signature && netlifyIp) {
    try {
      jwt.verify(signature, config.netlifyProxySecret, { algorithms: ['HS256'] })
      ip = netlifyIp.trim()
      source = 'netlify (signed)'
    } catch {
      source = 'netlify signature invalid'
    }
  }

  if (!ip && config.behindCloudflare && req.get('cf-connecting-ip')) {
    ip = req.get('cf-connecting-ip').trim()
    source = source === 'netlify signature invalid' ? 'cloudflare (netlify signature invalid)' : 'cloudflare'
  }

  if (ip) Object.defineProperty(req, 'ip', { value: ip, configurable: true, enumerable: true })
  req.ipSource = source
  next()
}
