import { createAgentRouter } from '@flue/runtime/routing'
import { Hono } from 'hono'
import { createRequestHandler, RouterContextProvider } from 'react-router'
import { maintenanceContext } from '../app/load-context'
import { Debate } from './agents/debate'
import { anonymousVisitor, type VisitorEnv } from './identity/anonymousVisitor'
import { clientNetworkId, prepareDebateRequest } from './identity/debateRequest'
import { admitConsultation } from './consultations/admission'
import {
  isMaintenance,
  maintenanceApiResponse,
} from './maintenance/maintenance'
import type { ConsultationQuota } from './consultations/ConsultationQuota'

type Bindings = Omit<Env, 'CONSULTATION_QUOTA'> & {
  CONSULTATION_QUOTA: DurableObjectNamespace<ConsultationQuota>
}
const app = new Hono<{
  Bindings: Bindings
  Variables: VisitorEnv['Variables']
}>()
const agentApp = new Hono<{ Bindings: Env }>()

agentApp.route('/agents/debate', createAgentRouter(Debate))
app.use('/agents/*', async (c, next) => {
  if (isMaintenance(c.env.MAINTENANCE_MODE)) return maintenanceApiResponse()
  await next()
})
app.use('/agents/debate/*', anonymousVisitor)
app.all('/agents/debate/*', async (c) => {
  const request = await prepareDebateRequest(c.req.raw, {
    anonymous_id: c.get('anonymousId'),
    network_id: clientNetworkId(c.req.raw, c.env.VISITOR_ID_SECRET),
  })

  const forward = (next: Request) =>
    Promise.resolve(agentApp.fetch(next, c.env, c.executionCtx))

  if (
    request.method === 'POST' &&
    /^\/agents\/debate\/[^/]+$/.test(new URL(request.url).pathname)
  ) {
    const quota = c.env.CONSULTATION_QUOTA.getByName(c.get('anonymousId'))

    return admitConsultation(request, quota, forward)
  }

  return forward(request)
})

const requestHandler = createRequestHandler(
  () => import('virtual:react-router/server-build'),
  import.meta.env.MODE,
)

app.all('*', (c) => {
  const context = new RouterContextProvider()
  context.set(maintenanceContext, isMaintenance(c.env.MAINTENANCE_MODE))

  return requestHandler(c.req.raw, context)
})

export default app
