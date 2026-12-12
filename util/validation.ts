import type { Route } from 'next';
import { z } from 'zod';

const returnToSchema = z.string().refine((value) => {
  return (
    !value.startsWith('/logout') &&
    // Regular expression for valid returnTo path:
    // - starts with a slash
    // - until the end of the string, 1 or more:
    //   - numbers
    //   - hash symbols
    //   - forward slashes
    //   - equals signs
    //   - question marks
    //   - lowercase letters
    //   - dashes
    /^\/[\d#/=?a-z-]+$/.test(value)
  );
});

export function getSafeReturnToPath(path: string | string[] | undefined) {
  const result = returnToSchema.safeParse(path);
  if (!result.success) {
    return undefined;
  }
  return result.data as Route;
}

const keys = {
  country: new RegExp('^[a-z]{3}$'),
  userId: new RegExp('^[0-9]+$'),
  journey: new RegExp('^[0-9]+$'),
};

export function validateUrlParam(key: string, param: string): boolean {
  return keys[key as keyof typeof keys].test(param);
}

// Image uploads via Server Actions. Next.js rejects Server Action request
// bodies larger than 1 MB by default, so larger images never reach the action.
export const maxImageUploadBytes = 1024 * 1024;

export const allowedImageTypes: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];

// Returns an error message, or undefined if the file is a valid image upload
export function validateImageUpload(file: unknown): string | undefined {
  if (!(file instanceof File)) {
    return 'No image file provided.';
  }
  if (!allowedImageTypes.includes(file.type)) {
    return 'Unsupported image type.';
  }
  if (file.size === 0) {
    return 'Image file is empty.';
  }
  if (file.size > maxImageUploadBytes) {
    return 'Image file is too large.';
  }
  return undefined;
}

// Buzz words sent to the AI summary generator
export const maxAiPromptLength = 500;

export const aiPromptSchema = z.string().trim().min(1).max(maxAiPromptLength);
