'use server';

import { cookies } from 'next/headers';
import { deleteSession } from '../../database/sessions';
import { deleteUser } from '../../database/users';
import { uploadImageForCurrentUser } from '../../util/imageUpload';

// Image upload to cloudinary, cropped to a square profile picture
export async function uploadImage(imgToUpload: File) {
  return await uploadImageForCurrentUser(imgToUpload, 'Profile', [
    { width: 400, height: 400, crop: 'fill' },
  ]);
}

export async function deleteAccount(): Promise<boolean> {
  // 1. Get the session token from the cookie
  const cookieStore = await cookies();
  const sessionTokenCookie = cookieStore.get('sessionToken');

  if (sessionTokenCookie) {
    // 2. Delete the user
    const deletedUser = await deleteUser(sessionTokenCookie.value);

    // 3. If the user deletion fails, return an error
    if (!deletedUser) {
      return false;
    } else {
      // 4. Delete the session from the database based on the token
      await deleteSession(sessionTokenCookie.value);

      // 5. Delete the session cookie from the browser
      cookieStore.delete(sessionTokenCookie.name);
    }
  }

  return true;
}
