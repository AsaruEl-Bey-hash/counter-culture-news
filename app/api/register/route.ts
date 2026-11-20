import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const { name, email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user and a default personal organization atomically
    const user = await db.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name: name ?? null,
          email,
          password: hashedPassword,
        },
      });

      const orgSlug = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "-");
      const org = await tx.organization.create({
        data: {
          name: name ? `${name}'s Workspace` : "My Workspace",
          slug: `${orgSlug}-${newUser.id.slice(-6)}`,
        },
      });

      await tx.organizationMember.create({
        data: {
          userId: newUser.id,
          organizationId: org.id,
          role: "OWNER",
        },
      });

      return newUser;
    });

    return NextResponse.json(
      { message: "Account created.", userId: user.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("[REGISTER]", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
