export const attachmentMaxBytes = 5 * 1024 * 1024;
export const attachmentMaxCount = 5;
export const attachmentTotalBytes = 15 * 1024 * 1024;
export type Attachment = {
  id: string;
  name: string;
  mime: string;
  size: number;
  description: string;
};
export const attachmentAccept = ".jpg,.jpeg,.png,.webp,.pdf";
