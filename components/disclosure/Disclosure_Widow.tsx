'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

const Disclosure_Window: React.FC = () => {
    const [disclosureText, setDisclosureText] = useState<string>('Cargando divulgación...');

    useEffect(() => {
        fetch('/api/disclosure')
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (json?.content) {
                    setDisclosureText(json.content);
                }
            })
            .catch(() => {
                setDisclosureText('No se pudo cargar el contenido de la divulgación.');
            });
    }, []);

    return (
        /* Outer container: 100% viewport height/width, centers the child box */
        <div className="flex items-center justify-center w-screen h-screen  p-4">

            {/* Responsive Box: 90% width and 90% height of the viewport */}
            <div className="flex flex-col w-[70vw] h-[70vh] bg-white/90 rounded-xl shadow-lg border border-gray-200 overflow-hidden">

                {/* Scrollable Content Area matching EULA styling */}
                <div className="flex-1 overflow-y-auto p-6 md:p-10 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {disclosureText}
                </div>

                {/* Footer with Centered Back Button */}
                <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-center">
                    <Link
                        href="/landing"
                        className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors cursor-pointer"
                    >
                        Back to Landing
                    </Link>
                </div>

            </div>
        </div>
    );
};

export default Disclosure_Window;