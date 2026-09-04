import { getAllSettings } from './settings';

export async function verifyTurnstileToken(token?: string | null, remoteIp?: string | null): Promise<{ success: boolean; message?: string }> {
  const settings = await getAllSettings();
  
  if (settings.turnstileEnabled !== 'true') {
    return { success: true };
  }

  const secretKey = settings.turnstileSecretKey;
  if (!secretKey) {
    // If secret key is not set, don't block
    return { success: true };
  }

  if (!token) {
    return { success: false, message: 'Cloudflare Turnstile human verification is required.' };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (remoteIp && remoteIp !== 'Unknown') {
      formData.append('remoteip', remoteIp);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    const data = await response.json();
    if (data.success) {
      return { success: true };
    } else {
      return {
        success: false,
        message: data['error-codes']?.join(', ') || 'Captcha verification failed. Please try again.',
      };
    }
  } catch (error: any) {
    console.error('[Turnstile Verification Error]', error);
    return { success: false, message: 'Network error during Turnstile verification.' };
  }
}
