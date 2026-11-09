import { admitConsultation } from '../../workers/consultations/admission'
import type { ConsultationQuota } from '../../workers/consultations/ConsultationQuota'
export { ConsultationQuota } from '../../workers/consultations/ConsultationQuota'

type Bindings = {
  CONSULTATION_QUOTA: DurableObjectNamespace<ConsultationQuota>
}

// No AI bindings: this fixture exercises real DO/RPC/SQLite without paid model calls.
export default {
  async fetch(request: Request, env: Bindings) {
    const owner = request.headers.get('test-owner') ?? 'browser-a'
    const quota = env.CONSULTATION_QUOTA.getByName(owner)

    return admitConsultation(request, quota, async (forwarded) =>
      Response.json(
        { submissionId: 'mock-submission', payload: await forwarded.json() },
        { status: 202 },
      ),
    )
  },
}
