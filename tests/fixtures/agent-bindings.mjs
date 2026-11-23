// Offline adapters for the Flue hooks and Cloudflare storage used by prompt renders.
export const binding = { storage: {}, initialData: {}, delivery: {} }
export const defineTool = (tool) => tool
export const defineSubagent = (agent) => agent
export const useInitialData = () => binding.initialData
export const useDelivery = () => ({ body: JSON.stringify(binding.delivery) })
export const getCloudflareContext = () => ({
  storage: { sql: binding.storage },
})
export const usePersistentState = (_key, initial) => [initial, () => {}]
export const useDataWriter = () => () => {}
export const useModel = () => {}
export const useTool = () => {}
export const useSubagent = () => {}
export const useAgentFinish = () => {}
export const useResponseStart = () => {}
export const useResponseFinish = () => {}
export const observe = () => () => {}
