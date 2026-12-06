import { backend } from '@/lib/supabase/client'
import * as mock from './settings.mock'
import * as remote from './settings.remote'

const impl: typeof mock = backend === 'supabase' ? remote : mock
export const {
  getProfile,
  updateProfile,
  listProjects,
  createProject,
  updateProject,
  deleteProject,
  listCalendarSources,
  updateCalendarSource,
  listRules,
  updateRule,
  seedDemoData,
  simulateIncomingEmail,
  setSimulatedFailure,
  getSimulatedFailure,
} = impl
