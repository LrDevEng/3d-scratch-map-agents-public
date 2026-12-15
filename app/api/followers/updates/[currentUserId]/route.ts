import { NextResponse } from 'next/server';
import { checkAuthentication } from '../../../../../util/auth';
import { followerNotificationHub } from '../../../../../util/followerNotifications';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic'; // always run dynamically

type FollowerNotificationParams = {
  params: Promise<{
    currentUserId: string;
  }>;
};

// Comment lines keep proxies from closing an idle connection
const keepAliveIntervalMs = 25_000;

// --- Resources SSE ---------------------------------------------------------
// https://michaelangelo.io/blog/server-sent-events
// https://vercel.com/blog/an-introduction-to-streaming-on-the-web
// https://vercel.com/docs/limits/overview#websockets

// The Postgres LISTEN connection is shared by all streams and only opened on
// the first request, see util/followerNotificationHub.ts.

export async function GET(
  request: Request,
  { params }: FollowerNotificationParams,
): Promise<NextResponse<ReadableStream | { error: string }>> {
  // --- Auth ------------------------------------------------------------------
  // Authentication
  const { user } = await checkAuthentication('/followers');

  // Authorization: Check if the current user id matches the endpoint
  const userEndpoint = Number((await params).currentUserId);
  if (user.id !== userEndpoint) {
    return NextResponse.json({ error: 'Not authorized.' }, { status: 403 });
  }

  // --- SSE -------------------------------------------------------------------
  const encoder = new TextEncoder();
  const { signal } = request;
  let cleanUp = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      function send(text: string) {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          cleanUp();
        }
      }

      let unsubscribe = () => {};
      const keepAlive = setInterval(
        () => send(': ping\n\n'),
        keepAliveIntervalMs,
      );

      cleanUp = () => {
        if (closed) return;
        closed = true;
        clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed by the client
        }
      };

      if (signal.aborted) {
        cleanUp();
        return;
      }
      signal.addEventListener('abort', () => cleanUp(), { once: true });

      // Event listener for postgres notifications of this user only
      return followerNotificationHub
        .subscribe(userEndpoint, (notification) => {
          send(
            `data: Event ${JSON.stringify({ followerStatusChange: notification.operation })}\n\n`,
          );
        })
        .then((unsubscribeHub) => {
          if (closed) {
            unsubscribeHub();
          } else {
            unsubscribe = unsubscribeHub;
            send(': connected\n\n');
          }
        })
        .catch((error) => {
          console.log('Follower notifications unavailable: ', error);
          cleanUp();
        });
    },
    cancel() {
      cleanUp();
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      Connection: 'keep-alive',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
