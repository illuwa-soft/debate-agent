import { DurableObject } from 'cloudflare:workers'
import { ConsultationLedger, type ConsultationInput } from './ledger'

/** 브라우저별로 하나인 접수 원장입니다. / One durable admission ledger per anonymous browser. */
export class ConsultationQuota extends DurableObject<Env> {
  private ledger = new ConsultationLedger(this.ctx.storage.sql)

  reserve(input: ConsultationInput) {
    return this.ledger.reserve(input)
  }

  accept(id: string) {
    this.ledger.accept(id)
  }

  reject(id: string) {
    this.ledger.reject(id)
  }
}
