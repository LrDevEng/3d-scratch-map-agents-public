'use server';

import { GoogleGenerativeAI } from '@google/generative-ai';
import { getAuthenticatedUser } from '../../../../util/auth';
import { uploadImageForCurrentUser } from '../../../../util/imageUpload';
import { aiPromptSchema } from '../../../../util/validation';

// Image upload to cloudinary
export async function uploadImage(imgToUpload: File) {
  return await uploadImageForCurrentUser(imgToUpload, 'Journeys');
}

// Prompt Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({
  model: 'gemini-1.5-flash',
  generationConfig: {
    candidateCount: 1,
    maxOutputTokens: 250,
    temperature: 1.5,
  },
});
const promptBase =
  'Please write me an informative summary about a personal journey using the following buzz words: ';

// Returns the generated summary, or null if the user is not logged in, the
// prompt is invalid or the request to Gemini fails
export async function askGemini(prompt: string): Promise<string | null> {
  const user = await getAuthenticatedUser();
  if (!user) {
    console.log('Gemini request rejected: not authenticated.');
    return null;
  }

  const result = aiPromptSchema.safeParse(prompt);
  if (!result.success) {
    console.log('Gemini request rejected: invalid prompt.');
    return null;
  }

  try {
    const response = await model.generateContent(promptBase + result.data);
    return response.response.text();
  } catch (error) {
    console.log('Gemini request error: ', error);
    return null;
  }
}
