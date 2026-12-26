/**
 * @jest-environment node
 */
import { expect, jest, test } from '@jest/globals';
import { fitWithin, targetPhotoBytes, uploadPhoto } from '../photoUpload';

function createFile(size: number, type: string) {
  return new File([new Uint8Array(size)], 'photo', { type });
}

test('fitWithin keeps the aspect ratio and never enlarges', () => {
  expect(fitWithin(4000, 3000, 2048)).toEqual({ width: 2048, height: 1536 });
  expect(fitWithin(3000, 4000, 2048)).toEqual({ width: 1536, height: 2048 });
  expect(fitWithin(800, 600, 2048)).toEqual({ width: 800, height: 600 });
  expect(fitWithin(10000, 1, 2048)).toEqual({ width: 2048, height: 1 });
});

test('uploadPhoto uploads small images unchanged', async () => {
  const uploadImage = jest.fn<(file: File) => Promise<string | null>>();
  uploadImage.mockResolvedValue('https://example.com/photo');
  const file = createFile(targetPhotoBytes, 'image/png');

  expect(await uploadPhoto(file, uploadImage)).toEqual({
    url: 'https://example.com/photo',
  });
  expect(uploadImage).toHaveBeenCalledWith(file);
});

test('uploadPhoto does not upload large GIFs and unsupported files', async () => {
  const uploadImage = jest.fn<(file: File) => Promise<string | null>>();

  expect(
    await uploadPhoto(
      createFile(targetPhotoBytes + 1, 'image/gif'),
      uploadImage,
    ),
  ).toEqual({ error: expect.stringContaining('too large') });
  expect(
    await uploadPhoto(createFile(100, 'image/svg+xml'), uploadImage),
  ).toEqual({ error: expect.stringContaining('could not be read') });
  expect(uploadImage).not.toHaveBeenCalled();
});

test('uploadPhoto returns an error if the upload fails', async () => {
  const uploadImage = jest.fn<(file: File) => Promise<string | null>>();
  const file = createFile(100, 'image/jpeg');

  uploadImage.mockResolvedValueOnce(null);
  expect(await uploadPhoto(file, uploadImage)).toEqual({
    error: 'Failed to upload photo.',
  });
  uploadImage.mockRejectedValueOnce(new Error('Network error'));
  expect(await uploadPhoto(file, uploadImage)).toEqual({
    error: 'Failed to upload photo.',
  });
});
