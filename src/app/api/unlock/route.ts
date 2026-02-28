import { NextResponse } from 'next/server';
import { unlockVault } from '@/lib/vaultService';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { password } = body;

        if (!password) {
            return NextResponse.json({ error: 'Password is required' }, { status: 400 });
        }

        const result = await unlockVault(password);
        if (typeof result === 'string') {
            return NextResponse.json({ error: result }, { status: 401 });
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
