import { NextResponse } from 'next/server';
import { addAccount, fetchDecryptedAccounts } from '@/lib/vaultService';

export async function GET() {
    const result = fetchDecryptedAccounts();
    if (typeof result === 'string') {
        return NextResponse.json({ error: result }, { status: 401 });
    }
    return NextResponse.json(result);
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const result = addAccount(body);

        if (typeof result === 'string' && result.includes('failed') || result === 'Vault is locked') {
            return NextResponse.json({ error: result }, { status: 400 });
        }

        return NextResponse.json({ id: result }, { status: 201 });
    } catch (err) {
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
