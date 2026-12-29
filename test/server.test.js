'use strict'
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const path = require('node:path')
const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const mqtt = require('mqtt')

const PORT = 3900 + Math.floor(Math.random() * 90)
const site = `http://127.0.0.1:${PORT}`
let server
const clients = []

async function connect (options) {
  const client = mqtt.connect(`ws://127.0.0.1:${PORT}/mqtt`, { reconnectPeriod: 0, ...options })
  clients.push(client)
  await once(client, 'connect')
  return client
}

before(async () => {
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(PORT) } })
  await new Promise((resolve) => {
    server.stdout.on('data', (chunk) => { if (String(chunk).includes('Sinf brokeri')) resolve() })
  })
}, { timeout: 20000 })

after(() => {
  for (const client of clients) client.end(true)
  server.kill()
})

test('sahifa, mqtt.js fayli va holat ochiladi', async () => {
  assert.equal(await (await fetch(`${site}/healthz`)).text(), 'ok')
  assert.match(await (await fetch(site)).text(), /MQTT/)
  assert.equal((await fetch(`${site}/vendor/mqtt.min.js`)).status, 200)
  assert.equal(typeof (await (await fetch(`${site}/api/stats`)).json()).clients, 'number')
})

test('xabar QoS 0, 1, 2 da obunachiga yetadi', { timeout: 10000 }, async () => {
  const [teacher, student] = await Promise.all([connect(), connect()])
  await student.subscribeAsync('dars/+/harorat', { qos: 2 })
  for (const qos of [0, 1, 2]) {
    const received = once(student, 'message')
    await teacher.publishAsync('dars/xona1/harorat', `21.${qos}`, { qos })
    const [topic, payload, packet] = await received
    assert.deepEqual([topic, String(payload), packet.qos], ['dars/xona1/harorat', `21.${qos}`, qos])
  }
})

test('retained xabar keyin ulanganga ham beriladi', async () => {
  const teacher = await connect()
  await teacher.publishAsync('dars/holat', 'boshlandi', { retain: true, qos: 1 })
  const late = await connect()
  const received = once(late, 'message')
  await late.subscribeAsync('dars/holat')
  const [, payload, packet] = await received
  assert.deepEqual([String(payload), packet.retain], ['boshlandi', true])
})

test("aloqa uzilsa, vasiyat (LWT) xabari chiqadi", async () => {
  const watcher = await connect()
  await watcher.subscribeAsync('dars/vasiyat')
  const received = once(watcher, 'message')
  const sensor = await connect({ will: { topic: 'dars/vasiyat', payload: 'uzildi', qos: 0, retain: false } })
  sensor.stream.destroy()
  assert.equal(String((await received)[1]), 'uzildi')
})

test("$SYS ga va 2 KB dan katta xabar yozib bo'lmaydi, broker ishlashda davom etadi", async () => {
  for (const [topic, payload] of [['$SYS/soxta', 'x'], ['dars/katta', 'x'.repeat(2049)]]) {
    const watcher = await connect()
    const got = []
    watcher.on('message', (t) => got.push(t))
    await watcher.subscribeAsync(topic)
    const bad = await connect()
    bad.on('error', () => {})
    bad.publish(topic, payload, { qos: 1 }, () => {})
    await new Promise((resolve) => setTimeout(resolve, 300))
    assert.deepEqual(got, [])
  }
  assert.equal(await (await fetch(`${site}/healthz`)).text(), 'ok')
})
