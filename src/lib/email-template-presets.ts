export type EmailAlign = "left" | "center" | "right";
export type EmailSocialPlatform = "yelp" | "facebook" | "google";

export interface FooterRegionPreset {
  companyName: string;
  companyAddress: string;
  websiteUrl: string;
  unsubscribeUrl: string;
}

export interface TextBlockPreset {
  type: "text";
  text: string;
  align: EmailAlign;
  color: string;
  fontSize: number;
}

export interface HeaderBlockPreset {
  type: "header";
  text: string;
  align: EmailAlign;
  color: string;
  fontSize: number;
}

export interface ImageBlockPreset {
  type: "image";
  src: string;
  alt: string;
  href: string;
  borderRadius: number;
}

export interface ButtonBlockPreset {
  type: "button";
  text: string;
  href: string;
  bgColor: string;
  textColor: string;
  radius: number;
  align: EmailAlign;
}

export interface DividerBlockPreset {
  type: "divider";
  color: string;
  height: number;
  radius: number;
  transparent: boolean;
}

export interface SocialLinkPreset {
  enabled: boolean;
  href: string;
}

export interface SocialLinksBlockPreset {
  type: "socialLinks";
  align: EmailAlign;
  color: string;
  bgColor: string;
  size: number;
  platforms: Record<EmailSocialPlatform, SocialLinkPreset>;
}

export type EmailLeafBlockPreset =
  | TextBlockPreset
  | HeaderBlockPreset
  | ImageBlockPreset
  | ButtonBlockPreset
  | DividerBlockPreset
  | SocialLinksBlockPreset;

export interface ColumnsBlockPreset {
  type: "columns";
  gap: number;
  left: EmailLeafBlockPreset;
  right: EmailLeafBlockPreset;
}

export type EmailTemplateBlockPreset = EmailLeafBlockPreset | ColumnsBlockPreset;

export interface EmailTemplatePreset {
  id: string;
  name: string;
  blocks: EmailTemplateBlockPreset[];
  footerRegion: FooterRegionPreset;
}

export const DEFAULT_EMAIL_TEMPLATE_ID = "review-request-current";

const REVIEW_REQUEST_FOOTER: FooterRegionPreset = {
  companyName: "{{company_name}}",
  companyAddress: "123 Main St, Anytown, ST 00000",
  websiteUrl: "https://www.example.com",
  unsubscribeUrl: "{{unsubscribe_link}}",
};

export const EMAIL_TEMPLATE_PRESETS: EmailTemplatePreset[] = [
  {
    id: "review-request-current",
    name: "Review Request - Current Default",
    blocks: [
      {
        type: "header",
        text: "{{company_name}}",
        align: "center",
        color: "#101928",
        fontSize: 52,
      },
      {
        type: "image",
        src: "https://placehold.co/1200x500/png?text=Your+Hero+Image",
        alt: "Hero image",
        href: "",
        borderRadius: 12,
      },
      {
        type: "divider",
        color: "#d1d9e4",
        height: 10,
        radius: 2,
        transparent: false,
      },
      {
        type: "text",
        text: "Hi {{customer_name}}, Thanks for choosing {{company_name}}.\n{{employee_name}} would love your feedback.",
        align: "left",
        color: "#101928",
        fontSize: 16,
      },
      {
        type: "button",
        text: "Leave a review",
        href: "{{review_link}}",
        bgColor: "#3c66ff",
        textColor: "#ffffff",
        radius: 8,
        align: "center",
      },
      {
        type: "socialLinks",
        align: "center",
        color: "#ffffff",
        bgColor: "#3c66ff",
        size: 34,
        platforms: {
          yelp: { enabled: true, href: "https://www.yelp.com/biz/example" },
          facebook: { enabled: true, href: "https://www.facebook.com/example" },
          google: { enabled: true, href: "https://www.google.com/maps" },
        },
      },
    ],
    footerRegion: REVIEW_REQUEST_FOOTER,
  },
  {
    id: "review-request-two-column",
    name: "Review Request - Two Column",
    blocks: [
      {
        type: "header",
        text: "{{company_name}} Review Request",
        align: "left",
        color: "#101928",
        fontSize: 30,
      },
      {
        type: "text",
        text: "Hi {{customer_name}},\n\nThanks for choosing {{company_name}}. We would love your feedback.",
        align: "left",
        color: "#101928",
        fontSize: 16,
      },
      {
        type: "image",
        src: "https://placehold.co/1200x500/png?text=Your+Hero+Image",
        alt: "Hero image",
        href: "",
        borderRadius: 12,
      },
      {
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
        type: "divider",
        color: "#d9e0ea",
        height: 4,
        radius: 2,
        transparent: false,
      },
      {
        type: "button",
        text: "Leave a review",
        href: "{{review_link}}",
        bgColor: "#3c66ff",
        textColor: "#ffffff",
        radius: 8,
        align: "center",
      },
      {
        type: "socialLinks",
        align: "center",
        color: "#ffffff",
        bgColor: "#3c66ff",
        size: 34,
        platforms: {
          yelp: { enabled: true, href: "https://www.yelp.com/biz/example" },
          facebook: { enabled: true, href: "https://www.facebook.com/example" },
          google: { enabled: true, href: "https://www.google.com/maps" },
        },
      },
    ],
    footerRegion: REVIEW_REQUEST_FOOTER,
  },
];

export function getEmailTemplatePresetById(templateId?: string | null): EmailTemplatePreset {
  const matched = EMAIL_TEMPLATE_PRESETS.find((template) => template.id === templateId);
  return matched ?? EMAIL_TEMPLATE_PRESETS[0];
}
