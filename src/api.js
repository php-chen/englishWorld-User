import axios from 'axios'

const apiClient = axios.create({
  baseURL: 'https://api.example.com',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.request.use(
  (config) => {
    console.log('Request sent:', config.url)
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

apiClient.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    console.error('API Error:', error.message)
    return Promise.reject(error)
  }
)

export const fetchData = async () => {
  try {
    const response = await apiClient.get('/data')
    return response
  } catch (error) {
    console.error('Error fetching data:', error)
    throw error
  }
}

export default apiClient
