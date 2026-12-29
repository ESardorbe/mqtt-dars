# MQTT protokoli — interaktiv dars

"Real vaqt tizimlari" fani uchun MQTT bo'yicha dars sayti. Unda bir nechta qism bor:

- **Nazariya:** muammo, ta'rif, tarix, komponentlar, topic va wildcard, QoS 0/1/2, retained, LWT, sessiya, Keep Alive, 3.1.1 va 5.0, xavfsizlik, protokollar taqqoslanishi, Mosquitto demo, test.
- **Laboratoriya:** brauzer ichidagi broker emulyatori. Har bir paket MQTT 3.1.1 baytlariga kodlanadi, tarmoq yo'qotishi va kechikishini sozlash mumkin.
- **Jonli ulanish:** sayt o'zida haqiqiy MQTT broker (aedes) ishlatadi. Unga WebSocket orqali `wss://<domen>/mqtt` manzilidan ulaniladi, shuning uchun guruhdagi hamma bitta brokerga ulanadi.
- **Dars rejimi:** bo'limlar slayd kabi ko'rsatiladi (← / → tugmalari, Esc bilan chiqiladi).

## Lokal ishga tushirish

```bash
npm install
npm start
# http://localhost:3000   — sayt
# ws://localhost:3000/mqtt — sinf brokeri
```

Node.js 22.19 yoki undan yangi versiya kerak. Tekshirish: `npm test` (serverni ko'taradi va haqiqiy MQTT mijozlari bilan ulanadi).

## Render

`render.yaml` tayyor: Node web service, `npm ci` va `node server.js`, health check `/healthz`.
Bepul tarifda server 15 daqiqa ishlatilmasa "uxlaydi". Shuning uchun darsdan oldin saytni bir marta ochib qo'ying.

## Sinf brokeriga boshqa dasturlardan ulanish

| Dastur | Sozlama |
|---|---|
| MQTTX | Host `wss://<domen>`, Port `443`, Path `/mqtt` |
| mqtt.js | `mqtt.connect('wss://<domen>/mqtt')` |

Broker ochiq va parolsiz, u faqat o'quv maqsadida ishlatiladi. Payload hajmi 2 KB bilan cheklangan, `$SYS` topiclariga yozish taqiqlangan.

Urganch davlat universiteti · Dasturiy injiniring · DI 941-23
