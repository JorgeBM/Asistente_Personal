import { backend } from '@/lib/supabase/client'
import * as mock from './tasks.mock'
import * as remote from './tasks.remote'

/** Implementación activa; `typeof mock` obliga a que ambas tengan la misma firma. */
const impl: typeof mock = backend === 'supabase' ? remote : mock
export const { listTasks, insertTask, updateTask } = impl
