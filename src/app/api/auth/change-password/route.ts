import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession, comparePassword, hashPassword } from '@/lib/auth';
import { withDbRetry } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const session = getAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized. Please login again.' }, { status: 401 });
  }

  try {
    const { oldPassword, newPassword, confirmPassword } = await req.json();

    if (!oldPassword || !newPassword) {
      return NextResponse.json({ error: 'Current password and new password are required.' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters long.' }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'New password and confirmation do not match.' }, { status: 400 });
    }

    // Fetch user from DB with retry
    const user = await withDbRetry((db) =>
      db.adminUser.findUnique({
        where: { id: session.userId },
      })
    );

    if (!user) {
      return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
    }

    // Verify current password
    const isOldValid = await comparePassword(oldPassword, user.passwordHash);
    if (!isOldValid) {
      return NextResponse.json({ error: 'Incorrect current password. Please try again.' }, { status: 400 });
    }

    // Hash and update new password
    const newHash = await hashPassword(newPassword);
    await withDbRetry((db) =>
      db.adminUser.update({
        where: { id: session.userId },
        data: { passwordHash: newHash },
      })
    );

    return NextResponse.json({ success: true, message: 'Password updated successfully!' });
  } catch (error: any) {
    console.error('[ChangePassword] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error while changing password' },
      { status: 500 }
    );
  }
}
