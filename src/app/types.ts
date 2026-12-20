import type { WorkData } from '../features/work/WorkHub'
import type { Books } from '../features/finance/FinanceView'
import type { HR } from '../features/people/PeopleView'
import type { Ops } from '../features/operations/OperationsView'
import type { HiringData } from '../features/recruitment/Hiring'
export type Person = {
  finance: number
  id: number
  name: string
  email: string
  role: string
  branch: number
  active: number
}
export type State = {
  hasRecovery: boolean
  work: WorkData
  finance: Books | null
  hr: HR
  ops: Ops
  hiring: HiringData
  setup?: boolean
  user?: Person
  company: string
  branches: { id: number; name: string }[]
  users: Person[]
  audit: { id: number; actor: string; event: string; time: string }[]
}
