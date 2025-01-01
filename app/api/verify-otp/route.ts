import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { passwordResetOtp } from '@/lib/db/schema';
import { sign } from '@/lib/jwt';

export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();

    if (!email || !otp) {
      return NextResponse.json(
        { message: 'Email and OTP are required' },
        { status: 400 },
      );
    }

    // Find valid OTP
    const [validOtp] = await db
      .select()
      .from(passwordResetOtp)
      .where(
        and(
          eq(passwordResetOtp.email, email),
          eq(passwordResetOtp.otp, otp),
          eq(passwordResetOtp.isUsed, false),
        ),
      );

    if (!validOtp) {
      return NextResponse.json(
        { message: 'Invalid or expired OTP' },
        { status: 400 },
      );
    }

    // Check if OTP is expired
    if (new Date() > validOtp.expiresAt) {
      return NextResponse.json({ message: 'OTP has expired' }, { status: 400 });
    }

    // Mark OTP as used
    await db
      .update(passwordResetOtp)
      .set({ isUsed: true })
      .where(eq(passwordResetOtp.id, validOtp.id));

    // Generate JWT token
    const token = await sign({ email });

    return NextResponse.json(
      { message: 'OTP verified successfully', token },
      { status: 200 },
    );
  } catch (error) {
    console.error('OTP verification error:', error);
    return NextResponse.json(
      { message: 'Failed to verify OTP' },
      { status: 500 },
    );
  }
}
