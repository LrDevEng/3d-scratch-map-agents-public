import { cache } from 'react';
import type { Session } from '../migrations/00001-createTableSessions';
import type { Activity } from '../util/activityFeed';
import { sql } from './connect';

const maxActivities = 50;

// The newest activities for the user of the session: journeys and diaries of
// the people they follow (accepted requests only, status 1), and comments and
// likes that others left on their own journeys.
export const getActivities = cache(async (sessionToken: Session['token']) => {
  const activities = await sql<Activity[]>`
    WITH
      me AS (
        SELECT
          sessions.user_id AS id
        FROM
          sessions
        WHERE
          sessions.token = ${sessionToken}
          AND sessions.expiry_timestamp > now()
      ),
      activities AS (
        SELECT
          'journey' AS type,
          j.created_at,
          j.user_id,
          j.id AS journey_id,
          NULL AS detail,
          1 AS amount
        FROM
          me
          JOIN followers f ON f.user_id1 = me.id
          AND f.status = 1
          JOIN journeys j ON j.user_id = f.user_id2
        WHERE
          j.created_at IS NOT NULL
        UNION ALL
        SELECT
          'diary' AS type,
          d.created_at,
          j.user_id,
          j.id AS journey_id,
          d.title AS detail,
          1 AS amount
        FROM
          me
          JOIN followers f ON f.user_id1 = me.id
          AND f.status = 1
          JOIN journeys j ON j.user_id = f.user_id2
          JOIN diaries d ON d.journey_id = j.id
        WHERE
          d.created_at IS NOT NULL
        UNION ALL
        SELECT
          'comment' AS type,
          c.created_at,
          c.user_id,
          j.id AS journey_id,
          c.post AS detail,
          1 AS amount
        FROM
          me
          JOIN journeys j ON j.user_id = me.id
          JOIN diaries d ON d.journey_id = j.id
          JOIN comments c ON c.diary_id = d.id
          AND c.user_id <> me.id
        UNION ALL
        -- One entry for all photos of a journey that somebody liked
        SELECT
          'like' AS type,
          max(l.created_at) AS created_at,
          l.user_id,
          j.id AS journey_id,
          NULL AS detail,
          count(*)::integer AS amount
        FROM
          me
          JOIN journeys j ON j.user_id = me.id
          JOIN diaries d ON d.journey_id = j.id
          JOIN diary_images di ON di.diary_id = d.id
          JOIN likes l ON l.diary_image_id = di.id
          AND l.user_id <> me.id
        WHERE
          l.created_at IS NOT NULL
        GROUP BY
          l.user_id,
          j.id
      )
    SELECT
      activities.type,
      activities.created_at,
      activities.detail,
      activities.amount,
      users.id AS user_id,
      users.given_name,
      users.image_url,
      journeys.id AS journey_id,
      journeys.user_id AS journey_user_id,
      journeys.title AS journey_title,
      journeys.country_adm0_a3
    FROM
      activities
      JOIN users ON users.id = activities.user_id
      JOIN journeys ON journeys.id = activities.journey_id
    ORDER BY
      activities.created_at DESC
    LIMIT
      ${maxActivities}
  `;
  return activities;
});
