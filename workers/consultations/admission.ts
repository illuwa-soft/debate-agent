import { createHash } from 'node:crypto'
import type { ConsultationInput, Reservation } from './ledger.ts'

type Quota = {
  reserve(input: ConsultationInput): Promise<Reservation>
  accept(id: string): Promise<void>
  reject(id: string): Promise<void>
}

/** 실행 전 상담을 예약하고 확실한 거절만 환불합니다. / Reserves before dispatch, retaining uncertain admissions for safe replay. */
export async function admitConsultation(
  request: Request,
  quota: Quota,
  forward: (request: Request) => Promise<Response>,
): Promise<Response> {
  const body = (await request.json()) as Record<string, unknown>

  if (
    body.kind !== 'user' ||
    typeof body.body !== 'string' ||
    !body.body.trim() ||
    body.body.trim().length > 2000
  )
    return Response.json(
      { error: { message: '1~2000자의 고민을 입력해 주세요.' } },
      { status: 400 },
    )
  const id = new URL(request.url).pathname.split('/').at(-1)!
  const message = body.body.trim()
  // Only text consultations are admitted. Client-chosen keys/extra fields cannot create extra submissions.
  const canonical: Record<string, unknown> = {
    kind: 'user',
    body: message,
    idempotencyKey: 'consultation',
  }

  if (typeof body.uid === 'string') canonical.uid = body.uid

  if (body.initialData) canonical.initialData = body.initialData
  const payload = JSON.stringify(canonical)
  const reservation = await quota.reserve({
    id,
    fingerprint: createHash('sha256').update(message).digest('hex'),
    payload,
  })

  if (reservation.status === 'conflict')
    return Response.json(
      {
        error: {
          code: 'consultation_conflict',
          message: '다른 고민은 새 상담으로 제출해 주세요.',
        },
      },
      { status: 409 },
    )

  if (reservation.status === 'limited')
    return Response.json(
      {
        error: {
          code: 'consultation_limit',
          message: '1시간에 상담 2건까지 이용할 수 있어요.',
          retryAt: reservation.retryAt,
        },
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(
            Math.max(
              1,
              Math.ceil((Date.parse(reservation.retryAt) - Date.now()) / 1000),
            ),
          ),
        },
      },
    )

  const headers = new Headers(request.headers)
  headers.delete('content-length')
  const response = await forward(
    new Request(request.url, {
      method: 'POST',
      headers,
      body: reservation.payload,
    }),
  )

  if (response.status === 202) {
    await quota.accept(id)

    return response
  }

  if (response.status >= 400 && response.status < 500) await quota.reject(id)

  // Transport errors and 5xx can occur after acceptance. Keep the reservation and stable payload.
  return response
}
