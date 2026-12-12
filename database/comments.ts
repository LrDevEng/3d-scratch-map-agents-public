import { cache } from 'react';
import { type User } from '../migrations/00000-createTableUsers';
import { type Session } from '../migrations/00001-createTableSessions';
import type { Diary } from '../migrations/00003-createTableDiaries';
import type {
  Comment,
  UserComment,
} from '../migrations/00007-createTableComments';
import { sql } from './connect';

// Creates a comment as the user of the session. The comment is only created
// if the diary belongs to a journey of `journeyUserId` and the session user is
// either that user or an accepted follower of that user.
export async function createComment(
  sessionToken: Session['token'],
  journeyUserId: User['id'],
  diaryId: Diary['id'],
  post: Comment['post'],
) {
  const [comment] = await sql<Comment[]>`
    INSERT INTO
      comments (diary_id, user_id, post) (
        SELECT
          d.id,
          s.user_id,
          ${post}
        FROM
          diaries d
          JOIN journeys j ON d.journey_id = j.id
          JOIN sessions s ON (
            s.token = ${sessionToken}
            AND s.expiry_timestamp > now()
          )
        WHERE
          d.id = ${diaryId}
          AND j.user_id = ${journeyUserId}
          AND (
            s.user_id = j.user_id
            OR EXISTS (
              SELECT
                1
              FROM
                followers f
              WHERE
                f.user_id1 = s.user_id
                AND f.user_id2 = j.user_id
                AND f.status = 1
            )
          )
      )
    RETURNING
      comments.*
  `;

  return comment;
}

export const getUserCommentsInsecure = cache(async (diaryId: Diary['id']) => {
  const comments = await sql<UserComment[]>`
    SELECT
      comments.id,
      comments.diary_id,
      comments.user_id,
      comments.post,
      comments.created_at,
      users.given_name,
      users.image_url
    FROM
      comments
      JOIN users ON comments.user_id = users.id
    WHERE
      comments.diary_id = ${diaryId}
    ORDER BY
      comments.created_at ASC
  `;

  return comments;
});
