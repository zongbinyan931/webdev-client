"use client";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { IconType } from "react-icons";
import { FaBold, FaCode, FaItalic, FaLink, FaListOl, FaListUl, FaQuoteRight, FaRedo, FaStrikethrough, FaUnderline, FaUndo } from "react-icons/fa";
import { LuHeading } from "react-icons/lu";

type Tool = { label: string; icon: IconType; active?: (e: Editor) => boolean; run: (e: Editor) => void; enabled?: (e: Editor) => boolean };
const TOOLS: Tool[] = [
  { label: "Bold", icon: FaBold, active: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  { label: "Italic", icon: FaItalic, active: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  { label: "Underline", icon: FaUnderline, active: (e) => e.isActive("underline"), run: (e) => e.chain().focus().toggleUnderline().run() },
  { label: "Strikethrough", icon: FaStrikethrough, active: (e) => e.isActive("strike"), run: (e) => e.chain().focus().toggleStrike().run() },
  { label: "Heading", icon: LuHeading, active: (e) => e.isActive("heading", { level: 3 }), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: "Bulleted list", icon: FaListUl, active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: "Numbered list", icon: FaListOl, active: (e) => e.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
  { label: "Quote", icon: FaQuoteRight, active: (e) => e.isActive("blockquote"), run: (e) => e.chain().focus().toggleBlockquote().run() },
  { label: "Code block", icon: FaCode, active: (e) => e.isActive("codeBlock"), run: (e) => e.chain().focus().toggleCodeBlock().run() },
  {
    label: "Link", icon: FaLink, active: (e) => e.isActive("link"),
    run: (e) => {
      const previous = e.getAttributes("link").href as string | undefined;
      const href = window.prompt("Link address (leave empty to remove the link)", previous ?? "https://");
      if (href === null) return;
      if (!href.trim()) e.chain().focus().extendMarkRange("link").unsetLink().run();
      else e.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
    },
  },
  { label: "Undo", icon: FaUndo, run: (e) => e.chain().focus().undo().run(), enabled: (e) => e.can().undo() },
  { label: "Redo", icon: FaRedo, run: (e) => e.chain().focus().redo().run(), enabled: (e) => e.can().redo() },
];

/** WYSIWYG HTML editor. The initial value is read once; remount it with a new key to reset its content. */
export default function RichTextEditor({ id, label, value, onChange }: {
  id: string; label: string; value: string; onChange: (html: string) => void;
}) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, defaultProtocol: "https" } })],
    content: value,
    immediatelyRender: false,
    editorProps: { attributes: { id, role: "textbox", "aria-multiline": "true", "aria-label": label, class: "wd-rich-text wd-rte-content" } },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });
  const state = useEditorState({
    editor,
    selector: ({ editor }) => editor ? TOOLS.map((t) => ({ active: t.active?.(editor) ?? false, enabled: t.enabled?.(editor) ?? true })) : null,
  });
  return (
    <div className="wd-rte overflow-hidden rounded border border-neutral-300 bg-white">
      <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap gap-1 border-b border-neutral-200 bg-neutral-50 p-1">
        {TOOLS.map((tool, i) => (
          <button key={tool.label} type="button" title={tool.label} aria-label={tool.label}
            aria-pressed={tool.active ? state?.[i]?.active ?? false : undefined}
            disabled={!editor || state?.[i]?.enabled === false}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor && tool.run(editor)}
            className={`rounded border-0 px-2 py-1 text-sm disabled:opacity-40 ${state?.[i]?.active ? "bg-neutral-300" : "bg-transparent hover:bg-neutral-200"}`}>
            <tool.icon aria-hidden />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

/** Renders HTML that the server sanitized when the quiz was saved. */
export function RichText({ html, className = "" }: { html: string; className?: string }) {
  return html ? <div className={`wd-rich-text ${className}`} dangerouslySetInnerHTML={{ __html: html }} /> : null;
}
