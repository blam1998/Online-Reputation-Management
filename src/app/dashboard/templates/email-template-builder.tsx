"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import styles from "./email-template-builder.module.css";

type Align = "left" | "center" | "right";
type LeafType = "text" | "image" | "button" | "icon";
type PaletteBlockType = LeafType | "columns";

type CopyStatus = "idle" | "copied" | "error";

interface TextContent {
  type: "text";
  text: string;
  align: Align;
  color: string;
  fontSize: number;
}

interface ImageContent {
  type: "image";
  src: string;
  alt: string;
  href: string;
  borderRadius: number;
}

interface ButtonContent {
  type: "button";
  text: string;
  href: string;
  bgColor: string;
  textColor: string;
  radius: number;
  align: Align;
}

interface IconContent {
  type: "icon";
  symbol: string;
  label: string;
  href: string;
  color: string;
  bgColor: string;
  size: number;
  align: Align;
}

type Content = TextContent | ImageContent | ButtonContent | IconContent;
type LeafBlock = { id: string } & Content;

interface ColumnsBlock {
  id: string;
  type: "columns";
  gap: number;
  left: Content;
  right: Content;
}

type Block = LeafBlock | ColumnsBlock;

const VARIABLE_TOKENS = ["{{customer_name}}", "{{employee_name}}", "{{review_link}}", "{{company_name}}"];

const PALETTE: Array<{ type: PaletteBlockType; label: string; description: string }> = [
  { type: "text", label: "Text", description: "Headlines and body copy with token support." },
  { type: "image", label: "Image", description: "Hero or section images that automatically fit width." },
  { type: "button", label: "Button", description: "CTA button with custom text, color, and destination URL." },
  { type: "icon", label: "Icon Link", description: "Clickable icon-like badge for social/site links." },
  { type: "columns", label: "2 Columns", description: "Elementor-style row with two side-by-side containers." },
];

function makeId() {
  return `blk_${Math.random().toString(36).slice(2, 10)}`;
}

function createContent(type: LeafType): Content {
  if (type === "text") {
    return {
      type: "text",
      text: "Your content goes here...",
      align: "left",
      color: "#101928",
      fontSize: 16,
    };
  }

  if (type === "image") {
    return {
      type: "image",
      src: "https://placehold.co/1200x600/png",
      alt: "Template image",
      href: "",
      borderRadius: 8,
    };
  }

  if (type === "button") {
    return {
      type: "button",
      text: "Click here",
      href: "https://example.com",
      bgColor: "#3c66ff",
      textColor: "#ffffff",
      radius: 8,
      align: "left",
    };
  }

  return {
    type: "icon",
    symbol: "★",
    label: "Icon link",
    href: "https://example.com",
    color: "#ffffff",
    bgColor: "#3c66ff",
    size: 38,
    align: "left",
  };
}

function createLeafBlock(type: LeafType): LeafBlock {
  return {
    id: makeId(),
    ...createContent(type),
  };
}

function createColumnsBlock(): ColumnsBlock {
  return {
    id: makeId(),
    type: "columns",
    gap: 16,
    left: createContent("image"),
    right: createContent("text"),
  };
}

function createBlock(type: PaletteBlockType): Block {
  if (type === "columns") {
    return createColumnsBlock();
  }

  return createLeafBlock(type);
}

function isColumnsBlock(block: Block): block is ColumnsBlock {
  return block.type === "columns";
}

function createStarterBlocks(): Block[] {
  return [
    {
      id: makeId(),
      type: "text",
      text: "Hi {{customer_name}},\n\nThanks for choosing {{company_name}}. We would love your feedback.",
      align: "left",
      color: "#101928",
      fontSize: 16,
    },
    {
      id: makeId(),
      type: "image",
      src: "https://placehold.co/1200x500/png?text=Your+Hero+Image",
      alt: "Hero image",
      href: "",
      borderRadius: 12,
    },
    {
      id: makeId(),
      type: "columns",
      gap: 16,
      left: {
        type: "image",
        src: "https://placehold.co/600x600/png?text=Left+Column",
        alt: "Left column image",
        href: "",
        borderRadius: 8,
      },
      right: {
        type: "button",
        text: "Meet {{employee_name}}",
        href: "https://example.com/team",
        bgColor: "#3c66ff",
        textColor: "#ffffff",
        radius: 8,
        align: "center",
      },
    },
    {
      id: makeId(),
      type: "button",
      text: "Leave a review",
      href: "{{review_link}}",
      bgColor: "#3c66ff",
      textColor: "#ffffff",
      radius: 8,
      align: "center",
    },
  ];
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(value: string) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

function renderContentHtml(content: Content): string {
  if (content.type === "text") {
    const safeText = escapeHtml(content.text).replace(/\n/g, "<br>");
    const fontSize = Math.max(12, Math.min(content.fontSize, 40));
    return `<div style="text-align:${content.align};color:${escapeAttribute(content.color)};font-family:Arial,sans-serif;font-size:${fontSize}px;line-height:1.45;">${safeText}</div>`;
  }

  if (content.type === "image") {
    const image = `<img src="${escapeAttribute(content.src)}" alt="${escapeAttribute(content.alt)}" style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:${Math.max(0, content.borderRadius)}px;">`;
    const href = content.href.trim();
    if (href) {
      return `<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer">${image}</a>`;
    }
    return image;
  }

  if (content.type === "button") {
    const inner = `<span style="display:inline-block;background:${escapeAttribute(content.bgColor)};color:${escapeAttribute(content.textColor)};padding:10px 18px;border-radius:${Math.max(0, content.radius)}px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;">${escapeHtml(content.text)}</span>`;
    const href = content.href.trim();
    const linked = href
      ? `<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${inner}</a>`
      : inner;
    return `<div style="text-align:${content.align};">${linked}</div>`;
  }

  const href = content.href.trim();
  const icon = `<span style="display:inline-flex;align-items:center;justify-content:center;width:${Math.max(20, content.size)}px;height:${Math.max(20, content.size)}px;border-radius:999px;background:${escapeAttribute(content.bgColor)};color:${escapeAttribute(content.color)};font-size:${Math.round(Math.max(20, content.size) * 0.45)}px;font-family:Arial,sans-serif;">${escapeHtml(content.symbol)}</span>`;
  const labeled = `${icon}<span style="font-family:Arial,sans-serif;font-size:13px;color:#101928;">${escapeHtml(content.label)}</span>`;
  const contentHtml = `<span style="display:inline-flex;align-items:center;gap:8px;">${labeled}</span>`;
  const linked = href
    ? `<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${contentHtml}</a>`
    : contentHtml;
  return `<div style="text-align:${content.align};">${linked}</div>`;
}

function renderBlockHtml(block: Block): string {
  if (!isColumnsBlock(block)) {
    return renderContentHtml(block);
  }

  const safeGap = Math.max(0, block.gap);
  const halfGap = safeGap / 2;
  return [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">`,
    "<tr>",
    `<td width="50%" valign="top" style="padding-right:${halfGap}px;">${renderContentHtml(block.left)}</td>`,
    `<td width="50%" valign="top" style="padding-left:${halfGap}px;">${renderContentHtml(block.right)}</td>`,
    "</tr>",
    "</table>",
  ].join("");
}

function buildEmailHtml(blocks: Block[]) {
  const rows = blocks
    .map((block) => `<tr><td style="padding:10px 0;">${renderBlockHtml(block)}</td></tr>`)
    .join("");

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    "<title>Email Template</title>",
    "</head>",
    '<body style="margin:0;padding:0;background:#eef4ff;">',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#eef4ff;">',
    "<tr>",
    '<td align="center" style="padding:24px 12px;">',
    '<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:640px;background:#ffffff;border:1px solid #d9e0ea;border-radius:10px;">',
    `<tr><td style="padding:20px;">${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table>` : ""}</td></tr>`,
    "</table>",
    "</td>",
    "</tr>",
    "</table>",
    "</body>",
    "</html>",
  ].join("");
}

function contentLabel(content: Content) {
  if (content.type === "text") return "Text";
  if (content.type === "image") return "Image";
  if (content.type === "button") return "Button";
  return "Icon link";
}

function blockLabel(block: Block) {
  if (block.type === "columns") {
    return "2 Columns";
  }
  return contentLabel(block);
}

function clampNumber(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

export function EmailTemplateBuilder() {
  const [blocks, setBlocks] = useState<Block[]>(() => createStarterBlocks());
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [dragPaletteType, setDragPaletteType] = useState<PaletteBlockType | null>(null);
  const [dragBlockId, setDragBlockId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [tokenStatus, setTokenStatus] = useState<string | null>(null);

  const selectedBlock = blocks.find((block) => block.id === selectedBlockId) ?? blocks[0] ?? null;
  const emailHtml = useMemo(() => buildEmailHtml(blocks), [blocks]);

  function updateBlockById(id: string, updater: (block: Block) => Block) {
    setBlocks((previous) => previous.map((block) => (block.id === id ? updater(block) : block)));
  }

  function updateSelectedBlock(updater: (block: Block) => Block) {
    if (!selectedBlock) {
      return;
    }

    updateBlockById(selectedBlock.id, updater);
  }

  function updateSelectedLeaf(updater: (block: LeafBlock) => LeafBlock) {
    updateSelectedBlock((block) => {
      if (isColumnsBlock(block)) {
        return block;
      }
      return updater(block);
    });
  }

  function updateSelectedColumns(updater: (block: ColumnsBlock) => ColumnsBlock) {
    updateSelectedBlock((block) => {
      if (!isColumnsBlock(block)) {
        return block;
      }
      return updater(block);
    });
  }

  function updateColumnSide(side: "left" | "right", updater: (content: Content) => Content) {
    updateSelectedColumns((block) => {
      if (side === "left") {
        return { ...block, left: updater(block.left) };
      }
      return { ...block, right: updater(block.right) };
    });
  }

  function addBlock(type: PaletteBlockType) {
    const block = createBlock(type);
    setBlocks((previous) => [...previous, block]);
    setSelectedBlockId(block.id);
  }

  function resetToStarter() {
    const starterBlocks = createStarterBlocks();
    setBlocks(starterBlocks);
    setSelectedBlockId(starterBlocks[0]?.id ?? null);
  }

  function clearCanvas() {
    setBlocks([]);
    setSelectedBlockId(null);
  }

  function moveSelected(offset: -1 | 1) {
    if (!selectedBlock) {
      return;
    }

    setBlocks((previous) => {
      const fromIndex = previous.findIndex((block) => block.id === selectedBlock.id);
      if (fromIndex === -1) {
        return previous;
      }

      const targetIndex = fromIndex + offset;
      if (targetIndex < 0 || targetIndex >= previous.length) {
        return previous;
      }

      const next = [...previous];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function deleteSelected() {
    if (!selectedBlock) {
      return;
    }

    setBlocks((previous) => previous.filter((block) => block.id !== selectedBlock.id));
    setSelectedBlockId(null);
  }

  function handleDropAt(index: number) {
    if (!dragPaletteType && !dragBlockId) {
      return;
    }

    let insertedId: string | null = null;

    setBlocks((previous) => {
      if (dragPaletteType) {
        const created = createBlock(dragPaletteType);
        insertedId = created.id;
        const next = [...previous];
        next.splice(index, 0, created);
        return next;
      }

      if (!dragBlockId) {
        return previous;
      }

      const fromIndex = previous.findIndex((block) => block.id === dragBlockId);
      if (fromIndex < 0) {
        return previous;
      }

      const next = [...previous];
      const [moved] = next.splice(fromIndex, 1);
      const normalizedIndex = fromIndex < index ? index - 1 : index;
      next.splice(normalizedIndex, 0, moved);
      return next;
    });

    if (insertedId) {
      setSelectedBlockId(insertedId);
    } else if (dragBlockId) {
      setSelectedBlockId(dragBlockId);
    }

    setDragPaletteType(null);
    setDragBlockId(null);
    setDropIndex(null);
  }

  async function copyTemplateHtml() {
    try {
      await navigator.clipboard.writeText(emailHtml);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  }

  async function copyToken(token: string) {
    try {
      await navigator.clipboard.writeText(token);
      setTokenStatus(`${token} copied`);
    } catch {
      setTokenStatus(`Could not copy ${token}`);
    }
  }

  function renderPreviewContent(content: Content) {
    if (content.type === "text") {
      return (
        <div
          className={styles.previewText}
          style={{
            textAlign: content.align,
            color: content.color,
            fontSize: `${clampNumber(content.fontSize, 12, 40)}px`,
          }}
        >
          {content.text}
        </div>
      );
    }

    if (content.type === "image") {
      const image = (
        <img
          className={styles.previewImage}
          src={content.src}
          alt={content.alt || "Template image"}
          style={{ borderRadius: `${Math.max(0, content.borderRadius)}px` }}
        />
      );

      return content.href.trim() ? (
        <a href={content.href.trim()} target="_blank" rel="noreferrer">
          {image}
        </a>
      ) : (
        image
      );
    }

    if (content.type === "button") {
      const button = (
        <span
          style={{
            display: "inline-block",
            background: content.bgColor,
            color: content.textColor,
            padding: "10px 18px",
            borderRadius: `${Math.max(0, content.radius)}px`,
            fontWeight: 700,
            fontSize: "14px",
          }}
        >
          {content.text}
        </span>
      );

      return (
        <div style={{ textAlign: content.align }}>
          {content.href.trim() ? (
            <a href={content.href.trim()} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
              {button}
            </a>
          ) : (
            button
          )}
        </div>
      );
    }

    const icon = (
      <span
        style={{
          display: "inline-flex",
          width: `${Math.max(20, content.size)}px`,
          height: `${Math.max(20, content.size)}px`,
          borderRadius: "999px",
          alignItems: "center",
          justifyContent: "center",
          background: content.bgColor,
          color: content.color,
          fontSize: `${Math.round(Math.max(20, content.size) * 0.45)}px`,
          lineHeight: 1,
        }}
      >
        {content.symbol}
      </span>
    );

    const body = (
      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
        {icon}
        <span style={{ fontSize: "13px" }}>{content.label}</span>
      </span>
    );

    return (
      <div style={{ textAlign: content.align }}>
        {content.href.trim() ? (
          <a href={content.href.trim()} target="_blank" rel="noreferrer" style={{ textDecoration: "none", color: "inherit" }}>
            {body}
          </a>
        ) : (
          body
        )}
      </div>
    );
  }

  function renderBlockPreview(block: Block) {
    if (!isColumnsBlock(block)) {
      return renderPreviewContent(block);
    }

    return (
      <div className={styles.previewColumns} style={{ gap: `${Math.max(0, block.gap)}px` }}>
        <div>{renderPreviewContent(block.left)}</div>
        <div>{renderPreviewContent(block.right)}</div>
      </div>
    );
  }

  function renderContentEditor(content: Content, onChange: (next: Content) => void) {
    if (content.type === "text") {
      return (
        <>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Text</label>
            <textarea
              className={styles.textArea}
              value={content.text}
              onChange={(event) => onChange({ ...content, text: event.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Alignment</label>
            <select
              className={styles.select}
              value={content.align}
              onChange={(event) => onChange({ ...content, align: event.target.value as Align })}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>

          <div className={styles.colorRow}>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Text color</label>
              <input
                className={styles.colorInput}
                type="color"
                value={content.color}
                onChange={(event) => onChange({ ...content, color: event.target.value })}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Font size (px)</label>
              <input
                className={styles.numberInput}
                type="number"
                min={12}
                max={40}
                value={content.fontSize}
                onChange={(event) =>
                  onChange({
                    ...content,
                    fontSize: clampNumber(Number(event.target.value) || 16, 12, 40),
                  })
                }
              />
            </div>
          </div>
        </>
      );
    }

    if (content.type === "image") {
      return (
        <>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Image URL</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.src}
              onChange={(event) => onChange({ ...content, src: event.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Alt text</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.alt}
              onChange={(event) => onChange({ ...content, alt: event.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Link URL (optional)</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.href}
              onChange={(event) => onChange({ ...content, href: event.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Corner radius (px)</label>
            <input
              className={styles.numberInput}
              type="number"
              min={0}
              max={24}
              value={content.borderRadius}
              onChange={(event) =>
                onChange({
                  ...content,
                  borderRadius: clampNumber(Number(event.target.value) || 0, 0, 24),
                })
              }
            />
          </div>
        </>
      );
    }

    if (content.type === "button") {
      return (
        <>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Button text</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.text}
              onChange={(event) => onChange({ ...content, text: event.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Button link</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.href}
              onChange={(event) => onChange({ ...content, href: event.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Alignment</label>
            <select
              className={styles.select}
              value={content.align}
              onChange={(event) => onChange({ ...content, align: event.target.value as Align })}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>

          <div className={styles.colorRow}>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Background color</label>
              <input
                className={styles.colorInput}
                type="color"
                value={content.bgColor}
                onChange={(event) => onChange({ ...content, bgColor: event.target.value })}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Text color</label>
              <input
                className={styles.colorInput}
                type="color"
                value={content.textColor}
                onChange={(event) => onChange({ ...content, textColor: event.target.value })}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Corner radius (px)</label>
            <input
              className={styles.numberInput}
              type="number"
              min={0}
              max={24}
              value={content.radius}
              onChange={(event) =>
                onChange({
                  ...content,
                  radius: clampNumber(Number(event.target.value) || 0, 0, 24),
                })
              }
            />
          </div>
        </>
      );
    }

    return (
      <>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Symbol</label>
          <input
            className={styles.textInput}
            type="text"
            maxLength={2}
            value={content.symbol}
            onChange={(event) => onChange({ ...content, symbol: event.target.value || "★" })}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Label</label>
          <input
            className={styles.textInput}
            type="text"
            value={content.label}
            onChange={(event) => onChange({ ...content, label: event.target.value })}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Link URL</label>
          <input
            className={styles.textInput}
            type="text"
            value={content.href}
            onChange={(event) => onChange({ ...content, href: event.target.value })}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Alignment</label>
          <select
            className={styles.select}
            value={content.align}
            onChange={(event) => onChange({ ...content, align: event.target.value as Align })}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>

        <div className={styles.colorRow}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Icon color</label>
            <input
              className={styles.colorInput}
              type="color"
              value={content.color}
              onChange={(event) => onChange({ ...content, color: event.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Background</label>
            <input
              className={styles.colorInput}
              type="color"
              value={content.bgColor}
              onChange={(event) => onChange({ ...content, bgColor: event.target.value })}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Size (px)</label>
          <input
            className={styles.numberInput}
            type="number"
            min={20}
            max={72}
            value={content.size}
            onChange={(event) =>
              onChange({
                ...content,
                size: clampNumber(Number(event.target.value) || 32, 20, 72),
              })
            }
          />
        </div>
      </>
    );
  }

  function renderSelectedEditor() {
    if (!selectedBlock) {
      return <p className={styles.panelSubtitle}>Select a block to customize it.</p>;
    }

    if (selectedBlock.type === "columns") {
      return (
        <>
          <h4 className={styles.sectionHeading}>2-Column Row Settings</h4>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Column gap (px)</label>
            <input
              className={styles.numberInput}
              type="number"
              min={0}
              max={40}
              value={selectedBlock.gap}
              onChange={(event) =>
                updateSelectedColumns((block) => ({
                  ...block,
                  gap: clampNumber(Number(event.target.value) || 0, 0, 40),
                }))
              }
            />
          </div>

          <div className={styles.splitColumns}>
            <div>
              <h4 className={styles.sectionHeading}>Left Column ({contentLabel(selectedBlock.left)})</h4>

              <div className={styles.field}>
                <label className={styles.fieldLabel}>Element type</label>
                <select
                  className={styles.select}
                  value={selectedBlock.left.type}
                  onChange={(event) => updateColumnSide("left", () => createContent(event.target.value as LeafType))}
                >
                  <option value="text">Text</option>
                  <option value="image">Image</option>
                  <option value="button">Button</option>
                  <option value="icon">Icon link</option>
                </select>
              </div>

              {renderContentEditor(selectedBlock.left, (next) => updateColumnSide("left", () => next))}
            </div>

            <div>
              <h4 className={styles.sectionHeading}>Right Column ({contentLabel(selectedBlock.right)})</h4>

              <div className={styles.field}>
                <label className={styles.fieldLabel}>Element type</label>
                <select
                  className={styles.select}
                  value={selectedBlock.right.type}
                  onChange={(event) => updateColumnSide("right", () => createContent(event.target.value as LeafType))}
                >
                  <option value="text">Text</option>
                  <option value="image">Image</option>
                  <option value="button">Button</option>
                  <option value="icon">Icon link</option>
                </select>
              </div>

              {renderContentEditor(selectedBlock.right, (next) => updateColumnSide("right", () => next))}
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        <h4 className={styles.sectionHeading}>{contentLabel(selectedBlock)} Settings</h4>
        {renderContentEditor(selectedBlock, (next) => updateSelectedLeaf((block) => ({ ...block, ...next })))}
      </>
    );
  }

  return (
    <div className={styles.root}>
      <aside className={styles.panel}>
        <h3 className={styles.panelTitle}>Add Blocks</h3>
        <p className={styles.panelSubtitle}>Drag a block into the canvas, or click to append it.</p>
        <div className={styles.paletteGrid}>
          {PALETTE.map((item) => (
            <button
              key={item.type}
              type="button"
              className={styles.paletteItem}
              draggable
              onClick={() => addBlock(item.type)}
              onDragStart={() => setDragPaletteType(item.type)}
              onDragEnd={() => {
                setDragPaletteType(null);
                setDropIndex(null);
              }}
            >
              <div className={styles.paletteLabel}>{item.label}</div>
              <div className={styles.paletteDescription}>{item.description}</div>
            </button>
          ))}
        </div>

        <h4 className={styles.sectionHeading}>Dynamic Tokens</h4>
        <p className={styles.muted}>Use these in text, links, or button labels.</p>
        <div className={styles.tokenList}>
          {VARIABLE_TOKENS.map((token) => (
            <button key={token} type="button" className={styles.tokenButton} onClick={() => copyToken(token)}>
              {token}
            </button>
          ))}
        </div>
        {tokenStatus ? <p className={styles.muted}>{tokenStatus}</p> : null}
      </aside>

      <section className={styles.panel}>
        <h3 className={styles.panelTitle}>Preview Canvas</h3>
        <p className={styles.panelSubtitle}>
          This scaffold behaves like a lightweight email builder: draggable sections, column containers, and live editing.
        </p>

        <div className={styles.canvasToolbar}>
          <button type="button" className={styles.toolButton} onClick={resetToStarter}>
            Load Starter Layout
          </button>
          <button type="button" className={styles.toolButton} onClick={() => moveSelected(-1)}>
            Move Selected Up
          </button>
          <button type="button" className={styles.toolButton} onClick={() => moveSelected(1)}>
            Move Selected Down
          </button>
          <button type="button" className={styles.dangerButton} onClick={deleteSelected}>
            Delete Selected
          </button>
          <button type="button" className={styles.dangerButton} onClick={clearCanvas}>
            Clear Canvas
          </button>
        </div>

        <div className={styles.previewBackdrop}>
          <div className={styles.previewCanvas}>
            {blocks.length === 0 ? (
              <>
                <div
                  className={`${styles.dropZone} ${dropIndex === 0 ? styles.dropZoneActive : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDropIndex(0);
                  }}
                  onDragLeave={() => setDropIndex(null)}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleDropAt(0);
                  }}
                />
                <div className={styles.emptyState}>Drop your first block here</div>
              </>
            ) : (
              <>
                {blocks.map((block, index) => (
                  <div key={block.id}>
                    <div
                      className={`${styles.dropZone} ${dropIndex === index ? styles.dropZoneActive : ""}`}
                      onDragOver={(event) => {
                        event.preventDefault();
                        setDropIndex(index);
                      }}
                      onDragLeave={() => setDropIndex(null)}
                      onDrop={(event) => {
                        event.preventDefault();
                        handleDropAt(index);
                      }}
                    />

                    <article
                      className={`${styles.blockCard} ${selectedBlock?.id === block.id ? styles.blockSelected : ""}`}
                      onClick={() => setSelectedBlockId(block.id)}
                      draggable
                      onDragStart={() => {
                        setDragBlockId(block.id);
                        setSelectedBlockId(block.id);
                      }}
                      onDragEnd={() => {
                        setDragBlockId(null);
                        setDropIndex(null);
                      }}
                    >
                      <div className={styles.blockMeta}>
                        <span className={styles.blockMetaLabel}>{blockLabel(block)}</span>
                        <span className={styles.blockHint}>Drag to reorder</span>
                      </div>
                      {renderBlockPreview(block)}
                    </article>
                  </div>
                ))}
                <div
                  className={`${styles.dropZone} ${dropIndex === blocks.length ? styles.dropZoneActive : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDropIndex(blocks.length);
                  }}
                  onDragLeave={() => setDropIndex(null)}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleDropAt(blocks.length);
                  }}
                />
              </>
            )}
          </div>
        </div>

        <h4 className={styles.sectionHeading}>Export HTML</h4>
        <p className={styles.muted}>
          This is scaffold output for SendGrid dynamic template wiring. You can now save this HTML and map tokens.
        </p>
        <div className={styles.canvasToolbar}>
          <button type="button" className={styles.toolButton} onClick={copyTemplateHtml}>
            Copy HTML
          </button>
          {copyStatus === "copied" ? <span className={styles.statusOk}>Template HTML copied.</span> : null}
          {copyStatus === "error" ? <span className={styles.statusError}>Clipboard copy failed.</span> : null}
        </div>
        <textarea className={styles.textArea} readOnly value={emailHtml} />
      </section>

      <aside className={styles.panel}>
        <h3 className={styles.panelTitle}>Block Settings</h3>
        <p className={styles.panelSubtitle}>Select a block on the canvas to customize content and style.</p>
        {renderSelectedEditor()}
      </aside>
    </div>
  );
}
