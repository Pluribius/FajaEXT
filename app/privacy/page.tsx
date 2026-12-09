import React from 'react';
import { promises as fs } from 'fs';
import path from 'path';
import { Privacy } from '@/components/disclosure/Privacy';
import { IndustrialFooter } from '@/components/ui/layout/footer/IndustrialFooter';

async function getDisclosureText(): Promise<string> {
    const candidateFiles = [
        path.join(process.cwd(), 'components', 'disclosure', 'Raw_Disclosure.mkd'),
        path.join(process.cwd(), 'components', 'disclosure', 'Disclosure.mkd'),
    ];

    for (const filePath of candidateFiles) {
        try {
            return await fs.readFile(filePath, 'utf8');
        } catch {
            // Try next filename
        }
    }

    return 'No se pudo cargar el contenido de divulgación.';
}

export default async function PrivacidadPage() {
    const disclosureText = await getDisclosureText();

    return (
        <div className="flex-1 flex flex-col">
            <section id="hero">
                <Privacy content={disclosureText} />
            </section>

            {/* Footer */}
            <IndustrialFooter />
        </div>
    );
}