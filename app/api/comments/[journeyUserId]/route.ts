import { NextResponse } from 'next/server';
import { createComment } from '../../../../database/comments';
import {
  type Comment,
  commentSchema,
} from '../../../../migrations/00007-createTableComments';
import { checkAuthentication } from '../../../../util/auth';

type CommentParams = {
  params: Promise<{
    journeyUserId: string;
  }>;
};

export type CommentResponseBodyCud =
  | {
      comment: Comment;
    }
  | {
      error: string;
    };

export async function POST(
  request: Request,
  { params }: CommentParams,
): Promise<NextResponse<CommentResponseBodyCud>> {
  // 1. Authenticate user
  const { sessionTokenCookie } = await checkAuthentication(undefined);

  // 2. Validate the journey owner from the endpoint
  const journeyUserId = Number((await params).journeyUserId);
  if (!Number.isInteger(journeyUserId)) {
    return NextResponse.json(
      { error: 'Invalid journey user id.' },
      {
        status: 400,
      },
    );
  }

  // 3. Get the comment data from the request
  const body = await request.json();

  // 4. Validate comment data with zod
  const result = commentSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      {
        error: `Request does not contain comment object: ${result.error.message}`,
      },
      {
        status: 400,
      },
    );
  }

  // 5. Create the comment as the session user. The query only inserts if the
  // diary belongs to the journey user and the session user is that user or an
  // accepted follower of that user.
  const newComment = await createComment(
    sessionTokenCookie.value,
    journeyUserId,
    result.data.diaryId,
    result.data.post,
  );

  // 6. If the comment creation fails, return an error
  if (!newComment) {
    return NextResponse.json(
      { error: 'Diary not found or not authorized to create comment.' },
      {
        status: 404,
      },
    );
  }

  // 7. Return the new comment
  return NextResponse.json({ comment: newComment });
}
