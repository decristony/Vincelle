import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { STOREFRONT_SETTINGS_MODULE } from "../modules/storefront-settings"
import type StorefrontSettingsModuleService from "../modules/storefront-settings/service"

export const APPEARANCE_PUBLISHED_EVENT = "storefront.appearance.published"
/** Quantas publicações antigas guardar para "voltar versão". */
export const KEEP_VERSIONS = 30

type Patch = {
  key: string
  draft?: Record<string, unknown> | null
  published?: Record<string, unknown> | null
  version?: number
  published_at?: Date | null
  updated_by?: string | null
}

/** Cria ou altera uma configuração. Compensação: volta ao estado anterior (ou apaga, se era nova). */
const upsertStorefrontSettingStep = createStep(
  "upsert-storefront-setting",
  async (input: Patch, { container }) => {
    const service: StorefrontSettingsModuleService = container.resolve(STOREFRONT_SETTINGS_MODULE)
    const [before] = await service.listStorefrontSettings({ key: input.key })
    const data = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined))
    const saved = before
      ? await service.updateStorefrontSettings({ id: before.id, ...data })
      : await service.createStorefrontSettings(data as Patch)
    return new StepResponse(saved, before ? { before } : { createdId: saved.id })
  },
  async (prev, { container }) => {
    if (!prev) return
    const service: StorefrontSettingsModuleService = container.resolve(STOREFRONT_SETTINGS_MODULE)
    if ("createdId" in prev && prev.createdId) await service.deleteStorefrontSettings(prev.createdId)
    if ("before" in prev && prev.before) {
      const b = prev.before
      await service.updateStorefrontSettings({
        id: b.id,
        draft: b.draft,
        published: b.published,
        version: b.version,
        published_at: b.published_at,
        updated_by: b.updated_by,
      })
    }
  }
)

/** Guarda o rascunho (ou o manifesto do tema). */
export const saveStorefrontSettingWorkflow = createWorkflow("save-storefront-setting", (input: Patch) => {
  return new WorkflowResponse(upsertStorefrontSettingStep(input))
})

type PublishInput = { key: string; data: Record<string, unknown>; version: number; actor: string | null }

/** Registra a versão publicada no histórico e apaga as muito antigas. Compensação: remove o registro. */
const recordStorefrontVersionStep = createStep(
  "record-storefront-version",
  async (input: PublishInput, { container }) => {
    const service: StorefrontSettingsModuleService = container.resolve(STOREFRONT_SETTINGS_MODULE)
    const created = await service.createStorefrontSettingVersions({
      key: input.key,
      version: input.version,
      data: input.data,
      published_by: input.actor,
    })
    const old = await service.listStorefrontSettingVersions(
      { key: input.key, version: { $lte: input.version - KEEP_VERSIONS } },
      { select: ["id"] }
    )
    if (old.length) await service.deleteStorefrontSettingVersions(old.map((o) => o.id))
    return new StepResponse(created, created.id)
  },
  async (id, { container }) => {
    if (!id) return
    const service: StorefrontSettingsModuleService = container.resolve(STOREFRONT_SETTINGS_MODULE)
    await service.deleteStorefrontSettingVersions(id)
  }
)

/** Publica: rascunho vira a versão no ar, entra no histórico e a loja é avisada para atualizar. */
export const publishStorefrontSettingWorkflow = createWorkflow("publish-storefront-setting", (input: PublishInput) => {
  const patch = transform({ input }, ({ input }) => ({
    key: input.key,
    published: input.data,
    version: input.version,
    published_at: new Date(),
    updated_by: input.actor,
  }))
  const saved = upsertStorefrontSettingStep(patch)
  recordStorefrontVersionStep(input)
  emitEventStep({ eventName: APPEARANCE_PUBLISHED_EVENT, data: { key: input.key, version: input.version } })
  return new WorkflowResponse(saved)
})
