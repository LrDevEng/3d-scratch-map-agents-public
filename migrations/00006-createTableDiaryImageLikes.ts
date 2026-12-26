import type { Sql } from 'postgres';
import { z } from 'zod';
import type { User } from './00000-createTableUsers';
import type { DiaryImage } from './00004-createTableDiaryImages';

export const likeSchema = z.object({
  diaryImageId: z.number(),
  userId: z.number(),
});

export const likeSchemaPersonal = z.object({
  journeyUserId: z.number(),
});

export type Like = {
  diaryImageId: DiaryImage['id'];
  userId: User['id'];
  // Null if created before migration 00012
  createdAt: Date | null;
};

export async function up(sql: Sql) {
  await sql`
    CREATE TABLE likes (
      diary_image_id integer NOT NULL REFERENCES diary_images (id) ON DELETE CASCADE,
      user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      PRIMARY KEY (diary_image_id, user_id)
    )
  `;
}

export async function down(sql: Sql) {
  await sql`DROP TABLE likes`;
}
