import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Button, Input, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type { RichNode } from "../../../lib/storefront-api"
import { t } from "../../../lib/i18n"

const CSS = `
.sf-rich .ProseMirror{min-height:7rem;outline:none;padding:.75rem;line-height:1.55}
.sf-rich .ProseMirror p{margin:0 0 .6rem}
.sf-rich .ProseMirror h2{font-size:1.15rem;font-weight:600;margin:.4rem 0 .5rem}
.sf-rich .ProseMirror h3{font-size:1rem;font-weight:600;margin:.4rem 0 .5rem}
.sf-rich .ProseMirror ul{list-style:disc;padding-left:1.4rem;margin:0 0 .6rem}
.sf-rich .ProseMirror ol{list-style:decimal;padding-left:1.4rem;margin:0 0 .6rem}
.sf-rich .ProseMirror a{color:var(--fg-interactive);text-decoration:underline}
`

/**
 * Editor de texto para quem não sabe HTML: negrito, itálico, títulos, listas e links.
 * Guarda um documento estruturado; o servidor confere de novo o que é permitido.
 */
export function RichEditor({ value, onChange, label }: { value: RichNode; onChange: (v: RichNode) => void; label: string }) {
  const [linkOpen, setLinkOpen] = useState(false)
  const [href, setHref] = useState("")
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        blockquote: false,
        strike: false,
        underline: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, protocols: ["mailto", "tel"] },
      }),
    ],
    content: value as never,
    editorProps: { attributes: { "aria-label": label, class: "txt-small" } },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichNode),
  })

  // Conteúdo trocado por fora (restaurar versão, descartar): recarrega o editor
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) {
      editor.commands.setContent(value as never, { emitUpdate: false })
    }
  }, [editor, value])

  if (!editor) return null
  const btn = (name: string, active: boolean, run: () => void, title: string) => (
    <Button type="button" size="small" variant={active ? "secondary" : "transparent"} onClick={run} title={title} aria-pressed={active}>
      {name}
    </Button>
  )

  return (
    <div className="sf-rich shadow-borders-base bg-ui-bg-field rounded-md">
      <style>{CSS}</style>
      <div className="border-ui-border-base flex flex-wrap items-center gap-1 border-b p-1" role="toolbar" aria-label={t("Formatação: {0}", label)}>
        {btn(t("N"), editor.isActive("bold"), () => editor.chain().focus().toggleBold().run(), t("Negrito"))}
        {btn("I", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run(), t("Itálico"))}
        {btn(t("Título"), editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), t("Título"))}
        {btn(t("Subtítulo"), editor.isActive("heading", { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), t("Subtítulo"))}
        {btn(t("• Lista"), editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run(), t("Lista"))}
        {btn(t("1. Lista"), editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run(), t("Lista numerada"))}
        {btn("Link", editor.isActive("link"), () => {
          setHref((editor.getAttributes("link").href as string) ?? "")
          setLinkOpen((o) => !o)
        }, t("Link"))}
      </div>
      {linkOpen && (
        <div className="border-ui-border-base flex flex-wrap items-center gap-2 border-b p-2">
          <Text size="xsmall" className="text-ui-fg-subtle">
            {t("Selecione o texto e informe o endereço:")}
          </Text>
          <Input size="small" className="w-72" placeholder={t("https://... ou /pagina")} value={href} onChange={(e) => setHref(e.target.value)} />
          <Button
            size="small"
            type="button"
            onClick={() => {
              const v = href.trim()
              if (v) editor.chain().focus().extendMarkRange("link").setLink({ href: v }).run()
              else editor.chain().focus().extendMarkRange("link").unsetLink().run()
              setLinkOpen(false)
            }}
          >
            {t("Aplicar")}
          </Button>
          <Button size="small" type="button" variant="transparent" onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run()
            setLinkOpen(false)
          }}>
            {t("Remover link")}
          </Button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  )
}
