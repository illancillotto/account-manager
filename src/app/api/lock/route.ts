import { NextResponse } from 'next/server';
import { lockVault } from '@/lib/vaultService';

export async function POST() {
    lockVault();
    return NextResponse.json({ success: true });
}
