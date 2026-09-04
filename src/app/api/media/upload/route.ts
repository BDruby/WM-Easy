import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { uploadToR2 } from '@/lib/s3';
import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    let buffer = Buffer.from(bytes);
    let fileName = file.name;
    let mimeType = file.type || 'application/octet-stream';

    // Sharp WebP Optimization Pipeline for images
    if (mimeType.startsWith('image/') && !mimeType.includes('svg') && !mimeType.includes('gif')) {
      try {
        const sharp = (await import('sharp')).default;
        buffer = await sharp(buffer)
          .rotate()
          .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82, effort: 4 })
          .toBuffer();

        // Change extension to .webp
        const baseName = fileName.replace(/\.[^/.]+$/, "");
        fileName = `${baseName}.webp`;
        mimeType = 'image/webp';
      } catch (sharpError) {
        console.warn('[Sharp] Image conversion failed, uploading original:', sharpError);
      }
    }

    let url = '';
    let key = '';
    let provider = 'R2';

    try {
      // Attempt Cloudflare R2 upload
      const r2Result = await uploadToR2(buffer, fileName, mimeType);
      key = r2Result.key;
      url = r2Result.url;
      if (url.includes('.r2.cloudflarestorage.com')) {
        url = `/api/media/view?key=${encodeURIComponent(key)}`;
      }
    } catch (r2Error: any) {
      console.warn('[Upload] R2 upload failed or unconfigured, falling back to local /public/uploads:', r2Error.message);
      provider = 'LOCAL';
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const safeName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const filePath = path.join(uploadDir, safeName);
      fs.writeFileSync(filePath, buffer);
      url = `/uploads/${safeName}`;
      key = `uploads/${safeName}`;
    }

    const media = await prisma.mediaAsset.create({
      data: {
        name: fileName,
        originalName: fileName,
        url,
        key,
        mimeType,
        size: buffer.length,
        provider,
      },
    });

    return NextResponse.json({
      success: true,
      url,
      media,
    });
  } catch (error: any) {
    console.error('[Upload Error]', error);
    return NextResponse.json({ error: error.message || 'File upload failed' }, { status: 500 });
  }
}
