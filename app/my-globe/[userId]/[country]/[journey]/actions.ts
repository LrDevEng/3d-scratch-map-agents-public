'use server';

import { uploadImageForCurrentUser } from '../../../../../util/imageUpload';

// Image upload to cloudinary
export async function uploadImage(imgToUpload: File) {
  return await uploadImageForCurrentUser(imgToUpload, 'Diaries');
}
