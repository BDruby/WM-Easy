import { S3Client, PutObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getAllSettings } from './settings';

export async function getR2Client() {
  const settings = await getAllSettings();
  const accountId = settings.r2AccountId;
  const accessKeyId = settings.r2AccessKeyId;
  const secretAccessKey = settings.r2SecretAccessKey;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Cloudflare R2 is not fully configured. Please configure Account ID, Access Key and Secret Key in Admin Settings.');
  }

  const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;

  const s3 = new S3Client({
    region: 'auto',
    endpoint: endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return { s3, bucketName: settings.r2BucketName, publicUrl: settings.r2PublicUrl };
}

export async function uploadToR2(
  fileBuffer: Buffer,
  fileName: string,
  contentType: string
): Promise<{ url: string; key: string; size: number }> {
  const { s3, bucketName, publicUrl } = await getR2Client();
  
  // Format unique key: e.g. uploads/2026/08/uuid-filename.ext
  const timestamp = Date.now();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `uploads/${new Date().getFullYear()}/${timestamp}-${safeName}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
    })
  );

  let finalUrl = '';
  if (publicUrl && publicUrl.trim() && !publicUrl.includes('r2.cloudflarestorage.com')) {
    let cleanPublicUrl = publicUrl.trim();
    if (!cleanPublicUrl.startsWith('http://') && !cleanPublicUrl.startsWith('https://')) {
      cleanPublicUrl = `https://${cleanPublicUrl}`;
    }
    cleanPublicUrl = cleanPublicUrl.endsWith('/') ? cleanPublicUrl.slice(0, -1) : cleanPublicUrl;
    finalUrl = `${cleanPublicUrl}/${key}`;
  } else {
    // Direct proxy fallback ensuring immediate browser display even without public CDN domain
    finalUrl = `/api/media/view?key=${encodeURIComponent(key)}`;
  }

  return {
    url: finalUrl,
    key,
    size: fileBuffer.length,
  };
}

export async function deleteFromR2(key: string): Promise<boolean> {
  try {
    const { s3, bucketName } = await getR2Client();
    await s3.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    );
    return true;
  } catch (error) {
    console.error('[R2 Delete Error]', error);
    return false;
  }
}
