import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getAdminSession } from '@/lib/auth';

const PUBLIC_DIR = path.join(process.cwd(), 'public');

// Helper to sanitize filename and prevent directory traversal
function sanitizeFilename(filename: string): string {
  // Remove any path delimiters and keep only base name
  const base = path.basename(filename).trim();
  // Strip dangerous characters
  return base.replace(/[^a-zA-Z0-9_\-\.]/g, '_');
}

export async function GET(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    if (!fs.existsSync(PUBLIC_DIR)) {
      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    }

    const entries = fs.readdirSync(PUBLIC_DIR, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile())
      .map((e) => {
        const filePath = path.join(PUBLIC_DIR, e.name);
        const stats = fs.statSync(filePath);
        return {
          name: e.name,
          size: stats.size,
          lastModified: stats.mtime.toISOString(),
          url: `/${e.name}`,
        };
      })
      .sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());

    return NextResponse.json({ success: true, files });
  } catch (error: any) {
    console.error('[VerificationFiles] GET Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to list verification files' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const manualFilename = formData.get('filename') as string | null;
    const manualContent = formData.get('content') as string | null;

    let targetFilename = '';
    let buffer: Buffer;

    if (file) {
      targetFilename = sanitizeFilename(file.name);
      const arrayBuffer = await file.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else if (manualFilename && manualContent !== null) {
      targetFilename = sanitizeFilename(manualFilename);
      buffer = Buffer.from(manualContent, 'utf8');
    } else {
      return NextResponse.json(
        { error: 'No file or file content provided.' },
        { status: 400 }
      );
    }

    if (!targetFilename) {
      return NextResponse.json(
        { error: 'Invalid filename provided.' },
        { status: 400 }
      );
    }

    if (!fs.existsSync(PUBLIC_DIR)) {
      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    }

    const destinationPath = path.join(PUBLIC_DIR, targetFilename);
    fs.writeFileSync(destinationPath, buffer);

    return NextResponse.json({
      success: true,
      message: `File "${targetFilename}" uploaded successfully to root directory!`,
      file: {
        name: targetFilename,
        size: buffer.length,
        url: `/${targetFilename}`,
      },
    });
  } catch (error: any) {
    console.error('[VerificationFiles] POST Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload verification file' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const filename = searchParams.get('filename');

    if (!filename) {
      return NextResponse.json({ error: 'Filename is required.' }, { status: 400 });
    }

    const safeFilename = sanitizeFilename(filename);
    const targetPath = path.join(PUBLIC_DIR, safeFilename);

    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
      return NextResponse.json({
        success: true,
        message: `File "${safeFilename}" deleted successfully!`,
      });
    } else {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }
  } catch (error: any) {
    console.error('[VerificationFiles] DELETE Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete verification file' },
      { status: 500 }
    );
  }
}
