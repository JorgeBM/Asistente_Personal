import { backend } from '@/lib/supabase/client'
import * as mock from './planning.mock'
import * as remote from './planning.remote'

const impl: typeof mock = backend === 'supabase' ? remote : mock
export const { listGoals, insertGoal, listMilestones, updateMilestone } = impl
