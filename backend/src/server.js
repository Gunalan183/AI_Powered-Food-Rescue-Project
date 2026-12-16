import http from 'node:http'
import app from './app.js'
import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import { initSocket } from './socket.js'

const server = http.createServer(app)
initSocket(server)

connectDB().finally(() => {
  server.listen(env.port, () => {
    console.log(`Backend running on http://localhost:${env.port}`)
  })
})
