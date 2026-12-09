/** 정비 플래그는 정확히 `on`일 때만 켜집니다. / Only the exact value `on` closes the service. */
export const isMaintenance = (mode: string | undefined) => mode === 'on'

/** 정비 중 상담 API는 모델을 부르지 않고 503을 돌려줍니다. / Consultation calls never reach a model while closed. */
export function maintenanceApiResponse(): Response {
  return Response.json(
    { error: { code: 'maintenance', message: 'maintenance' } },
    {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Retry-After': '3600' },
    },
  )
}
