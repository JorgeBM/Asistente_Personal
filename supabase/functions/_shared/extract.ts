// Extracción de tareas con Claude (solo servidor; CLAUDE.md §4.3).
import Anthropic from 'npm:@anthropic-ai/sdk@1'
import { z } from 'npm:zod@4'
import { env } from './http.ts'
import {
  buildUserPrompt,
  ExtractionSchema,
  normalizeExtraction,
  SYSTEM_PROMPT,
  type SuggestionRow,
} from './extract-model.ts'
import type { MailItem } from './mail-model.ts'
import { extractWithRules, RULES_MODEL } from './rules-model.ts'

/** Modelo configurable; por defecto el más reciente y capaz. */
export const aiModel = () => Deno.env.get('AI_MODEL') ?? 'claude-opus-5-5'

type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'
const effort = (): Effort => {
  const e = Deno.env.get('AI_EFFORT')
  return e === 'low' || e === 'high' || e === 'xhigh' || e === 'max' ? e : 'medium'
}

let client: Anthropic | null = null
const anthropic = () => (client ??= new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), maxRetries: 2 }))

const { $schema: _ignored, ...OUTPUT_SCHEMA } = z.toJSONSchema(ExtractionSchema, { target: 'draft-7' })

export interface ExtractContext {
  now: Date
  timezone: string
  userName: string | null
}

/** Sin ANTHROPIC_API_KEY se usa el extractor por reglas (gratuito, ADR 0004). */
export const usingAi = () => !!Deno.env.get('ANTHROPIC_API_KEY')

/** Devuelve las sugerencias validadas (posiblemente ninguna) y quién las generó. */
export async function extractTasks(
  mail: MailItem,
  ctx: ExtractContext,
): Promise<{ rows: SuggestionRow[]; model: string }> {
  if (!usingAi()) return { rows: extractWithRules(mail, ctx), model: RULES_MODEL }
  return { rows: await extractWithClaude(mail, ctx), model: aiModel() }
}

async function extractWithClaude(mail: MailItem, ctx: ExtractContext): Promise<SuggestionRow[]> {
  const response = await anthropic().messages.create({
    model: aiModel(),
    max_tokens: 16000,
    output_config: {
      effort: effort(),
      format: { type: 'json_schema', schema: OUTPUT_SCHEMA },
    },
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserPrompt(mail, ctx) }],
  })
  // Un rechazo o una respuesta truncada no generan sugerencias (y no reintentamos).
  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') return []
  const text = response.content.find((b) => b.type === 'text')?.text
  if (!text) return []
  try {
    return normalizeExtraction(JSON.parse(text))
  } catch {
    return []
  }
}
