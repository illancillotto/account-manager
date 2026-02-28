import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Vault Manager',
    description: 'Secure Offline Vault Manager',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className="bg-neutral-950 text-neutral-100 min-h-screen font-sans antialiased text-sm">
                {children}
            </body>
        </html>
    );
}
