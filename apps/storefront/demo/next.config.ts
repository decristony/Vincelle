import path from "node:path"
import type { NextConfig } from "next"
import { deviceSizes, imageSizes } from "./larguras.ts"

const config: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: true,
  images: { loader: "custom", loaderFile: "./carregador-de-fotos.ts", deviceSizes, imageSizes },
  turbopack: { root: path.resolve(process.cwd(), "../../..") },
}

export default config
