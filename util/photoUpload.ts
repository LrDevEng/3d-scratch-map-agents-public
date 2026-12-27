import { hasPhotoMetadata } from './photoLocation';
import { validateImageUpload } from './validation';

// Photos from phones are usually far larger than a Server Action accepts
// (1 MB for the whole request), so they are shrunk in the browser first. The
// target leaves room for the rest of the request.
export const targetPhotoBytes = 900 * 1024;
const maxPhotoSide = 2048;
const jpegQualities = [0.85, 0.75, 0.65, 0.5];

export function fitWithin(width: number, height: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function toJpeg(image: HTMLImageElement, maxSide: number, quality: number) {
  const { width, height } = fitWithin(
    image.naturalWidth,
    image.naturalHeight,
    maxSide,
  );
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.resolve(null);
  // JPEG has no transparency, which would otherwise turn black
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', quality);
  });
}

// Returns the file itself if it is small enough and has no metadata, otherwise
// a new JPEG. Photos are public for everyone who knows their url, so the exact
// location in the metadata must not be uploaded.
// Returns undefined if the browser can not read or shrink the image.
async function shrinkPhoto(file: File): Promise<File | undefined> {
  if (file.size <= targetPhotoBytes && !(await hasPhotoMetadata(file))) {
    return file;
  }

  const url = URL.createObjectURL(file);
  try {
    // An image element applies the rotation stored by phone cameras
    const image = new Image();
    image.src = url;
    await image.decode();

    for (let side = maxPhotoSide; side >= 512; side /= 2) {
      for (const quality of jpegQualities) {
        const blob = await toJpeg(image, side, quality);
        if (blob && blob.size <= targetPhotoBytes) {
          const name = `${file.name.replace(/\.[^.]*$/, '')}.jpg`;
          return new File([blob], name, { type: 'image/jpeg' });
        }
      }
    }
  } catch (error) {
    console.log('Error shrinking photo: ', error);
  } finally {
    URL.revokeObjectURL(url);
  }
  return undefined;
}

// Shrinks the photo if necessary and uploads it with the given Server Action.
// Returns the image url, or an error message for the user.
export async function uploadPhoto(
  file: File,
  uploadImage: (imgToUpload: File) => Promise<string | null>,
): Promise<{ url: string } | { error: string }> {
  // Shrinking would remove the animation
  if (file.type === 'image/gif' && file.size > targetPhotoBytes) {
    return { error: `${file.name} is too large, GIFs can have up to 900 KB.` };
  }

  const photo = await shrinkPhoto(file);
  if (!photo || validateImageUpload(photo)) {
    return {
      error: `${file.name} could not be read, please use a JPG, PNG, GIF or WebP image.`,
    };
  }

  try {
    const url = await uploadImage(photo);
    if (url) return { url };
  } catch (error) {
    console.log('Error uploading photo: ', error);
  }
  return { error: `Failed to upload ${file.name}.` };
}
