import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { user, passwordResetOtp } from '@/lib/db/schema';
import { generateOTP, sendOTPEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { message: 'Email is required' },
        { status: 400 },
      );
    }

    // Check if user exists
    const [userRecord] = await db
      .select()
      .from(user)
      .where(eq(user.email, email));

    if (!userRecord) {
      return NextResponse.json(
        { message: 'No account found with this email' },
        { status: 404 },
      );
    }

    // Generate OTP
    const otp = generateOTP();

    // Store OTP in database
    await db.insert(passwordResetOtp).values({
      email,
      otp,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      isUsed: false,
    });

    // Send OTP email
    await sendOTPEmail(email, otp);

    return NextResponse.json(
      { message: 'OTP sent successfully' },
      { status: 200 },
    );
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { message: 'Failed to process request' },
      { status: 500 },
    );
  }
}
