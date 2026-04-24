"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState, useTransition } from "react";
import styles from "./email-template-builder.module.css";
import { toTemplatePreviewStorageKey } from "./template-preview-storage";
import { saveCompanyEmailTemplateAction } from "./actions";
import {
  DEFAULT_EMAIL_TEMPLATE_ID,
  EMAIL_TEMPLATE_PRESETS,
  type EmailTemplatePreset,
  getEmailTemplatePresetById,
} from "@/lib/email-template-presets";
import { appLogger } from "@/lib/monitoring/logger";
import {
  MAX_CUSTOM_TEMPLATE_NAME_LENGTH,
  sanitizeCustomTemplateName,
} from "@/features/email-templates/lib/custom-template-records";
import {
  TEMPLATE_INPUT_LIMITS,
  sanitizeTemplateText,
  sanitizeTemplateUrlInput,
  toSafeTemplateHref,
} from "@/features/email-templates/lib/template-sanitization";

type Align = "left" | "center" | "right";
type LeafType = "text" | "header" | "image" | "button" | "divider" | "socialLinks";
type PaletteBlockType = LeafType | "columns";
type SocialPlatform = "yelp" | "facebook" | "google";

type CopyStatus = "idle" | "copied" | "error";
type PreviewStatus = "idle" | "opened" | "blocked" | "error";

interface FooterRegion {
  companyName: string;
  companyAddress: string;
  websiteUrl: string;
  unsubscribeUrl: string;
}

interface TextContent {
  type: "text";
  text: string;
  align: Align;
  color: string;
  fontSize: number;
}

interface HeaderContent {
  type: "header";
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

interface DividerContent {
  type: "divider";
  color: string;
  height: number;
  radius: number;
  transparent: boolean;
}

interface SocialLinkSetting {
  enabled: boolean;
  href: string;
}

interface SocialLinksContent {
  type: "socialLinks";
  align: Align;
  color: string;
  bgColor: string;
  size: number;
  platforms: Record<SocialPlatform, SocialLinkSetting>;
}

type Content = TextContent | HeaderContent | ImageContent | ButtonContent | DividerContent | SocialLinksContent;
type LeafBlock = { id: string } & Content;

interface ColumnsBlock {
  id: string;
  type: "columns";
  gap: number;
  left: Content;
  right: Content;
}

type Block = LeafBlock | ColumnsBlock;

const VARIABLE_TOKENS = [
  "{{customer_name}}",
  "{{employee_name}}",
  "{{review_link}}",
  "{{company_name}}",
  "{{unsubscribe_link}}",
];
const FONT_AWESOME_CDN = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css";
const SOCIAL_PLATFORM_ORDER: SocialPlatform[] = ["yelp", "facebook", "google"];
const SOCIAL_PLATFORM_META: Record<SocialPlatform, { label: string; iconClass: string; defaultHref: string }> = {
  yelp: {
    label: "Yelp",
    iconClass: "fa-brands fa-yelp",
    defaultHref: "https://www.yelp.com",
  },
  facebook: {
    label: "Facebook",
    iconClass: "fa-brands fa-facebook-f",
    defaultHref: "https://www.facebook.com",
  },
  google: {
    label: "Google",
    iconClass: "fa-brands fa-google",
    defaultHref: "https://www.google.com",
  },
};

const PALETTE: Array<{ type: PaletteBlockType; label: string }> = [
  { type: "text", label: "Text" },
  { type: "header", label: "Header" },
  { type: "image", label: "Image" },
  { type: "button", label: "Button" },
  { type: "divider", label: "Divider" },
  { type: "socialLinks", label: "Social Links" },
  { type: "columns", label: "2 Columns" },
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

  if (type === "header") {
    return {
      type: "header",
      text: "Section Title",
      align: "left",
      color: "#101928",
      fontSize: 30,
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

  if (type === "divider") {
    return {
      type: "divider",
      color: "#d9e0ea",
      height: 4,
      radius: 0,
      transparent: false,
    };
  }

  return {
    type: "socialLinks",
    align: "left",
    color: "#ffffff",
    bgColor: "#3c66ff",
    size: 36,
    platforms: {
      yelp: { enabled: true, href: SOCIAL_PLATFORM_META.yelp.defaultHref },
      facebook: { enabled: true, href: SOCIAL_PLATFORM_META.facebook.defaultHref },
      google: { enabled: true, href: SOCIAL_PLATFORM_META.google.defaultHref },
    },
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

function clonePresetValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createBlocksFromTemplate(template: Pick<EmailTemplatePreset, "blocks">): Block[] {
  return template.blocks.map((presetBlock) => {
    if (presetBlock.type === "columns") {
      return {
        id: makeId(),
        type: "columns",
        gap: presetBlock.gap,
        left: clonePresetValue(presetBlock.left) as Content,
        right: clonePresetValue(presetBlock.right) as Content,
      };
    }

    return {
      id: makeId(),
      ...(clonePresetValue(presetBlock) as Content),
    };
  });
}

function createBlocksFromPreset(templateId: string): Block[] {
  return createBlocksFromTemplate(getEmailTemplatePresetById(templateId));
}

function createFooterRegionFromTemplate(template: Pick<EmailTemplatePreset, "footerRegion">): FooterRegion {
  return clonePresetValue(template.footerRegion) as FooterRegion;
}

function createFooterRegionFromPreset(templateId: string): FooterRegion {
  return createFooterRegionFromTemplate(getEmailTemplatePresetById(templateId));
}

function createStarterBlocks(): Block[] {
  return createBlocksFromPreset(DEFAULT_EMAIL_TEMPLATE_ID);
}

function toTemplateBlocksForStorage(blocks: Block[]): EmailTemplatePreset["blocks"] {
  return blocks.map((block) => {
    if (block.type === "columns") {
      return {
        type: "columns",
        gap: block.gap,
        left: clonePresetValue(block.left),
        right: clonePresetValue(block.right),
      };
    }

    const { id, ...content } = block;
    void id;
    return clonePresetValue(content);
  });
}

function normalizeTemplateLookupName(value: string) {
  return value.trim().toLowerCase();
}

function findTemplateById(templateId: string, customTemplates: EmailTemplatePreset[]): EmailTemplatePreset {
  return customTemplates.find((template) => template.id === templateId) ?? getEmailTemplatePresetById(templateId);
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

  if (content.type === "header") {
    const safeText = escapeHtml(content.text);
    const fontSize = Math.max(16, Math.min(content.fontSize, 72));
    return `<h2 style="margin:0;text-align:${content.align};color:${escapeAttribute(content.color)};font-family:Arial,sans-serif;font-size:${fontSize}px;font-weight:800;line-height:1.2;">${safeText}</h2>`;
  }

  if (content.type === "image") {
    const safeSrc = toSafeTemplateHref(content.src, false) || "https://placehold.co/1200x600/png?text=Image";
    const safeAlt = sanitizeTemplateText(content.alt, TEMPLATE_INPUT_LIMITS.imageAlt) || "Template image";
    const image = `<img src="${escapeAttribute(safeSrc)}" alt="${escapeAttribute(safeAlt)}" style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:${Math.max(0, content.borderRadius)}px;">`;
    const href = toSafeTemplateHref(content.href, true);
    if (href) {
      return `<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer">${image}</a>`;
    }
    return image;
  }

  if (content.type === "button") {
    const inner = `<span style="display:inline-block;background:${escapeAttribute(content.bgColor)};color:${escapeAttribute(content.textColor)};padding:10px 18px;border-radius:${Math.max(0, content.radius)}px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;">${escapeHtml(content.text)}</span>`;
    const href = toSafeTemplateHref(content.href, true);
    const linked = href
      ? `<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${inner}</a>`
      : inner;
    return `<div style="text-align:${content.align};">${linked}</div>`;
  }

  if (content.type === "divider") {
    const bgColor = content.transparent ? "transparent" : escapeAttribute(content.color);
    return `<div style="width:100%;height:${Math.max(1, content.height)}px;background:${bgColor};border-radius:${Math.max(0, content.radius)}px;"></div>`;
  }

  const enabledPlatforms = SOCIAL_PLATFORM_ORDER.filter((platform) => content.platforms[platform].enabled);
  if (enabledPlatforms.length === 0) {
    return `<div style="text-align:${content.align};font-family:Arial,sans-serif;font-size:13px;color:#6b7482;">No social links selected.</div>`;
  }

  const iconSize = Math.max(20, content.size);
  const iconFontSize = Math.round(iconSize * 0.48);
  const iconsHtml = enabledPlatforms
    .map((platform) => {
      const config = SOCIAL_PLATFORM_META[platform];
      const platformData = content.platforms[platform];
      const iconBody = `<span style="display:inline-flex;align-items:center;justify-content:center;width:${iconSize}px;height:${iconSize}px;border-radius:999px;background:${escapeAttribute(content.bgColor)};color:${escapeAttribute(content.color)};"><i class="${config.iconClass}" aria-hidden="true" style="font-size:${iconFontSize}px;line-height:1;"></i></span>`;
      const href = toSafeTemplateHref(platformData.href, true);

      if (!href) {
        return iconBody;
      }

      return `<a href="${escapeAttribute(href)}" target="_blank" rel="noopener noreferrer" aria-label="${config.label}" style="text-decoration:none;">${iconBody}</a>`;
    })
    .join("");

  return `<div style="text-align:${content.align};"><span style="display:inline-flex;align-items:center;gap:10px;">${iconsHtml}</span></div>`;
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

function renderFooterRegionHtml(footerRegion: FooterRegion) {
  const companyName = footerRegion.companyName.trim();
  const companyAddress = footerRegion.companyAddress.trim();
  const websiteUrl = toSafeTemplateHref(footerRegion.websiteUrl, true);
  const unsubscribeUrl = toSafeTemplateHref(footerRegion.unsubscribeUrl, true);

  const footerRows: string[] = [];

  if (companyName) {
    footerRows.push(
      `<tr><td style="padding:3px 0;text-align:center;color:#6b7482;font-family:Arial,sans-serif;font-size:12px;line-height:1.4;">${escapeHtml(companyName)}</td></tr>`,
    );
  }

  if (companyAddress) {
    footerRows.push(
      `<tr><td style="padding:3px 0;text-align:center;color:#6b7482;font-family:Arial,sans-serif;font-size:12px;line-height:1.4;">${escapeHtml(companyAddress)}</td></tr>`,
    );
  }

  if (websiteUrl) {
    footerRows.push(
      `<tr><td style="padding:3px 0;text-align:center;font-family:Arial,sans-serif;font-size:12px;line-height:1.4;"><a href="${escapeAttribute(websiteUrl)}" target="_blank" rel="noopener noreferrer" style="color:#3c66ff;text-decoration:underline;">Visit website</a></td></tr>`,
    );
  }

  if (unsubscribeUrl) {
    footerRows.push(
      `<tr><td style="padding:3px 0;text-align:center;font-family:Arial,sans-serif;font-size:12px;line-height:1.4;"><a href="${escapeAttribute(unsubscribeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#3c66ff;text-decoration:underline;">Unsubscribe</a></td></tr>`,
    );
  }

  if (footerRows.length === 0) {
    return "";
  }

  return [
    '<tr><td style="padding:14px 0 0;border-top:1px solid #e4e9f2;">',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">',
    footerRows.join(""),
    "</table>",
    "</td></tr>",
  ].join("");
}

function buildEmailHtml(blocks: Block[], footerRegion: FooterRegion) {
  const rows = blocks
    .map((block) => `<tr><td style="padding:10px 0;">${renderBlockHtml(block)}</td></tr>`)
    .join("");
  const footerRows = renderFooterRegionHtml(footerRegion);

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    `<link rel="stylesheet" href="${FONT_AWESOME_CDN}" crossorigin="anonymous">`,
    "<title>Email Template</title>",
    "</head>",
    '<body style="margin:0;padding:0;background:#eef4ff;">',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#eef4ff;">',
    "<tr>",
    '<td align="center" style="padding:24px 12px;">',
    '<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:640px;background:#ffffff;border:1px solid #d9e0ea;border-radius:10px;">',
    `<tr><td style="padding:20px;">${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table>` : ""}${footerRows}</td></tr>`,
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
  if (content.type === "header") return "Header";
  if (content.type === "image") return "Image";
  if (content.type === "button") return "Button";
  if (content.type === "divider") return "Divider";
  return "Social links";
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

interface EmailTemplateBuilderProps {
  initialCustomTemplates: EmailTemplatePreset[];
}

export function EmailTemplateBuilder({ initialCustomTemplates }: EmailTemplateBuilderProps) {
  const [blocks, setBlocks] = useState<Block[]>(() => createStarterBlocks());
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [customTemplates, setCustomTemplates] = useState<EmailTemplatePreset[]>(initialCustomTemplates);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(DEFAULT_EMAIL_TEMPLATE_ID);
  const [loadedTemplateId, setLoadedTemplateId] = useState<string>(DEFAULT_EMAIL_TEMPLATE_ID);
  const [templateStatus, setTemplateStatus] = useState<string | null>(null);
  const [customTemplateName, setCustomTemplateName] = useState<string>("");
  const [customTemplateNameError, setCustomTemplateNameError] = useState<string | null>(null);
  const [customTemplateStatus, setCustomTemplateStatus] = useState<{ tone: "ok" | "error"; message: string } | null>(
    null,
  );
  const [dragPaletteType, setDragPaletteType] = useState<PaletteBlockType | null>(null);
  const [dragBlockId, setDragBlockId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>("idle");
  const [tokenStatus, setTokenStatus] = useState<string | null>(null);
  const [isSavingTemplate, startTemplateSaveTransition] = useTransition();
  const [footerRegion, setFooterRegion] = useState<FooterRegion>(() =>
    createFooterRegionFromPreset(DEFAULT_EMAIL_TEMPLATE_ID),
  );

  const selectedBlock = blocks.find((block) => block.id === selectedBlockId) ?? blocks[0] ?? null;
  const emailHtml = useMemo(() => buildEmailHtml(blocks, footerRegion), [blocks, footerRegion]);
  const loadedCustomTemplate = customTemplates.find((template) => template.id === loadedTemplateId) ?? null;
  const savedTemplateNameCharactersRemaining = MAX_CUSTOM_TEMPLATE_NAME_LENGTH - customTemplateName.length;

  useEffect(() => {
    const existing = document.getElementById("orm-fa-cdn");
    if (existing) {
      return;
    }

    const link = document.createElement("link");
    link.id = "orm-fa-cdn";
    link.rel = "stylesheet";
    link.href = FONT_AWESOME_CDN;
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);
  }, []);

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

  function loadTemplate(templateId: string) {
    const template = findTemplateById(templateId, customTemplates);
    const nextBlocks = createBlocksFromTemplate(template);
    const nextFooterRegion = createFooterRegionFromTemplate(template);
    const isCustomTemplate = customTemplates.some((item) => item.id === template.id);

    setBlocks(nextBlocks);
    setFooterRegion(nextFooterRegion);
    setSelectedBlockId(nextBlocks[0]?.id ?? null);
    setSelectedTemplateId(template.id);
    setLoadedTemplateId(template.id);
    setTemplateStatus(`Loaded "${template.name}"`);
    setCustomTemplateName(isCustomTemplate ? template.name : "");
    setCustomTemplateNameError(null);
    setCustomTemplateStatus(null);

    if (isCustomTemplate) {
      appLogger.info("email_template_custom_loaded", { templateId: template.id, blockCount: nextBlocks.length });
      return;
    }

    appLogger.info("email_template_preset_loaded", { presetId: template.id, blockCount: nextBlocks.length });
  }

  function resetToStarter() {
    loadTemplate(DEFAULT_EMAIL_TEMPLATE_ID);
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
      appLogger.info("email_template_html_copied");
    } catch {
      setCopyStatus("error");
      appLogger.error("email_template_html_copy_failed");
    }
  }

  function openPreviewEmail() {
    const previewId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const storageKey = toTemplatePreviewStorageKey(previewId);

    try {
      window.localStorage.setItem(storageKey, emailHtml);
      const previewUrl = `/dashboard/templates/preview?preview=${encodeURIComponent(previewId)}`;
      const tab = window.open(previewUrl, "_blank", "noopener,noreferrer");

      if (!tab) {
        setPreviewStatus("blocked");
        appLogger.warn("email_template_preview_popup_blocked");
        return;
      }

      setPreviewStatus("opened");
      appLogger.info("email_template_preview_opened");
    } catch {
      setPreviewStatus("error");
      appLogger.error("email_template_preview_failed");
    }
  }

  async function copyToken(token: string) {
    try {
      await navigator.clipboard.writeText(token);
      setTokenStatus(`${token} copied`);
      appLogger.info("email_template_token_copied", { token });
    } catch {
      setTokenStatus(`Could not copy ${token}`);
      appLogger.error("email_template_token_copy_failed", { token });
    }
  }

  function saveCurrentTemplate() {
    const normalizedName = sanitizeCustomTemplateName(customTemplateName).trim();
    if (!normalizedName) {
      setCustomTemplateNameError("Enter a template name before saving.");
      setCustomTemplateStatus(null);
      return;
    }

    const conflictingTemplate = customTemplates.find((template) => {
      if (loadedCustomTemplate && template.id === loadedCustomTemplate.id) {
        return false;
      }

      return normalizeTemplateLookupName(template.name) === normalizeTemplateLookupName(normalizedName);
    });

    if (conflictingTemplate) {
      setCustomTemplateNameError("That saved template name is already in use.");
      setCustomTemplateStatus(null);
      return;
    }

    setCustomTemplateStatus(null);

    startTemplateSaveTransition(async () => {
      const result = await saveCompanyEmailTemplateAction({
        templateId: loadedCustomTemplate?.id,
        name: normalizedName,
        blocks: toTemplateBlocksForStorage(blocks),
        footerRegion: clonePresetValue(footerRegion),
      });

      if (!result.ok || !result.template) {
        setCustomTemplateStatus({
          tone: "error",
          message: result.error ?? "Could not save this template. Try again.",
        });
        appLogger.error("email_template_custom_save_failed");
        return;
      }

      setCustomTemplates((previous) => {
        const alreadyExists = previous.some((template) => template.id === result.template?.id);
        if (!alreadyExists) {
          return [result.template!, ...previous];
        }

        return previous.map((template) => (template.id === result.template!.id ? result.template! : template));
      });
      setSelectedTemplateId(result.template.id);
      setLoadedTemplateId(result.template.id);
      setCustomTemplateName(result.template.name);
      setCustomTemplateNameError(null);
      setCustomTemplateStatus({
        tone: "ok",
        message: loadedCustomTemplate ? `Updated "${result.template.name}".` : `Saved "${result.template.name}".`,
      });
      appLogger.info("email_template_custom_saved", {
        templateId: result.template.id,
        blockCount: result.template.blocks.length,
        updated: Boolean(loadedCustomTemplate),
      });
    });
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

    if (content.type === "header") {
      return (
        <h2
          style={{
            margin: 0,
            textAlign: content.align,
            color: content.color,
            fontSize: `${clampNumber(content.fontSize, 16, 72)}px`,
            fontWeight: 800,
            lineHeight: 1.2,
          }}
        >
          {content.text}
        </h2>
      );
    }

    if (content.type === "image") {
      const safeSrc = toSafeTemplateHref(content.src, false) || "https://placehold.co/1200x600/png?text=Image";
      const safeAlt = sanitizeTemplateText(content.alt, TEMPLATE_INPUT_LIMITS.imageAlt) || "Template image";
      const image = (
        <img
          className={styles.previewImage}
          src={safeSrc}
          alt={safeAlt}
          style={{ borderRadius: `${Math.max(0, content.borderRadius)}px` }}
        />
      );
      const safeHref = toSafeTemplateHref(content.href, false);

      return safeHref ? (
        <a href={safeHref} target="_blank" rel="noreferrer">
          {image}
        </a>
      ) : (
        image
      );
    }

    if (content.type === "button") {
      const safeHref = toSafeTemplateHref(content.href, false);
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
          {safeHref ? (
            <a href={safeHref} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
              {button}
            </a>
          ) : (
            button
          )}
        </div>
      );
    }

    if (content.type === "divider") {
      return (
        <div
          style={{
            width: "100%",
            height: `${Math.max(1, content.height)}px`,
            borderRadius: `${Math.max(0, content.radius)}px`,
            background: content.transparent ? "transparent" : content.color,
          }}
        />
      );
    }

    const enabledPlatforms = SOCIAL_PLATFORM_ORDER.filter((platform) => content.platforms[platform].enabled);

    if (enabledPlatforms.length === 0) {
      return (
        <div style={{ textAlign: content.align, fontSize: "13px", color: "var(--site-text-secondary)" }}>
          No social links selected.
        </div>
      );
    }

    const iconSize = Math.max(20, content.size);
    const iconFontSize = Math.round(iconSize * 0.48);

    return (
      <div style={{ textAlign: content.align }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
          {enabledPlatforms.map((platform) => {
            const config = SOCIAL_PLATFORM_META[platform];
            const href = toSafeTemplateHref(content.platforms[platform].href, false);

            const icon = (
              <span
                style={{
                  display: "inline-flex",
                  width: `${iconSize}px`,
                  height: `${iconSize}px`,
                  borderRadius: "999px",
                  alignItems: "center",
                  justifyContent: "center",
                  background: content.bgColor,
                  color: content.color,
                  fontSize: `${iconFontSize}px`,
                  lineHeight: 1,
                }}
                title={config.label}
              >
                <i className={config.iconClass} aria-hidden="true" />
              </span>
            );

            if (!href) {
              return <span key={platform}>{icon}</span>;
            }

            return (
              <a key={platform} href={href} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                {icon}
              </a>
            );
          })}
        </span>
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

  function renderFooterRegionPreview() {
    const companyName = footerRegion.companyName.trim();
    const companyAddress = footerRegion.companyAddress.trim();
    const websiteUrl = toSafeTemplateHref(footerRegion.websiteUrl, false);
    const unsubscribeUrl = toSafeTemplateHref(footerRegion.unsubscribeUrl, false);

    return (
      <div className={styles.footerPreview}>
        {companyName ? <div className={styles.footerPreviewRow}>{companyName}</div> : null}
        {companyAddress ? <div className={styles.footerPreviewRow}>{companyAddress}</div> : null}
        {websiteUrl ? (
          <div className={styles.footerPreviewRow}>
            <a href={websiteUrl} target="_blank" rel="noreferrer" className={styles.footerPreviewLink}>
              Visit website
            </a>
          </div>
        ) : null}
        {unsubscribeUrl ? (
          <div className={styles.footerPreviewRow}>
            <a href={unsubscribeUrl} target="_blank" rel="noreferrer" className={styles.footerPreviewLink}>
              Unsubscribe
            </a>
          </div>
        ) : null}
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
              maxLength={TEMPLATE_INPUT_LIMITS.bodyText}
              onChange={(event) =>
                onChange({ ...content, text: sanitizeTemplateText(event.target.value, TEMPLATE_INPUT_LIMITS.bodyText) })
              }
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

    if (content.type === "header") {
      return (
        <>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Header text</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.text}
              maxLength={TEMPLATE_INPUT_LIMITS.shortText}
              onChange={(event) =>
                onChange({ ...content, text: sanitizeTemplateText(event.target.value, TEMPLATE_INPUT_LIMITS.shortText) })
              }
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
              <label className={styles.fieldLabel}>Header color</label>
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
                min={16}
                max={72}
                value={content.fontSize}
                onChange={(event) =>
                  onChange({
                    ...content,
                    fontSize: clampNumber(Number(event.target.value) || 30, 16, 72),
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
              maxLength={TEMPLATE_INPUT_LIMITS.url}
              onChange={(event) => onChange({ ...content, src: sanitizeTemplateUrlInput(event.target.value) })}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Alt text</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.alt}
              maxLength={TEMPLATE_INPUT_LIMITS.imageAlt}
              onChange={(event) =>
                onChange({ ...content, alt: sanitizeTemplateText(event.target.value, TEMPLATE_INPUT_LIMITS.imageAlt) })
              }
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Link URL (optional)</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.href}
              maxLength={TEMPLATE_INPUT_LIMITS.url}
              onChange={(event) => onChange({ ...content, href: sanitizeTemplateUrlInput(event.target.value) })}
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
              maxLength={TEMPLATE_INPUT_LIMITS.shortText}
              onChange={(event) =>
                onChange({ ...content, text: sanitizeTemplateText(event.target.value, TEMPLATE_INPUT_LIMITS.shortText) })
              }
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Button link</label>
            <input
              className={styles.textInput}
              type="text"
              value={content.href}
              maxLength={TEMPLATE_INPUT_LIMITS.url}
              onChange={(event) => onChange({ ...content, href: sanitizeTemplateUrlInput(event.target.value) })}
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

    if (content.type === "divider") {
      return (
        <>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Transparent divider</label>
            <label className={styles.fieldLabel} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <input
                type="checkbox"
                checked={content.transparent}
                onChange={(event) => onChange({ ...content, transparent: event.target.checked })}
              />
              Use transparent spacer instead of color
            </label>
          </div>

          <div className={styles.colorRow}>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Divider color</label>
              <input
                className={styles.colorInput}
                type="color"
                value={content.color}
                disabled={content.transparent}
                onChange={(event) => onChange({ ...content, color: event.target.value })}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Height (px)</label>
              <input
                className={styles.numberInput}
                type="number"
                min={1}
                max={80}
                value={content.height}
                onChange={(event) =>
                  onChange({
                    ...content,
                    height: clampNumber(Number(event.target.value) || 4, 1, 80),
                  })
                }
              />
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Corner radius (px)</label>
            <input
              className={styles.numberInput}
              type="number"
              min={0}
              max={40}
              value={content.radius}
              onChange={(event) =>
                onChange({
                  ...content,
                  radius: clampNumber(Number(event.target.value) || 0, 0, 40),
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
                size: clampNumber(Number(event.target.value) || 36, 20, 72),
              })
            }
          />
        </div>

        <h4 className={styles.sectionHeading}>Platform Visibility And Links</h4>
        {SOCIAL_PLATFORM_ORDER.map((platform) => (
          <div key={platform}>
            <div className={styles.field} style={{ marginBottom: "6px" }}>
              <label className={styles.fieldLabel} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  type="checkbox"
                  checked={content.platforms[platform].enabled}
                  onChange={(event) =>
                    onChange({
                      ...content,
                      platforms: {
                        ...content.platforms,
                        [platform]: {
                          ...content.platforms[platform],
                          enabled: event.target.checked,
                        },
                      },
                    })
                  }
                />
                Show {SOCIAL_PLATFORM_META[platform].label}
              </label>
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>{SOCIAL_PLATFORM_META[platform].label} URL</label>
              <input
                className={styles.textInput}
                type="text"
                value={content.platforms[platform].href}
                maxLength={TEMPLATE_INPUT_LIMITS.url}
                onChange={(event) =>
                  onChange({
                    ...content,
                    platforms: {
                      ...content.platforms,
                      [platform]: {
                        ...content.platforms[platform],
                        href: sanitizeTemplateUrlInput(event.target.value),
                      },
                    },
                  })
                }
              />
            </div>
          </div>
        ))}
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
                  <option value="header">Header</option>
                  <option value="image">Image</option>
                  <option value="button">Button</option>
                  <option value="divider">Divider</option>
                  <option value="socialLinks">Social links</option>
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
                  <option value="header">Header</option>
                  <option value="image">Image</option>
                  <option value="button">Button</option>
                  <option value="divider">Divider</option>
                  <option value="socialLinks">Social links</option>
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
        <h4 className={styles.sectionHeading}>Templates</h4>
        <p className={styles.panelSubtitle}>Choose a default or saved layout, then load it into the builder.</p>
        <div className={styles.presetControls}>
          <select
            className={`${styles.select} ${styles.templateSelect}`}
            value={selectedTemplateId}
            onChange={(event) => {
              setSelectedTemplateId(event.target.value);
              setTemplateStatus(null);
            }}
          >
            <optgroup label="Default templates">
              {EMAIL_TEMPLATE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </optgroup>
            {customTemplates.length > 0 ? (
              <optgroup label="Saved templates">
                {customTemplates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
          <button
            type="button"
            className={`${styles.toolButton} ${styles.primaryActionButton}`}
            onClick={() => loadTemplate(selectedTemplateId)}
          >
            Load Selected Template
          </button>
        </div>
        {templateStatus ? <p className={styles.muted}>{templateStatus}</p> : null}

        <div className={styles.templateSaveCard}>
          <h4 className={styles.sectionHeading}>Save Current Template</h4>
          <p className={styles.panelSubtitle}>
            Template names allow up to {MAX_CUSTOM_TEMPLATE_NAME_LENGTH} characters, including spaces.
          </p>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Template name</label>
            <input
              className={styles.textInput}
              type="text"
              value={customTemplateName}
              maxLength={MAX_CUSTOM_TEMPLATE_NAME_LENGTH}
              onChange={(event) => {
                setCustomTemplateName(sanitizeCustomTemplateName(event.target.value));
                setCustomTemplateNameError(null);
                setCustomTemplateStatus(null);
              }}
            />
            <div className={styles.templateMetaRow}>
              <span className={styles.muted}>
                {loadedCustomTemplate
                  ? "Saving will update the loaded company template."
                  : "Saved templates are shared with your company."}
              </span>
              <span className={styles.templateCharacterCount}>{savedTemplateNameCharactersRemaining} left</span>
            </div>
            {customTemplateNameError ? <span className={styles.statusError}>{customTemplateNameError}</span> : null}
          </div>

          <button type="button" className={styles.toolButton} onClick={saveCurrentTemplate} disabled={isSavingTemplate}>
            {isSavingTemplate ? "Saving Template..." : "Save Current Template"}
          </button>
          {customTemplateStatus ? (
            <p className={customTemplateStatus.tone === "ok" ? styles.statusOk : styles.statusError}>
              {customTemplateStatus.message}
            </p>
          ) : null}
        </div>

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

            {renderFooterRegionPreview()}
          </div>
        </div>

        <h4 className={styles.sectionHeading}>Export HTML</h4>
        <p className={styles.muted}>
          This is scaffold output for SendGrid dynamic template wiring. You can now save this HTML and map tokens.
        </p>
        <div className={styles.canvasToolbar}>
          <button type="button" className={styles.toolButton} onClick={openPreviewEmail}>
            Preview Email
          </button>
          <button type="button" className={styles.toolButton} onClick={copyTemplateHtml}>
            Copy HTML
          </button>
          {previewStatus === "opened" ? <span className={styles.statusOk}>Preview opened in new tab.</span> : null}
          {previewStatus === "blocked" ? (
            <span className={styles.statusError}>Popup blocked. Allow popups and try again.</span>
          ) : null}
          {previewStatus === "error" ? <span className={styles.statusError}>Could not generate preview.</span> : null}
          {copyStatus === "copied" ? <span className={styles.statusOk}>Template HTML copied.</span> : null}
          {copyStatus === "error" ? <span className={styles.statusError}>Clipboard copy failed.</span> : null}
        </div>
        <textarea className={styles.textArea} readOnly value={emailHtml} />
      </section>

      <aside className={styles.panel}>
        <h3 className={styles.panelTitle}>Block Settings</h3>
        <p className={styles.panelSubtitle}>Select a block on the canvas to customize content and style.</p>
        {renderSelectedEditor()}

        <h4 className={styles.sectionHeading}>Footer Region</h4>
        <p className={styles.panelSubtitle}>
          These footer rows are always shown at the bottom of the email template.
        </p>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Company name</label>
          <input
            className={styles.textInput}
            type="text"
            value={footerRegion.companyName}
            maxLength={TEMPLATE_INPUT_LIMITS.footerCompanyName}
            onChange={(event) =>
              setFooterRegion((previous) => ({
                ...previous,
                companyName: sanitizeTemplateText(event.target.value, TEMPLATE_INPUT_LIMITS.footerCompanyName),
              }))
            }
          />
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Company address</label>
          <input
            className={styles.textInput}
            type="text"
            value={footerRegion.companyAddress}
            maxLength={TEMPLATE_INPUT_LIMITS.footerAddress}
            onChange={(event) =>
              setFooterRegion((previous) => ({
                ...previous,
                companyAddress: sanitizeTemplateText(event.target.value, TEMPLATE_INPUT_LIMITS.footerAddress),
              }))
            }
          />
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Website link</label>
          <input
            className={styles.textInput}
            type="text"
            value={footerRegion.websiteUrl}
            maxLength={TEMPLATE_INPUT_LIMITS.url}
            onChange={(event) =>
              setFooterRegion((previous) => ({
                ...previous,
                websiteUrl: sanitizeTemplateUrlInput(event.target.value),
              }))
            }
          />
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Unsubscribe link</label>
          <input
            className={styles.textInput}
            type="text"
            value={footerRegion.unsubscribeUrl}
            maxLength={TEMPLATE_INPUT_LIMITS.url}
            onChange={(event) =>
              setFooterRegion((previous) => ({
                ...previous,
                unsubscribeUrl: sanitizeTemplateUrlInput(event.target.value),
              }))
            }
          />
        </div>
      </aside>
    </div>
  );
}
