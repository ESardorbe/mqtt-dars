'use strict'
// MQTT dars sayti + sinf brokeri.
// Bitta port: HTTP sahifalar va /mqtt yo'lida MQTT-over-WebSocket broker (aedes).

const http = require('http')
const path = require('path')
const express = require('express')
const { WebSocketServer, createWebSocketStream } = require('ws')
const { Aedes } = require('aedes')

const PORT = Number(process.env.PORT) || 3000
const MAX_CLIENTS = Number(process.env.MAX_CLIENTS) || 300
const MAX_PAYLOAD = 2048 // bayt: dars uchun yetarli, suiiste'mollikdan himoya

const aedes = new Aedes()
const app = express()
app.disable('x-powered-by')

app.get('/healthz', (req, res) => res.type('text').send('ok'))
app.get('/api/stats', (req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({ clients: aedes.connectedClients, uptime: Math.round(process.uptime()) })
})
app.use('/vendor', express.static(path.join(__dirname, 'node_modules', 'mqtt', 'dist'), { maxAge: '7d' }))
app.use(express.static(path.join(__dirname, 'public')))

const server = http.createServer(app)

// MQTT over WebSocket: wss://<sayt>/mqtt
const wss = new WebSocketServer({
  server,
  path: '/mqtt',
  maxPayload: 64 * 1024,
  handleProtocols: (protocols) => (protocols.has('mqtt') ? 'mqtt' : protocols.has('mqttv3.1') ? 'mqttv3.1' : false)
})

wss.on('connection', (ws, req) => {
  if (aedes.connectedClients >= MAX_CLIENTS) {
    ws.close(1013, 'Broker band')
    return
  }
  const stream = createWebSocketStream(ws)
  stream.on('error', () => {})
  aedes.handle(stream, req)
})

// Oddiy qoidalar: $SYS ga yozish taqiqlanadi, payload hajmi cheklangan
aedes.authorizePublish = (client, packet, cb) => {
  if (packet.topic.startsWith('$SYS')) return cb(new Error('$SYS topiclariga yozish mumkin emas'))
  if (packet.payload && packet.payload.length > MAX_PAYLOAD) return cb(new Error('Payload juda katta'))
  cb(null)
}

aedes.on('client', (c) => console.log(`[mqtt] ulandi: ${c.id} (jami ${aedes.connectedClients})`))
aedes.on('clientDisconnect', (c) => console.log(`[mqtt] uzildi: ${c.id} (jami ${aedes.connectedClients})`))

// Broker tayyor bo'lgandan keyingina ulanishlar qabul qilinadi
aedes.listen().then(() => server.listen(PORT, '0.0.0.0', () => {
  console.log(`MQTT dars sayti: http://localhost:${PORT}`)
  console.log(`Sinf brokeri:     ws://localhost:${PORT}/mqtt`)
}))

const stop = () => {
  wss.close()
  aedes.close(() => server.close(() => process.exit(0)))
  setTimeout(() => process.exit(0), 3000).unref()
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
