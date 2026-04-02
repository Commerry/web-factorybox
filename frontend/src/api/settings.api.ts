import apiClient from './client'

export interface MqttConfig {
  broker: {
    host: string
    port: number
    protocol: string
  }
  auth: {
    username: string
    password: string
    requiresAuth: boolean
  }
  topics: {
    data: string
    status: string
    command: string
  }
  qos: {
    recommended: number
    options: number[]
  }
  examples: {
    publishData: {
      topic: string
      payload: any
    }
    publishStatus: {
      topic: string
      payload: any
    }
  }
  arduinoCode: string
}

export interface HttpApiConfig {
  endpoint: string
  method: string
  headers: {
    'Content-Type': string
  }
  payload: any
  curlExample: string
  arduinoCode: string
}

export interface SensorType {
  type: string
  unit: string
  description: string
}

export const settingsApi = {
  getMqttConfig: async () => {
    const { data } = await apiClient.get<{ data: MqttConfig }>('/settings/mqtt-config')
    return data.data
  },

  getHttpApiConfig: async () => {
    const { data } = await apiClient.get<{ data: HttpApiConfig }>('/settings/http-api-config')
    return data.data
  },

  getSensorTypes: async () => {
    const { data } = await apiClient.get<{ data: SensorType[] }>('/settings/sensor-types')
    return data.data
  },
}
