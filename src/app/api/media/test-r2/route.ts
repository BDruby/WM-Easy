import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { S3Client, ListObjectsV2Command, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getAllSettings } from '@/lib/settings';

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const settings = await getAllSettings();

    const accountId = (body.r2AccountId || settings.r2AccountId || '').trim();
    const accessKeyId = (body.r2AccessKeyId || settings.r2AccessKeyId || '').trim();
    const secretAccessKey = (body.r2SecretAccessKey || settings.r2SecretAccessKey || '').trim();
    const bucketName = (body.r2BucketName || settings.r2BucketName || '').trim();
    let publicUrl = (body.r2PublicUrl || settings.r2PublicUrl || '').trim();

    if (!accountId) {
      return NextResponse.json({
        success: false,
        error: 'Missing Cloudflare Account ID.',
      }, { status: 400 });
    }

    if (!accessKeyId || !secretAccessKey) {
      return NextResponse.json({
        success: false,
        error: 'Missing R2 Access Key ID or Secret Access Key.',
      }, { status: 400 });
    }

    if (!bucketName) {
      return NextResponse.json({
        success: false,
        error: 'Missing R2 Bucket Name.',
      }, { status: 400 });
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

    // Step 1: Test read / list bucket permission
    const listRes = await s3.send(
      new ListObjectsV2Command({
        Bucket: bucketName,
        MaxKeys: 5,
      })
    );

    const objectCount = listRes.KeyCount || 0;

    // Step 2: Test write & delete permission
    const testKey = `tests/r2-connection-test-${Date.now()}.txt`;
    await s3.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: testKey,
        Body: Buffer.from('ArmorTherm R2 Connection Test Successful'),
        ContentType: 'text/plain',
      })
    );

    await s3.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: testKey,
      })
    );

    // Step 3: Test public domain if configured
    let publicDomainStatus = 'Not tested (No public URL configured)';
    if (publicUrl) {
      if (!publicUrl.startsWith('http://') && !publicUrl.startsWith('https://')) {
        publicUrl = `https://${publicUrl}`;
      }
      try {
        const pingRes = await fetch(publicUrl, { method: 'HEAD' }).catch(() => null);
        if (pingRes) {
          publicDomainStatus = `Accessible (HTTP Status: ${pingRes.status})`;
        } else {
          publicDomainStatus = 'Configured, but failed direct ping check (may require DNS propagation)';
        }
      } catch (err: any) {
        publicDomainStatus = `Warning: ${err.message}`;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully connected to Cloudflare R2 bucket "${bucketName}"! Read & Write permissions are fully verified.`,
      details: {
        endpoint,
        bucketName,
        existingObjectsInSample: objectCount,
        publicDomainStatus,
      },
    });
  } catch (error: any) {
    console.error('[R2 Test Error]', error);
    let friendlyMessage = error.message || 'Failed to connect to Cloudflare R2';
    
    if (error.name === 'NoSuchBucket' || error.$metadata?.httpStatusCode === 404) {
      friendlyMessage = `Bucket "${error.Bucket || 'specified'}" does not exist in your Cloudflare Account. Please check the Bucket Name in Cloudflare Dashboard.`;
    } else if (error.$metadata?.httpStatusCode === 403 || error.name === 'AccessDenied') {
      friendlyMessage = 'Authentication failed (403 Forbidden). Please verify your Account ID, Access Key ID, and Secret Access Key have Admin/Object Read-Write permissions.';
    }

    return NextResponse.json({
      success: false,
      error: friendlyMessage,
    }, { status: 400 });
  }
}
