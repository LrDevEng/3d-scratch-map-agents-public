import { expect, test } from '@jest/globals';
import {
  aiPromptSchema,
  maxAiPromptLength,
  maxImageUploadBytes,
  validateImageUpload,
} from '../validation';

function createFile(size: number, type: string) {
  return new File([new Uint8Array(size)], 'image', { type });
}

test('Unit: validateImageUpload, Testsuit: valid inputs', () => {
  expect(validateImageUpload(createFile(100, 'image/jpeg'))).toBeUndefined();
  expect(validateImageUpload(createFile(100, 'image/png'))).toBeUndefined();
  expect(validateImageUpload(createFile(100, 'image/gif'))).toBeUndefined();
  expect(validateImageUpload(createFile(100, 'image/webp'))).toBeUndefined();
  expect(
    validateImageUpload(createFile(maxImageUploadBytes, 'image/png')),
  ).toBeUndefined();
});

test('Unit: validateImageUpload, Testsuit: invalid inputs', () => {
  expect(validateImageUpload(undefined)).toBe('No image file provided.');
  expect(validateImageUpload('image.png')).toBe('No image file provided.');
  expect(validateImageUpload(createFile(100, 'image/svg+xml'))).toBe(
    'Unsupported image type.',
  );
  expect(validateImageUpload(createFile(100, 'text/html'))).toBe(
    'Unsupported image type.',
  );
  expect(validateImageUpload(createFile(100, ''))).toBe(
    'Unsupported image type.',
  );
  expect(validateImageUpload(createFile(0, 'image/png'))).toBe(
    'Image file is empty.',
  );
  expect(
    validateImageUpload(createFile(maxImageUploadBytes + 1, 'image/png')),
  ).toBe('Image file is too large.');
});

test('Unit: aiPromptSchema, Testsuit: valid and invalid inputs', () => {
  expect(aiPromptSchema.safeParse('Canada, hiking').success).toBe(true);
  expect(aiPromptSchema.safeParse('a'.repeat(maxAiPromptLength)).success).toBe(
    true,
  );
  expect(aiPromptSchema.safeParse('').success).toBe(false);
  expect(aiPromptSchema.safeParse('    ').success).toBe(false);
  expect(
    aiPromptSchema.safeParse('a'.repeat(maxAiPromptLength + 1)).success,
  ).toBe(false);
  expect(aiPromptSchema.safeParse(123).success).toBe(false);
});
