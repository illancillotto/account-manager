import { NextResponse } from 'next/server';
import { isVaultLocked } from '@/lib/vaultService';

export async function GET() {
    const locked = isVaultLocked();
    return NextResponse.json({ locked });
}
