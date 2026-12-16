import { io, type Socket } from 'socket.io-client'
import { API_BASE_URL, TOKEN_KEY } from './api'

export interface SocketNotification {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  relatedId?: string
  relatedModel?: string
  createdAt: string
}

export interface TaskLocationPayload {
  taskId: string
  volunteerId: string
  lat: number
  lng: number
  at: string
}

let socket: Socket | null = null

export const connectSocket = (token?: string | null) => {
  const authToken = token ?? localStorage.getItem(TOKEN_KEY)
  if (!authToken) return null
  if (socket?.connected) return socket
  if (socket) {
    socket.disconnect()
    socket = null
  }
  socket = io(API_BASE_URL, {
    auth: { token: authToken },
    transports: ['websocket', 'polling'],
  })
  return socket
}

export const disconnectSocket = () => {
  socket?.disconnect()
  socket = null
}

export const getSocket = () => socket

export const onNotification = (cb: (n: SocketNotification) => void) => {
  socket?.on('notification', cb)
  return () => {
    socket?.off('notification', cb)
  }
}

export const onTaskLocation = (cb: (p: TaskLocationPayload) => void) => {
  socket?.on('task.location', cb)
  return () => {
    socket?.off('task.location', cb)
  }
}

export const emitLocationUpdate = (taskId: string, lat: number, lng: number) => {
  socket?.emit('location:update', { taskId, lat, lng })
}
