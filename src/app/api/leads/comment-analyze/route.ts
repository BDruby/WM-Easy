import { NextRequest } from 'next/server';
import {
  authorizeAdminOrExtension,
  extensionJsonResponse,
  extensionOptionsResponse,
} from '@/lib/extension-auth';
import {
  analyzeCompetitorComments,
  ProductLineKey,
  RawCommentInput,
} from '@/lib/fb-competitor-engine';

export const maxDuration = 45;

export async function OPTIONS(req: NextRequest) {
  return extensionOptionsResponse(req);
}

/**
 * Parse raw pasted comment lines (when admin pastes comments directly without extension)
 * Format supported: "Author Name: comment text" OR plain lines.
 */
function parseRawTextToComments(rawText: string): RawCommentInput[] {
  const lines = rawText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4);

  return lines.slice(0, 35).map((line, idx) => {
    const sepMatch = line.match(/^([^:：|—\-]{2,45})[:：|]\s*(.+)$/);
    if (sepMatch) {
      return {
        authorName: sepMatch[1].trim(),
        commentText: sepMatch[2].trim(),
      };
    }
    return {
      authorName: `FB Commenter #${idx + 1}`,
      commentText: line,
    };
  });
}

export async function POST(req: NextRequest) {
  const auth = await authorizeAdminOrExtension(req);
  if (!auth.authorized) {
    return extensionJsonResponse(req, { error: 'Unauthorized' }, 401);
  }

  try {
    const body = await req.json();
    const competitorName = String(body.competitorName || 'Competitor Page').trim();
    const productLine = (body.productLine || 'all') as ProductLineKey;

    let comments: RawCommentInput[] = [];
    if (Array.isArray(body.comments) && body.comments.length > 0) {
      comments = body.comments;
    } else if (typeof body.rawText === 'string' && body.rawText.trim()) {
      comments = parseRawTextToComments(body.rawText);
    }

    if (comments.length === 0) {
      return extensionJsonResponse(req, { error: 'No comments provided for AI analysis.' }, 400);
    }

    const result = await analyzeCompetitorComments({
      competitorName,
      productLine,
      comments,
    });

    return extensionJsonResponse(req, {
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error('[API /leads/comment-analyze] Error:', error);
    return extensionJsonResponse(
      req,
      { error: error.message || 'Comment AI analysis failed' },
      500
    );
  }
}
