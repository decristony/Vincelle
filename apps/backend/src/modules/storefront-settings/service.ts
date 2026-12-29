import { MedusaService } from "@medusajs/framework/utils"
import StorefrontSetting from "./models/storefront-setting"
import StorefrontSettingVersion from "./models/storefront-setting-version"

class StorefrontSettingsModuleService extends MedusaService({
  StorefrontSetting,
  StorefrontSettingVersion,
}) {}

export default StorefrontSettingsModuleService
