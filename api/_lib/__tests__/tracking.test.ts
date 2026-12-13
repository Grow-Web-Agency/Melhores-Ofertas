import { describe, expect, it } from 'vitest'
import { detectDevice, hashIp, isBot, referrerHost } from '../tracking.js'

describe('tracking', () => {
  it('deteta bots', () => {
    expect(isBot('Googlebot/2.1')).toBe(true)
    expect(isBot('facebookexternalhit/1.1')).toBe(true)
    expect(isBot(undefined)).toBe(true)
    expect(isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile/15E148 Safari/604.1')).toBe(false)
  })
  it('deteta dispositivo', () => {
    expect(detectDevice('Mozilla/5.0 (iPhone) Mobile Safari')).toBe('mobile')
    expect(detectDevice('Mozilla/5.0 (iPad; CPU OS 17_0)')).toBe('tablet')
    expect(detectDevice('Mozilla/5.0 (Linux; Android 14; SM-X710)')).toBe('tablet')
    expect(detectDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X)')).toBe('desktop')
  })
  it('hash de IP é estável e não revela o IP', () => {
    expect(hashIp('1.2.3.4', 's')).toBe(hashIp('1.2.3.4', 's'))
    expect(hashIp('1.2.3.4', 's')).not.toContain('1.2.3.4')
    expect(hashIp('1.2.3.4', 's')).not.toBe(hashIp('1.2.3.4', 't'))
  })
  it('referrer guarda só o host e ignora o próprio site', () => {
    expect(referrerHost('https://www.instagram.com/p/abc?x=1', 'jp.pt')).toBe('instagram.com')
    expect(referrerHost('https://jp.pt/categoria/x', 'jp.pt')).toBeNull()
    expect(referrerHost(undefined, 'jp.pt')).toBeNull()
  })
})
