import 'server-only';
import type { TransformationOptions, UploadApiResponse } from 'cloudinary';
import { v2 as cloudinary } from 'cloudinary';
import { getAuthenticatedUser } from './auth';
import { validateImageUpload } from './validation';

// Return "https" URLs by setting secure: true
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Uploads an image to Cloudinary for the logged-in user. Returns the image url,
// or null if the user is not logged in, the file is invalid or the upload fails.
// Server Actions are public endpoints, so every action that uploads must use this.
export async function uploadImageForCurrentUser(
  imgToUpload: unknown,
  folder: string,
  transformation?: TransformationOptions,
): Promise<string | null> {
  const user = await getAuthenticatedUser();
  if (!user) {
    console.log('Image upload rejected: not authenticated.');
    return null;
  }

  const validationError = validateImageUpload(imgToUpload);
  if (validationError) {
    console.log(`Image upload rejected: ${validationError}`);
    return null;
  }

  try {
    const arrayBuffer = await (imgToUpload as File).arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);
    const uploadResult = await new Promise<UploadApiResponse>(
      (resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: 'image',
            allowed_formats: ['jpg', 'png', 'gif', 'webp'],
            ...(transformation && { transformation }),
          },
          (error, result) => {
            if (error) {
              return reject(error);
            }
            if (result) {
              return resolve(result);
            }
            return reject(
              new Error('Cloudinary img upload failed. Internal error.'),
            );
          },
        );
        uploadStream.end(buffer);
      },
    );

    return cloudinary.url(uploadResult.secure_url, {
      transformation: [
        {
          quality: 'auto',
          fetch_format: 'auto',
        },
      ],
    });
  } catch (error) {
    console.log('Cloudinary img upload error: ', error);
    return null;
  }
}
